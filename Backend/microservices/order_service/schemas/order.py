from typing import Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field

ShippingMethodType = Literal["standard", "express", "overnight"]
PaymentMethodType = Literal["credit_card", "paypal", "apple_pay", "upi"]
OrderStatusType = Literal["processing", "shipped", "delivered", "cancelled"]


class ProductSnapshotSchema(BaseModel):
    id: str
    name: str
    category: str
    price: float
    image: str
    original_price: float | None = None


class ShippingAddressSchema(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(default="", max_length=40)
    street: str = Field(min_length=2, max_length=255)
    apartment: str | None = ""
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(default="", max_length=100)
    zip_code: str = Field(min_length=2, max_length=32)
    country: str = Field(default="United States", max_length=100)


class CartItemAddRequest(BaseModel):
    product: ProductSnapshotSchema
    quantity: int = Field(default=1, ge=1, le=50)
    selected_color: str | None = None


class CartItemUpdateRequest(BaseModel):
    quantity: int = Field(ge=0, le=50)
    selected_color: str | None = None


class CartItemResponse(BaseModel):
    id: str
    product: ProductSnapshotSchema
    quantity: int
    selected_color: str | None = None


class CartResponse(BaseModel):
    user_id: str
    items: list[CartItemResponse]
    subtotal: float
    item_count: int


class PromoValidateRequest(BaseModel):
    code: str = Field(min_length=1, max_length=40)


class PromoValidateResponse(BaseModel):
    valid: bool
    code: str
    discount_rate: float
    message: str


class CheckoutItemInput(BaseModel):
    product: ProductSnapshotSchema
    quantity: int = Field(ge=1, le=50)
    selected_color: str | None = None


class CheckoutRequest(BaseModel):
    shipping_address: ShippingAddressSchema
    shipping_method: ShippingMethodType = "standard"
    payment_method: PaymentMethodType = "credit_card"
    card_last4: str | None = Field(default=None, max_length=8)
    payment_transaction_id: str | None = Field(default=None, max_length=64)
    promo_code: str | None = None
    items: list[CheckoutItemInput] | None = None


class OrderItemResponse(BaseModel):
    product: ProductSnapshotSchema
    quantity: int
    selected_color: str | None = None
    unit_price: float


class OrderResponse(BaseModel):
    id: str
    user_id: str
    date: str
    status: OrderStatusType
    tracking_number: str | None = None
    carrier: str | None = None
    shipping_address: ShippingAddressSchema
    shipping_method: ShippingMethodType
    payment_method: PaymentMethodType
    card_last4: str | None = None
    payment_transaction_id: str | None = None
    payment_status: str = "succeeded"
    subtotal: float
    shipping_cost: float
    discount: float
    tax: float
    total: float
    estimated_delivery: str
    items: list[OrderItemResponse]

    model_config = ConfigDict(from_attributes=True)


class OrderStatusUpdateRequest(BaseModel):
    status: OrderStatusType


class AdminOrderMetricsResponse(BaseModel):
    total_revenue: float
    total_orders: int
    pending_orders: int
    delivered_orders: int
