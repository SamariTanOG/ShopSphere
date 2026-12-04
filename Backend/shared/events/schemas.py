from datetime import datetime, timezone
import uuid
from pydantic import BaseModel, Field


class BaseDomainEvent(BaseModel):
    """Base contract for asynchronous inter-service domain events (future RabbitMQ payloads)."""

    event_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    event_type: str
    occurred_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    source_service: str


class UserRegisteredEvent(BaseDomainEvent):
    event_type: str = "user.registered"
    source_service: str = "auth_service"
    user_id: str
    email: str
    name: str
    role: str


class OrderItemPayload(BaseModel):
    product_id: str
    quantity: int
    selected_color: str | None = None
    unit_price: float


class OrderCreatedEvent(BaseDomainEvent):
    event_type: str = "order.created"
    source_service: str = "order_service"
    order_id: str
    user_id: str
    user_email: str
    total_amount: float
    items: list[OrderItemPayload]


class OrderStatusUpdatedEvent(BaseDomainEvent):
    event_type: str = "order.status_updated"
    source_service: str = "order_service"
    order_id: str
    previous_status: str
    new_status: str
    updated_by: str


class ProductStockChangedEvent(BaseDomainEvent):
    event_type: str = "catalog.stock_changed"
    source_service: str = "catalog_service"
    product_id: str
    new_stock_count: int
    in_stock: bool


class PaymentProcessedEvent(BaseDomainEvent):
    event_type: str = "payment.processed"
    source_service: str = "payment_service"
    transaction_id: str
    order_id: str | None = None
    user_id: str
    provider: str
    amount: float
    currency: str
    status: str
