"""End-to-end async test suite for ShopSphere FastAPI Microservices."""

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from microservices.auth_service.database import init_db as init_auth_db
from microservices.auth_service.main import app as auth_app
from microservices.catalog_service.database import init_db as init_catalog_db
from microservices.catalog_service.main import app as catalog_app
from microservices.gateway.main import app as gateway_app
from microservices.gateway.services import ProxyService
from microservices.order_service.database import init_db as init_order_db
from microservices.order_service.main import app as order_app


@pytest_asyncio.fixture(scope="module", autouse=True)
async def initialize_databases():
    await init_auth_db()
    await init_catalog_db()
    await init_order_db()


@pytest.mark.asyncio
async def test_auth_signin_signup_and_rbac():
    async with AsyncClient(transport=ASGITransport(app=auth_app), base_url="http://test") as client:
        # Protected route without token -> 401
        unauth = await client.get("/api/auth/me")
        assert unauth.status_code == 401

        # Sign in as seeded customer
        cust_login = await client.post(
            "/api/auth/signin",
            json={"email": "alex.morgan@shopsphere.io", "password": "ShopSphere2026!"},
        )
        assert cust_login.status_code == 200
        cust_data = cust_login.json()
        assert cust_data["user"]["role"] == "customer"
        cust_headers = {"Authorization": f"Bearer {cust_data['access_token']}"}

        # Profile works with token
        me = await client.get("/api/auth/me", headers=cust_headers)
        assert me.status_code == 200
        assert me.json()["email"] == "alex.morgan@shopsphere.io"

        # Customer cannot access admin users list -> 403
        forbidden = await client.get("/api/auth/users", headers=cust_headers)
        assert forbidden.status_code == 403

        # Sign in as seeded admin
        admin_login = await client.post(
            "/api/auth/signin",
            json={"email": "admin@shopsphere.io", "password": "AdminSphere2026!"},
        )
        assert admin_login.status_code == 200
        admin_headers = {"Authorization": f"Bearer {admin_login.json()['access_token']}"}

        users_list = await client.get("/api/auth/users", headers=admin_headers)
        assert users_list.status_code == 200
        assert len(users_list.json()) >= 2


@pytest.mark.asyncio
async def test_catalog_wishlist_and_admin_stock():
    async with AsyncClient(transport=ASGITransport(app=auth_app), base_url="http://test") as auth_client:
        cust_token = (
            await auth_client.post(
                "/api/auth/signin",
                json={"email": "alex.morgan@shopsphere.io", "password": "ShopSphere2026!"},
            )
        ).json()["access_token"]
        admin_token = (
            await auth_client.post(
                "/api/auth/signin",
                json={"email": "admin@shopsphere.io", "password": "AdminSphere2026!"},
            )
        ).json()["access_token"]

    cust_headers = {"Authorization": f"Bearer {cust_token}"}
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    async with AsyncClient(transport=ASGITransport(app=catalog_app), base_url="http://test") as client:
        # Public catalog listing & filtering
        prods = await client.get("/api/products?category=electronics&sort_by=price-asc")
        assert prods.status_code == 200
        assert len(prods.json()) >= 2

        detail = await client.get("/api/products/prod-1")
        assert detail.status_code == 200
        assert detail.json()["id"] == "prod-1"

        # Protected wishlist
        assert (await client.get("/api/wishlist")).status_code == 401
        wish = await client.get("/api/wishlist", headers=cust_headers)
        assert wish.status_code == 200
        assert "prod-2" in wish.json()["product_ids"]

        # Toggle wishlist item
        toggle = await client.post("/api/wishlist/prod-3/toggle", headers=cust_headers)
        assert toggle.status_code == 200
        assert toggle.json()["wishlisted"] is True
        toggle_back = await client.post("/api/wishlist/prod-3/toggle", headers=cust_headers)
        assert toggle_back.json()["wishlisted"] is False

        # Customer blocked from updating stock -> 403
        blocked = await client.patch(
            "/api/products/prod-1/stock",
            json={"stock_count": 20},
            headers=cust_headers,
        )
        assert blocked.status_code == 403

        # Admin updates stock -> 200
        updated = await client.patch(
            "/api/products/prod-1/stock",
            json={"stock_count": 25},
            headers=admin_headers,
        )
        assert updated.status_code == 200
        assert updated.json()["stock_count"] == 25


