import logging
from typing import Any

from sqlalchemy import select

from microservices.catalog_service.database import AsyncSessionLocal
from microservices.catalog_service.models.product import ProductModel
from shared.events import ProductStockChangedEvent, get_event_bus
from shared.telemetry import get_tracer

logger = logging.getLogger("shopsphere.catalog.events")
tracer = get_tracer("shopsphere.catalog.events")


async def handle_order_created(payload: dict[str, Any]) -> None:
    """
    RabbitMQ consumer for `order.created`.
    Automatically decrements product inventory stock when an order is placed.
    """
    items = payload.get("items", [])
    order_id = payload.get("order_id")
    if not items:
        return

    with tracer.start_as_current_span("catalog.events.handle_order_created") as span:
        span.set_attribute("order.id", str(order_id or ""))
        async with AsyncSessionLocal() as db:
            changed_events: list[ProductStockChangedEvent] = []
            for item in items:
                product_id = item.get("product_id")
                qty = int(item.get("quantity", 0))
                if not product_id or qty <= 0:
                    continue

                product = await db.scalar(
                    select(ProductModel).where(ProductModel.id == product_id)
                )
                if product is None:
                    continue

                product.stock_count = max(0, product.stock_count - qty)
                product.in_stock = product.stock_count > 0
                changed_events.append(
                    ProductStockChangedEvent(
                        product_id=product.id,
                        new_stock_count=product.stock_count,
                        in_stock=product.in_stock,
                    )
                )

            await db.commit()

        for evt in changed_events:
            await get_event_bus().publish("catalog.stock_changed", evt)
        logger.info(
            "[CatalogConsumer] Processed order.created order_id=%s updated_products=%d",
            order_id,
            len(changed_events),
        )
