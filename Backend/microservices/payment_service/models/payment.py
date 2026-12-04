from datetime import datetime, timezone
import uuid

from sqlalchemy import DateTime, Float, String
from sqlalchemy.orm import Mapped, mapped_column

from microservices.payment_service.database.session import Base


class PaymentTransactionModel(Base):
    """SQLAlchemy ORM model tracking payment intents, captures, and refunds."""

    __tablename__ = "payment_transactions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True, default=lambda: f"txn-{uuid.uuid4().hex[:12]}")
    order_id: Mapped[str | None] = mapped_column(String(32), index=True, nullable=True)
    user_id: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    provider: Mapped[str] = mapped_column(String(32), nullable=False)
    payment_method: Mapped[str] = mapped_column(String(32), nullable=False)
    provider_intent_id: Mapped[str] = mapped_column(String(128), unique=True, index=True, nullable=False)
    client_secret: Mapped[str] = mapped_column(String(196), nullable=False)
    amount: Mapped[float] = mapped_column(Float, nullable=False)
    currency: Mapped[str] = mapped_column(String(12), default="USD", nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="pending", index=True, nullable=False)
    card_last4: Mapped[str | None] = mapped_column(String(8), nullable=True)
    failure_reason: Mapped[str | None] = mapped_column(String(255), nullable=True)
    trace_id: Mapped[str | None] = mapped_column(String(64), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
