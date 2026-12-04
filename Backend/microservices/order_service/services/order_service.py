from datetime import datetime, timedelta, timezone
import logging
import random

import httpx
from fastapi import HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession

from microservices.order_service.models.order import CartItemModel, OrderItemModel, OrderModel
from microservices.order_service.schemas.order import (
    AdminOrderMetricsResponse,
    CartItemAddRequest,
    CartItemResponse,
    CartItemUpdateRequest,
    CartResponse,
    CheckoutRequest,
    OrderItemResponse,
    OrderResponse,
    OrderStatusType,
    ProductSnapshotSchema,
    PromoValidateResponse,
    ShippingAddressSchema,
)
from shared.config import get_settings
from shared.events import OrderCreatedEvent, OrderStatusUpdatedEvent, get_event_bus
from shared.events.schemas import OrderItemPayload
from shared.telemetry import get_tracer, set_span_attributes

logger = logging.getLogger("shopsphere.order.service")
tracer = get_tracer("shopsphere.order.service")

PROMO_CODES = {
    "SPHERE20": 0.20,
    "LAUNCH15": 0.15,
}

SHIPPING_RATES = {
    "standard": (0.0, 4, "USPS Tracked Priority"),
    "express": (9.99, 2, "FedEx Express Courier"),
    "overnight": (19.99, 1, "FedEx VIP Overnight"),
}


