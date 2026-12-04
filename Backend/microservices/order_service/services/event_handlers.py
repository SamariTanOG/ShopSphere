import logging
from typing import Any

from sqlalchemy import or_, select

from microservices.order_service.database import AsyncSessionLocal
from microservices.order_service.models.order import OrderModel
from shared.telemetry import get_tracer

logger = logging.getLogger("shopsphere.order.events")
tracer = get_tracer("shopsphere.order.events")


async def handle_payment_processed(payload: dict[str, Any]) -> None:
    """
    RabbitMQ consumer for `payment.processed`.
    Synchronizes payment refunds or status changes from payment_service into orders.db.
    """
    txn_id = payload.get("transaction_id")
    order_id = payload.get("order_id")
    new_payment_status = payload.get("status")
    if not txn_id and not order_id:
        return

    with tracer.start_as_current_span("order.events.handle_payment_processed") as span:
        span.set_attribute("payment.transaction_id", str(txn_id or ""))
        span.set_attribute("payment.status", str(new_payment_status or ""))

        async with AsyncSessionLocal() as db:
            filters = []
            if order_id:
                filters.append(OrderModel.id == order_id)
            if txn_id:
                filters.append(OrderModel.payment_transaction_id == txn_id)

            order = await db.scalar(select(OrderModel).where(or_(*filters)))
            if order is None:
                return

            if new_payment_status:
                order.payment_status = new_payment_status
                if new_payment_status == "refunded" and order.status != "cancelled":
                    order.status = "cancelled"
            await db.commit()
            logger.info(
                "[OrderConsumer] Synced payment.processed order_id=%s payment_status=%s",
                order.id,
                order.payment_status,
            )
