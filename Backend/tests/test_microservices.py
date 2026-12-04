"""End-to-end async test suite for ShopSphere FastAPI Microservices."""

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient

from microservices.auth_service.database import init_db as init_auth_db
from microservices.auth_service.main import app as auth_app
from microservices.catalog_service.database import init_db as init_catalog_db
from microservices.catalog_service.main import app as catalog_app
from microservices.catalog_service.services.event_handlers import handle_order_created
from microservices.gateway.main import app as gateway_app
from microservices.gateway.services import ProxyService
from microservices.notification_service.database import init_db as init_notification_db
from microservices.notification_service.main import app as notification_app
from microservices.notification_service.services import NotificationService
from microservices.order_service.database import init_db as init_order_db
from microservices.order_service.main import app as order_app
from microservices.order_service.services.event_handlers import handle_payment_processed
from microservices.payment_service.database import init_db as init_payment_db
from microservices.payment_service.main import app as payment_app
from shared.events.bus import RabbitMQEventBus
from shared.events.schemas import OrderCreatedEvent, OrderItemPayload, PaymentProcessedEvent


@pytest_asyncio.fixture(scope="module", autouse=True)
async def initialize_databases():
    await init_auth_db()
    await init_catalog_db()
    await init_order_db()
    await init_payment_db()
    await init_notification_db()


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
    assert ProxyService.resolve_target_url("/api/payments/intents").endswith(":8004")
    assert ProxyService.resolve_target_url("/api/admin/payments").endswith(":8004")
    assert ProxyService.resolve_target_url("/api/notifications/my").endswith(":8005")
    assert ProxyService.resolve_target_url("/api/admin/notifications").endswith(":8005")


@pytest.mark.asyncio
async def test_payment_gateway_intents_confirm_refund_and_tracing():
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

    async with AsyncClient(transport=ASGITransport(app=payment_app), base_url="http://test") as client:
        # Unauthenticated intent creation -> 401
        assert (
            await client.post(
                "/api/payments/intents",
                json={"amount": 120.0, "currency": "USD", "payment_method": "credit_card"},
            )
        ).status_code == 401

        # Create payment intent & check OpenTelemetry X-Trace-ID header
        intent_resp = await client.post(
            "/api/payments/intents",
            json={
                "amount": 199.99,
                "currency": "USD",
                "payment_method": "credit_card",
                "card_last4": "8829",
            },
            headers=cust_headers,
        )
        assert intent_resp.status_code == 201
        assert "x-trace-id" in intent_resp.headers
        assert "x-span-id" in intent_resp.headers
        txn = intent_resp.json()
        assert txn["provider"] == "stripe"
        assert txn["trace_id"] == intent_resp.headers["x-trace-id"]

        # Confirm payment -> succeeded
        confirm_resp = await client.post(
            f"/api/payments/{txn['id']}/confirm",
            json={"card_last4": "8829"},
            headers=cust_headers,
        )
        assert confirm_resp.status_code == 200
        assert confirm_resp.json()["status"] == "succeeded"

        # Test declined card (0002) -> 402
        bad_intent = (
            await client.post(
                "/api/payments/intents",
                json={"amount": 50.0, "currency": "USD", "payment_method": "credit_card", "card_last4": "0002"},
                headers=cust_headers,
            )
        ).json()
        declined = await client.post(
            f"/api/payments/{bad_intent['id']}/confirm",
            json={"card_last4": "0002"},
            headers=cust_headers,
        )
        assert declined.status_code == 402

        # Customer blocked from refunding -> 403; Admin succeeds -> 200
        assert (
            await client.post(
                f"/api/payments/{txn['id']}/refund",
                json={"reason": "Test refund"},
                headers=cust_headers,
            )
        ).status_code == 403

        refund = await client.post(
            f"/api/payments/{txn['id']}/refund",
            json={"reason": "Customer requested refund"},
            headers=admin_headers,
        )
        assert refund.status_code == 200
        assert refund.json()["status"] == "refunded"


