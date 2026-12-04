from typing import Annotated

from fastapi import APIRouter, Depends, Header, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from microservices.order_service.database import get_db
from microservices.order_service.middleware import CurrentUser, get_current_user, require_admin
from microservices.order_service.schemas import (
    AdminOrderMetricsResponse,
    CartItemAddRequest,
    CartItemUpdateRequest,
    CartResponse,
    CheckoutRequest,
    OrderResponse,
    OrderStatusUpdateRequest,
    PromoValidateRequest,
    PromoValidateResponse,
)
from microservices.order_service.services import OrderService

router = APIRouter(tags=["Cart, Checkout & Orders"])


# ---------------- Cart Routes (Protected) ----------------
@router.get("/api/cart", response_model=CartResponse)
async def get_cart(
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> CartResponse:
    """Protected route: fetch authenticated user's persistent cart."""
    return await OrderService.get_cart(db, current_user.id)


@router.post("/api/cart/items", response_model=CartResponse, status_code=status.HTTP_201_CREATED)
async def add_cart_item(
    payload: CartItemAddRequest,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> CartResponse:
    """Protected route: add an item to the authenticated user's cart."""
    return await OrderService.add_to_cart(db, current_user.id, payload)


@router.patch("/api/cart/items/{product_id}", response_model=CartResponse)
async def update_cart_item(
    product_id: str,
    payload: CartItemUpdateRequest,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> CartResponse:
    """Protected route: update item quantity in cart (or remove if quantity == 0)."""
    return await OrderService.update_cart_item(db, current_user.id, product_id, payload)


@router.delete("/api/cart/items/{product_id}", response_model=CartResponse)
async def delete_cart_item(
    product_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> CartResponse:
    """Protected route: remove a product from cart."""
    return await OrderService.remove_cart_item(db, current_user.id, product_id)


# ---------------- Promo & Checkout Routes ----------------
@router.post("/api/orders/promo/validate", response_model=PromoValidateResponse)
async def validate_promo_code(payload: PromoValidateRequest) -> PromoValidateResponse:
    """Validate a coupon code and return its discount rate."""
    return OrderService.validate_promo(payload.code)


@router.post("/api/orders/checkout", response_model=OrderResponse, status_code=status.HTTP_201_CREATED)
async def checkout_order(
    payload: CheckoutRequest,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    authorization: Annotated[str | None, Header()] = None,
) -> OrderResponse:
    """Protected route: authorize payment via Payment Service and create an order."""
    return await OrderService.checkout(db, current_user.id, payload, auth_header=authorization)


# ---------------- Customer Order History & Detail Routes (Protected) ----------------
@router.get("/api/orders", response_model=list[OrderResponse])
async def list_orders(
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    status_filter: str | None = Query(default=None, alias="status"),
) -> list[OrderResponse]:
    """Protected route: list order history for the authenticated customer."""
    return await OrderService.list_user_orders(db, current_user.id, status_filter)


@router.get("/api/orders/{order_id}", response_model=OrderResponse)
async def get_order_detail(
    order_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> OrderResponse:
    """Protected route: inspect tracking, items, and receipt for a single order."""
    return await OrderService.get_order_detail(db, order_id, current_user.id, current_user.role)


# ---------------- Admin Order Management Routes (Protected: Admin Only) ----------------
@router.get("/api/admin/orders", response_model=list[OrderResponse])
async def admin_list_all_orders(
    _admin: Annotated[CurrentUser, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[OrderResponse]:
    """Admin-only protected route: list all customer orders across the store."""
    return await OrderService.list_all_orders(db)


@router.patch("/api/admin/orders/{order_id}/status", response_model=OrderResponse)
async def admin_update_order_status(
    order_id: str,
    payload: OrderStatusUpdateRequest,
    admin: Annotated[CurrentUser, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> OrderResponse:
    """Admin-only protected route: transition order fulfillment status."""
    return await OrderService.update_order_status(db, order_id, payload.status, admin.id)


@router.get("/api/admin/metrics", response_model=AdminOrderMetricsResponse)
async def admin_get_metrics(
    _admin: Annotated[CurrentUser, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AdminOrderMetricsResponse:
    """Admin-only protected route: fetch store revenue and order counts."""
    return await OrderService.get_admin_metrics(db)