@pytest.mark.asyncio
async def test_cart_checkout_orders_and_admin_fulfillment():
    async with AsyncClient(transport=ASGITransport(app=auth_app), base_url="http://test") as auth_client:
        cust_token = (
            await auth_client.post(
                "/api/auth/signin",
                json={"email": "alex.morgan@shopsphere.io", "password": "ShopSphere2026!"},
            )
        ).json()["access_token"]
        admin_token = (
            await auth_client.post(
                "/api/auth/signin",
                json={"email": "admin@shopsphere.io", "password": "AdminSphere2026!"},
            )
        ).json()["access_token"]

    cust_headers = {"Authorization": f"Bearer {cust_token}"}
    admin_headers = {"Authorization": f"Bearer {admin_token}"}

    async with AsyncClient(transport=ASGITransport(app=order_app), base_url="http://test") as client:
        # Protected orders route
        assert (await client.get("/api/orders")).status_code == 401

        # Add item to cart
        cart_resp = await client.post(
            "/api/cart/items",
            json={
                "product": {
                    "id": "prod-1",
                    "name": "AeroPulse Wireless Noise-Cancelling Headphones",
                    "category": "electronics",
                    "price": 200.0,
                    "image": "https://example.com/hp.jpg",
                },
                "quantity": 1,
                "selected_color": "Midnight Black",
            },
            headers=cust_headers,
        )
        assert cart_resp.status_code == 201
        assert cart_resp.json()["item_count"] >= 1

        # Checkout with promo code SPHERE20 (20% off)
        checkout_resp = await client.post(
            "/api/orders/checkout",
            json={
                "shipping_address": {
                    "full_name": "Alex Morgan",
                    "email": "alex.morgan@shopsphere.io",
                    "phone": "+1 555 234 5678",
                    "street": "742 Evergreen Terrace",
                    "apartment": "Apt 4B",
                    "city": "San Francisco",
                    "state": "CA",
                    "zip_code": "94107",
                    "country": "United States",
                },
                "shipping_method": "express",
                "payment_method": "credit_card",
                "card_last4": "8829",
                "promo_code": "SPHERE20",
            },
            headers=cust_headers,
        )
        assert checkout_resp.status_code == 201
        order = checkout_resp.json()
        assert order["id"].startswith("SPH-")
        assert order["discount"] > 0
        assert order["status"] == "processing"

        # Fetch order details
        detail = await client.get(f"/api/orders/{order['id']}", headers=cust_headers)
        assert detail.status_code == 200
        assert detail.json()["id"] == order["id"]

        # Admin updates status -> shipped
        assert (
            await client.patch(
                f"/api/admin/orders/{order['id']}/status",
                json={"status": "shipped"},
                headers=cust_headers,
            )
        ).status_code == 403

        admin_update = await client.patch(
            f"/api/admin/orders/{order['id']}/status",
            json={"status": "shipped"},
            headers=admin_headers,
        )
        assert admin_update.status_code == 200
        assert admin_update.json()["status"] == "shipped"


def test_gateway_route_resolution():
    assert ProxyService.resolve_target_url("/api/auth/signin").endswith(":8001")
    assert ProxyService.resolve_target_url("/api/products").endswith(":8002")
    assert ProxyService.resolve_target_url("/api/wishlist").endswith(":8002")
    assert ProxyService.resolve_target_url("/api/orders").endswith(":8003")
    assert ProxyService.resolve_target_url("/api/cart/items").endswith(":8003")
    assert ProxyService.resolve_target_url("/api/admin/orders").endswith(":8003")


@pytest.mark.asyncio
async def test_gateway_openapi_and_cors():
    async with AsyncClient(transport=ASGITransport(app=gateway_app), base_url="http://test") as client:
        openapi_resp = await client.get("/openapi.json")
        assert openapi_resp.status_code == 200
        schema = openapi_resp.json()
        assert "HTTPBearer" in schema["components"]["securitySchemes"]
        assert "/api/auth/signin" in schema["paths"]
        assert "/api/products" in schema["paths"]
        assert "/api/orders/checkout" in schema["paths"]

        preflight = await client.options(
            "/api/auth/signin",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "POST",
            },
        )
        assert preflight.status_code == 200
        assert preflight.headers.get("access-control-allow-origin") == "http://localhost:5173"