@pytest.mark.asyncio
async def test_gateway_openapi_and_cors():
    async with AsyncClient(transport=ASGITransport(app=gateway_app), base_url="http://test") as client:
        openapi_resp = await client.get("/openapi.json")
        assert openapi_resp.status_code == 200
        assert "x-trace-id" in openapi_resp.headers
        schema = openapi_resp.json()
        assert "HTTPBearer" in schema["components"]["securitySchemes"]
        assert "/api/auth/signin" in schema["paths"]
        assert "/api/products" in schema["paths"]
        assert "/api/orders/checkout" in schema["paths"]
        assert "/api/payments/intents" in schema["paths"]
        assert "/api/notifications/my" in schema["paths"]

        preflight = await client.options(
            "/api/auth/signin",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "POST",
            },
        )
        assert preflight.status_code == 200
        assert preflight.headers.get("access-control-allow-origin") == "http://localhost:5173"


@pytest.mark.asyncio
async def test_rabbitmq_event_bus_and_interservice_consumers(monkeypatch):
    # 1. Verify RabbitMQEventBus publish + W3C traceparent injection with mocked AMQP exchange
    published_messages: list[tuple[str, object]] = []

    class FakeExchange:
        async def publish(self, message, routing_key: str):
            published_messages.append((routing_key, message))

    class FakeConnection:
        is_closed = False

        async def close(self):
            self.is_closed = True

    bus = RabbitMQEventBus(
        amqp_url="amqp://guest:guest@localhost:5672/",
        exchange_name="shopsphere.events",
        fail_open=True,
    )
    bus._connection = FakeConnection()  # type: ignore[assignment]
    bus._exchange = FakeExchange()  # type: ignore[assignment]

    async def noop_connect():
        return True

    monkeypatch.setattr(bus, "connect", noop_connect)

    event = OrderCreatedEvent(
        order_id="SPH-777888",
        user_id="user-default-1",
        user_email="alex.morgan@shopsphere.io",
        total_amount=89.50,
        items=[
            OrderItemPayload(
                product_id="prod-3",
                quantity=2,
                selected_color="Space Gray",
                unit_price=89.50,
            )
        ],
    )
    await bus.publish("order.created", event)
    assert len(published_messages) == 1
    rk, msg = published_messages[0]
    assert rk == "order.created"
    assert msg.headers["x-event-type"] == "order.created"

    # 2. Verify catalog_service consumer decrements stock on `order.created`
    async with AsyncClient(transport=ASGITransport(app=catalog_app), base_url="http://test") as cat_client:
        before_stock = (await cat_client.get("/api/products/prod-3")).json()["stock_count"]
        await handle_order_created(event.model_dump(mode="json"))
        after_stock = (await cat_client.get("/api/products/prod-3")).json()["stock_count"]
        assert after_stock == max(0, before_stock - 2)

    # 3. Verify notification_service consumer persists event & respects RBAC
    await NotificationService.handle_domain_event(event.model_dump(mode="json"))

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

    async with AsyncClient(transport=ASGITransport(app=notification_app), base_url="http://test") as notif_client:
        assert (await notif_client.get("/api/notifications/my")).status_code == 401
        my_notifs = await notif_client.get("/api/notifications/my", headers=cust_headers)
        assert my_notifs.status_code == 200
        assert any("SPH-777888" in n["title"] for n in my_notifs.json())

        assert (await notif_client.get("/api/admin/notifications", headers=cust_headers)).status_code == 403
        admin_notifs = await notif_client.get("/api/admin/notifications", headers=admin_headers)
        assert admin_notifs.status_code == 200
        assert len(admin_notifs.json()) >= 1

    # 4. Verify order_service consumer syncs `payment.processed` refund onto order
    refund_evt = PaymentProcessedEvent(
        transaction_id="txn-refund-demo",
        order_id="SPH-938201",
        user_id="user-default-1",
        provider="stripe",
        amount=95.79,
        currency="USD",
        status="refunded",
    )
    await handle_payment_processed(refund_evt.model_dump(mode="json"))
    async with AsyncClient(transport=ASGITransport(app=order_app), base_url="http://test") as ord_client:
        updated_order = await ord_client.get("/api/orders/SPH-938201", headers=cust_headers)
        assert updated_order.status_code == 200
        assert updated_order.json()["payment_status"] == "refunded"
        assert updated_order.json()["status"] == "cancelled"
