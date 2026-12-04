import logging
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from microservices.notification_service.database import AsyncSessionLocal
from microservices.notification_service.models.notification import NotificationModel
from microservices.notification_service.schemas.notification import NotificationResponse
from shared.telemetry import get_tracer

logger = logging.getLogger("shopsphere.notification.service")
tracer = get_tracer("shopsphere.notification.service")


class NotificationService:
    """Consumes RabbitMQ domain events and serves user/admin notification feeds."""

    @staticmethod
    def _format_event(payload: dict[str, Any]) -> tuple[str | None, str, str]:
        event_type = payload.get("event_type", "unknown")
        if event_type == "user.registered":
            return (
                payload.get("user_id"),
                "Welcome to ShopSphere!",
                f"Account created for {payload.get('name', 'Shopper')} ({payload.get('email', '')}).",
            )
        if event_type == "order.created":
            return (
                payload.get("user_id"),
                f"Order #{payload.get('order_id')} Confirmed",
                f"Thank you for your order! Total charged: ${float(payload.get('total_amount', 0)):.2f}.",
            )
        if event_type == "order.status_updated":
            return (
                None,
                f"Order #{payload.get('order_id')} Status Updated",
                f"Order transitioned from '{payload.get('previous_status')}' to '{payload.get('new_status')}'.",
            )
        if event_type == "payment.processed":
            return (
                payload.get("user_id"),
                f"Payment {str(payload.get('status', '')).title()}",
                f"Transaction {payload.get('transaction_id')} via {payload.get('provider')} "
                f"for ${float(payload.get('amount', 0)):.2f} is {payload.get('status')}.",
            )
        if event_type == "catalog.stock_changed":
            return (
                None,
                "Inventory Stock Updated",
                f"Product {payload.get('product_id')} stock is now {payload.get('new_stock_count')} units.",
            )
        return (None, f"Domain Event: {event_type}", str(payload))

    @classmethod
    async def handle_domain_event(cls, payload: dict[str, Any]) -> None:
        """RabbitMQ consumer handler persisting all domain events as notifications."""
        with tracer.start_as_current_span("notification.events.consume") as span:
            event_id = str(payload.get("event_id", ""))
            event_type = str(payload.get("event_type", "unknown"))
            span.set_attribute("notification.event_id", event_id)
            span.set_attribute("notification.event_type", event_type)

            user_id, title, message = cls._format_event(payload)
            async with AsyncSessionLocal() as db:
                notif = NotificationModel(
                    event_id=event_id,
                    event_type=event_type,
                    user_id=user_id,
                    title=title,
                    message=message,
                    payload=payload,
                )
                db.add(notif)
                await db.commit()
            logger.info("[NotificationConsumer] Stored %s (%s)", event_type, event_id)

    @staticmethod
    async def list_user_notifications(db: AsyncSession, user_id: str) -> list[NotificationResponse]:
        rows = (
            await db.scalars(
                select(NotificationModel)
                .where(NotificationModel.user_id == user_id)
                .order_by(NotificationModel.created_at.desc())
            )
        ).all()
        return [NotificationResponse.model_validate(r) for r in rows]

    @staticmethod
    async def list_all_notifications(db: AsyncSession) -> list[NotificationResponse]:
        rows = (
            await db.scalars(select(NotificationModel).order_by(NotificationModel.created_at.desc()))
        ).all()
        return [NotificationResponse.model_validate(r) for r in rows]

    @staticmethod
    async def mark_as_read(
        db: AsyncSession, notification_id: str, user_id: str, role: str
    ) -> NotificationResponse:
        notif = await db.scalar(
            select(NotificationModel).where(NotificationModel.id == notification_id)
        )
        if notif is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")
        if notif.user_id != user_id and role != "admin":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")

        notif.is_read = True
        await db.commit()
        await db.refresh(notif)
        return NotificationResponse.model_validate(notif)