class OrderService:
    """Business logic for persistent cart, promo codes, checkout, and order tracking."""

    @staticmethod
    def _to_order_response(order: OrderModel) -> OrderResponse:
        return OrderResponse(
            id=order.id,
            user_id=order.user_id,
            date=order.date,
            status=order.status,  # type: ignore[arg-type]
            tracking_number=order.tracking_number,
            carrier=order.carrier,
            shipping_address=ShippingAddressSchema(**order.shipping_address),
            shipping_method=order.shipping_method,  # type: ignore[arg-type]
            payment_method=order.payment_method,  # type: ignore[arg-type]
            card_last4=order.card_last4,
            payment_transaction_id=order.payment_transaction_id,
            payment_status=order.payment_status,
            subtotal=order.subtotal,
            shipping_cost=order.shipping_cost,
            discount=order.discount,
            tax=order.tax,
            total=order.total,
            estimated_delivery=order.estimated_delivery,
            items=[
                OrderItemResponse(
                    product=ProductSnapshotSchema(**item.product_snapshot),
                    quantity=item.quantity,
                    selected_color=item.selected_color,
                    unit_price=item.unit_price,
                )
                for item in order.items
            ],
        )

    @staticmethod
    async def seed_orders(db: AsyncSession) -> None:
        """Seed initial order history for demo customer matching frontend mockOrders."""
        default_address = {
            "full_name": "Alex Morgan",
            "email": "alex.morgan@shopsphere.io",
            "phone": "+1 (555) 234-5678",
            "street": "742 Evergreen Terrace",
            "apartment": "Suite 4B",
            "city": "San Francisco",
            "state": "CA",
            "zip_code": "94107",
            "country": "United States",
        }
        seeds = [
            {
                "id": "SPH-892410",
                "user_id": "user-default-1",
                "date": "Nov 24, 2026",
                "status": "delivered",
                "tracking_number": "TRK-9832104928",
                "carrier": "FedEx Express Air",
                "shipping_address": default_address,
                "shipping_method": "express",
                "payment_method": "credit_card",
                "card_last4": "8829",
                "subtotal": 289.49,
                "shipping_cost": 9.99,
                "discount": 57.90,
                "tax": 18.40,
                "total": 259.98,
                "estimated_delivery": "Nov 26, 2026",
                "items": [
                    {
                        "product_id": "prod-1",
                        "quantity": 1,
                        "selected_color": "Midnight Black",
                        "unit_price": 199.99,
                        "product_snapshot": {
                            "id": "prod-1",
                            "name": "AeroPulse Wireless Noise-Cancelling Headphones",
                            "category": "electronics",
                            "price": 199.99,
                            "original_price": 279.99,
                            "image": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
                        },
                    },
                    {
                        "product_id": "prod-3",
                        "quantity": 1,
                        "selected_color": "Space Gray",
                        "unit_price": 89.50,
                        "product_snapshot": {
                            "id": "prod-3",
                            "name": "Lumina Studio Smart Ambient Desk Lamp",
                            "category": "home",
                            "price": 89.50,
                            "original_price": 119.00,
                            "image": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80",
                        },
                    },
                ],
            },
            {
                "id": "SPH-741982",
                "user_id": "user-default-1",
                "date": "Nov 18, 2026",
                "status": "delivered",
                "tracking_number": "TRK-1290384721",
                "carrier": "DHL Express Worldwide",
                "shipping_address": default_address,
                "shipping_method": "standard",
                "payment_method": "apple_pay",
                "card_last4": None,
                "subtotal": 149.00,
                "shipping_cost": 0.0,
                "discount": 0.0,
                "tax": 11.92,
                "total": 160.92,
                "estimated_delivery": "Nov 22, 2026",
                "items": [
                    {
                        "product_id": "prod-2",
                        "quantity": 1,
                        "selected_color": "Silver & Cognac",
                        "unit_price": 149.00,
                        "product_snapshot": {
                            "id": "prod-2",
                            "name": "Chronos Minimalist Sapphire Wristwatch",
                            "category": "accessories",
                            "price": 149.00,
                            "original_price": 220.00,
                            "image": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
                        },
                    }
                ],
            },
            {
                "id": "SPH-938201",
                "user_id": "user-default-1",
                "date": "Nov 27, 2026",
                "status": "processing",
                "tracking_number": "TRK-Pending Dispatch",
                "carrier": "UPS Ground Next Day",
                "shipping_address": default_address,
                "shipping_method": "express",
                "payment_method": "credit_card",
                "card_last4": "8829",
                "subtotal": 98.00,
                "shipping_cost": 9.99,
                "discount": 19.60,
                "tax": 7.40,
                "total": 95.79,
                "estimated_delivery": "Nov 29, 2026",
                "items": [
                    {
                        "product_id": "prod-7",
                        "quantity": 1,
                        "selected_color": "Obsidian Black",
                        "unit_price": 98.00,
                        "product_snapshot": {
                            "id": "prod-7",
                            "name": "UrbanVoyage Water-Resistant Commuter Backpack",
                            "category": "accessories",
                            "price": 98.00,
                            "original_price": 135.00,
                            "image": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80",
                        },
                    }
                ],
            },
        ]

        for seed in seeds:
            existing = await db.scalar(select(OrderModel).where(OrderModel.id == seed["id"]))
            if existing is None:
                items_data = seed.pop("items")
                order = OrderModel(**seed)
                order.items = [OrderItemModel(**item) for item in items_data]
                db.add(order)
        await db.commit()

    # ---------------- Cart Operations ----------------
    @staticmethod
    async def get_cart(db: AsyncSession, user_id: str) -> CartResponse:
        rows = (
            await db.scalars(
                select(CartItemModel).where(CartItemModel.user_id == user_id).order_by(CartItemModel.created_at.asc())
            )
        ).all()
        items = [
            CartItemResponse(
                id=row.id,
                product=ProductSnapshotSchema(**row.product_snapshot),
                quantity=row.quantity,
                selected_color=row.selected_color,
            )
            for row in rows
        ]
        subtotal = round(sum(i.product.price * i.quantity for i in items), 2)
        item_count = sum(i.quantity for i in items)
        return CartResponse(user_id=user_id, items=items, subtotal=subtotal, item_count=item_count)

    @classmethod
    async def add_to_cart(cls, db: AsyncSession, user_id: str, payload: CartItemAddRequest) -> CartResponse:
        existing = await db.scalar(
            select(CartItemModel).where(
                CartItemModel.user_id == user_id,
                CartItemModel.product_id == payload.product.id,
                CartItemModel.selected_color == payload.selected_color,
            )
        )
        if existing is not None:
            existing.quantity += payload.quantity
            existing.product_snapshot = payload.product.model_dump()
        else:
            db.add(
                CartItemModel(
                    user_id=user_id,
                    product_id=payload.product.id,
                    product_snapshot=payload.product.model_dump(),
                    quantity=payload.quantity,
                    selected_color=payload.selected_color,
                )
            )
        await db.commit()
        return await cls.get_cart(db, user_id)

    @classmethod
    async def update_cart_item(
        cls, db: AsyncSession, user_id: str, product_id: str, payload: CartItemUpdateRequest
    ) -> CartResponse:
        query = select(CartItemModel).where(
            CartItemModel.user_id == user_id, CartItemModel.product_id == product_id
        )
        if payload.selected_color is not None:
            query = query.where(CartItemModel.selected_color == payload.selected_color)

        item = await db.scalar(query)
        if item is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Cart item not found")

        if payload.quantity <= 0:
            await db.delete(item)
        else:
            item.quantity = payload.quantity
        await db.commit()
        return await cls.get_cart(db, user_id)

    @classmethod
    async def remove_cart_item(cls, db: AsyncSession, user_id: str, product_id: str) -> CartResponse:
        await db.execute(
            delete(CartItemModel).where(
                CartItemModel.user_id == user_id, CartItemModel.product_id == product_id
            )
        )
        await db.commit()
        return await cls.get_cart(db, user_id)

    # ---------------- Promo Code Validation ----------------
    @staticmethod
    def validate_promo(code: str) -> PromoValidateResponse:
        normalized = code.strip().upper()
        rate = PROMO_CODES.get(normalized)
        if rate is None:
            return PromoValidateResponse(
                valid=False,
                code=normalized,
                discount_rate=0.0,
                message="Invalid promo code. Try SPHERE20 or LAUNCH15.",
            )
        return PromoValidateResponse(
            valid=True,
            code=normalized,
            discount_rate=rate,
            message=f"Coupon {normalized} applied! {int(rate * 100)}% savings.",
        )

    # ---------------- Checkout & Order Creation ----------------
    @staticmethod
    async def _authorize_payment_via_gateway(
        order_id: str,
        total: float,
        payload: CheckoutRequest,
        auth_header: str | None,
    ) -> tuple[str | None, str]:
        """Verify or charge payment through payment_service (propagating OpenTelemetry traceparent)."""
        settings = get_settings()
        headers = {"Authorization": auth_header} if auth_header else {}

        with tracer.start_as_current_span("order.payment.authorize") as span:
            span.set_attribute("order.id", order_id)
            span.set_attribute("payment.method", payload.payment_method)
            span.set_attribute("payment.amount", total)

            try:
                async with httpx.AsyncClient(timeout=8.0) as client:
                    if payload.payment_transaction_id:
                        verify_resp = await client.get(
                            f"{settings.PAYMENT_SERVICE_URL}/api/payments/{payload.payment_transaction_id}",
                            headers=headers,
                        )
                        if verify_resp.status_code == 200:
                            txn = verify_resp.json()
                            if txn.get("status") != "succeeded":
                                raise HTTPException(
                                    status_code=status.HTTP_402_PAYMENT_REQUIRED,
                                    detail="Payment transaction has not succeeded",
                                )
                            return txn["id"], txn["status"]

                    intent_resp = await client.post(
                        f"{settings.PAYMENT_SERVICE_URL}/api/payments/intents",
                        headers=headers,
                        json={
                            "amount": total,
                            "currency": "USD",
                            "payment_method": payload.payment_method,
                            "order_id": order_id,
                            "card_last4": payload.card_last4,
                        },
                    )
                    if intent_resp.status_code >= 400:
                        raise HTTPException(
                            status_code=intent_resp.status_code,
                            detail=intent_resp.json().get("detail", "Payment initialization failed"),
                        )
                    txn_id = intent_resp.json()["id"]

                    confirm_resp = await client.post(
                        f"{settings.PAYMENT_SERVICE_URL}/api/payments/{txn_id}/confirm",
                        headers=headers,
                        json={"card_last4": payload.card_last4},
                    )
                    if confirm_resp.status_code >= 400:
                        raise HTTPException(
                            status_code=confirm_resp.status_code,
                            detail=confirm_resp.json().get("detail", "Payment declined"),
                        )
                    confirmed = confirm_resp.json()
                    return confirmed["id"], confirmed["status"]
            except httpx.RequestError as exc:
                if settings.PAYMENT_MODE == "sandbox":
                    logger.warning(
                        "payment_service unreachable during sandbox checkout (%s); recording local sandbox txn",
                        exc,
                    )
                    return payload.payment_transaction_id or f"txn_local_{order_id.lower()}", "succeeded"
                raise HTTPException(
                    status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                    detail="Payment Gateway service is unavailable",
                ) from exc

    @classmethod
    async def checkout(
        cls,
        db: AsyncSession,
        user_id: str,
        payload: CheckoutRequest,
        auth_header: str | None = None,
    ) -> OrderResponse:
        with tracer.start_as_current_span("order.service.checkout"):
            if payload.items:
                line_items = [
                    {
                        "product_id": i.product.id,
                        "product_snapshot": i.product.model_dump(),
                        "quantity": i.quantity,
                        "selected_color": i.selected_color,
                        "unit_price": i.product.price,
                    }
                    for i in payload.items
                ]
            else:
                cart_rows = (
                    await db.scalars(select(CartItemModel).where(CartItemModel.user_id == user_id))
                ).all()
                if not cart_rows:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="Cannot checkout with an empty cart",
                    )
                line_items = [
                    {
                        "product_id": row.product_id,
                        "product_snapshot": row.product_snapshot,
                        "quantity": row.quantity,
                        "selected_color": row.selected_color,
                        "unit_price": float(row.product_snapshot["price"]),
                    }
                    for row in cart_rows
                ]

            subtotal = round(sum(item["unit_price"] * item["quantity"] for item in line_items), 2)
            discount_rate = PROMO_CODES.get((payload.promo_code or "").strip().upper(), 0.0)
            discount = round(subtotal * discount_rate, 2)
            taxable = max(0.0, subtotal - discount)
            tax = round(taxable * 0.08, 2)

            shipping_cost, delivery_days, carrier = SHIPPING_RATES[payload.shipping_method]
            total = round(taxable + shipping_cost + tax, 2)

            now = datetime.now(timezone.utc)
            est_date = now + timedelta(days=delivery_days)
            order_id = f"SPH-{random.randint(100000, 999999)}"
            tracking_number = f"TRK-{random.randint(1000000000, 9999999999)}"

            payment_txn_id, payment_status = await cls._authorize_payment_via_gateway(
                order_id=order_id,
                total=total,
                payload=payload,
                auth_header=auth_header,
            )

            order = OrderModel(
                id=order_id,
                user_id=user_id,
                date=now.strftime("%b %d, %Y"),
                status="processing",
                tracking_number=tracking_number,
                carrier=carrier,
                shipping_address=payload.shipping_address.model_dump(),
                shipping_method=payload.shipping_method,
                payment_method=payload.payment_method,
                card_last4=payload.card_last4,
                payment_transaction_id=payment_txn_id,
                payment_status=payment_status,
                subtotal=subtotal,
                shipping_cost=shipping_cost,
                discount=discount,
                tax=tax,
                total=total,
                estimated_delivery=est_date.strftime("%a, %b %d, %Y"),
            )
            order.items = [OrderItemModel(**item) for item in line_items]
            db.add(order)

            # Clear persistent cart upon order placement
            await db.execute(delete(CartItemModel).where(CartItemModel.user_id == user_id))
            await db.commit()
            await db.refresh(order)

            set_span_attributes(
                {
                    "order.id": order.id,
                    "order.total": order.total,
                    "payment.transaction_id": payment_txn_id,
                }
            )

            # Future RabbitMQ scope: publish `order.created` event
            await get_event_bus().publish(
                "order.created",
                OrderCreatedEvent(
                    order_id=order.id,
                    user_id=user_id,
                    user_email=payload.shipping_address.email,
                    total_amount=order.total,
                    items=[
                        OrderItemPayload(
                            product_id=item["product_id"],
                            quantity=item["quantity"],
                            selected_color=item["selected_color"],
                            unit_price=item["unit_price"],
                        )
                        for item in line_items
                    ],
                ),
            )
            return cls._to_order_response(order)

    # ---------------- Order History & Details ----------------
    @classmethod
    async def list_user_orders(
        cls, db: AsyncSession, user_id: str, status_filter: str | None = None
    ) -> list[OrderResponse]:
        query = select(OrderModel).where(OrderModel.user_id == user_id)
        if status_filter and status_filter != "all":
            query = query.where(OrderModel.status == status_filter)
        query = query.order_by(OrderModel.created_at.desc())
        orders = (await db.scalars(query)).all()
        return [cls._to_order_response(o) for o in orders]

    @classmethod
    async def get_order_detail(
        cls, db: AsyncSession, order_id: str, requester_id: str, requester_role: str
    ) -> OrderResponse:
        order = await db.scalar(select(OrderModel).where(OrderModel.id == order_id))
        if order is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")
        if order.user_id != requester_id and requester_role != "admin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to view this order",
            )
        return cls._to_order_response(order)

    # ---------------- Admin Operations ----------------
    @classmethod
    async def list_all_orders(cls, db: AsyncSession) -> list[OrderResponse]:
        orders = (await db.scalars(select(OrderModel).order_by(OrderModel.created_at.desc()))).all()
        return [cls._to_order_response(o) for o in orders]

    @classmethod
    async def update_order_status(
        cls, db: AsyncSession, order_id: str, new_status: OrderStatusType, admin_id: str
    ) -> OrderResponse:
        order = await db.scalar(select(OrderModel).where(OrderModel.id == order_id))
        if order is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found")

        previous_status = order.status
        order.status = new_status
        await db.commit()
        await db.refresh(order)

        # Future RabbitMQ scope: publish `order.status_updated` event
        await get_event_bus().publish(
            "order.status_updated",
            OrderStatusUpdatedEvent(
                order_id=order.id,
                previous_status=previous_status,
                new_status=new_status,
                updated_by=admin_id,
            ),
        )
        return cls._to_order_response(order)

    @staticmethod
    async def get_admin_metrics(db: AsyncSession) -> AdminOrderMetricsResponse:
        orders = (await db.scalars(select(OrderModel))).all()
        total_revenue = round(sum(o.total for o in orders if o.status != "cancelled"), 2)
        pending_orders = sum(1 for o in orders if o.status == "processing")
        delivered_orders = sum(1 for o in orders if o.status == "delivered")
        return AdminOrderMetricsResponse(
            total_revenue=total_revenue,
            total_orders=len(orders),
            pending_orders=pending_orders,
            delivered_orders=delivered_orders,
        )
