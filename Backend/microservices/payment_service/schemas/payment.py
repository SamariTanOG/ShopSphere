from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field

PaymentMethodType = Literal["credit_card", "paypal", "apple_pay", "upi"]
PaymentStatusType = Literal["pending", "requires_action", "succeeded", "failed", "refunded"]


class PaymentIntentCreateRequest(BaseModel):
    amount: float = Field(gt=0)
    currency: str = Field(default="USD", min_length=3, max_length=6)
    payment_method: PaymentMethodType = "credit_card"
    order_id: str | None = None
    card_last4: str | None = Field(default=None, max_length=8)


class PaymentConfirmRequest(BaseModel):
    payment_method_token: str | None = None
    card_last4: str | None = Field(default=None, max_length=8)


class PaymentRefundRequest(BaseModel):
    reason: str = Field(default="Customer requested refund", min_length=2, max_length=255)


class PaymentTransactionResponse(BaseModel):
    id: str
    order_id: str | None = None
    user_id: str
    provider: str
    payment_method: str
    provider_intent_id: str
    client_secret: str
    amount: float
    currency: str
    status: PaymentStatusType
    card_last4: str | None = None
    failure_reason: str | None = None
    trace_id: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class WebhookAckResponse(BaseModel):
    received: bool
    event_type: str
    transaction_id: str | None = None
