from typing import Annotated

from fastapi import APIRouter, Depends, Header, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from microservices.payment_service.database import get_db
from microservices.payment_service.middleware import CurrentUser, get_current_user, require_admin
from microservices.payment_service.schemas import (
    PaymentConfirmRequest,
    PaymentIntentCreateRequest,
    PaymentRefundRequest,
    PaymentTransactionResponse,
    WebhookAckResponse,
)
from microservices.payment_service.services import PaymentService

router = APIRouter(tags=["Payment Gateway"])


@router.post(
    "/api/payments/intents",
    response_model=PaymentTransactionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_payment_intent(
    payload: PaymentIntentCreateRequest,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> PaymentTransactionResponse:
    """Protected route: initialize a payment intent with Stripe, Razorpay/UPI, or PayPal."""
    return await PaymentService.create_intent(db, current_user.id, payload)


@router.post("/api/payments/{transaction_id}/confirm", response_model=PaymentTransactionResponse)
async def confirm_payment(
    transaction_id: str,
    payload: PaymentConfirmRequest,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> PaymentTransactionResponse:
    """Protected route: confirm and capture funds for an existing payment intent."""
    return await PaymentService.confirm_payment(
        db, transaction_id, current_user.id, current_user.role, payload
    )


@router.get("/api/payments/my", response_model=list[PaymentTransactionResponse])
async def list_my_payments(
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[PaymentTransactionResponse]:
    """Protected route: list payment receipts belonging to the authenticated user."""
    return await PaymentService.list_user_transactions(db, current_user.id)


@router.get("/api/payments/{transaction_id}", response_model=PaymentTransactionResponse)
async def get_payment_detail(
    transaction_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> PaymentTransactionResponse:
    """Protected route: inspect a single payment transaction (owner or admin)."""
    return await PaymentService.get_transaction(db, transaction_id, current_user.id, current_user.role)


@router.get("/api/admin/payments", response_model=list[PaymentTransactionResponse])
async def admin_list_payments(
    _admin: Annotated[CurrentUser, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[PaymentTransactionResponse]:
    """Admin-only protected route: list all payment gateway transactions."""
    return await PaymentService.list_all_transactions(db)


@router.post("/api/payments/{transaction_id}/refund", response_model=PaymentTransactionResponse)
async def refund_payment(
    transaction_id: str,
    payload: PaymentRefundRequest,
    _admin: Annotated[CurrentUser, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> PaymentTransactionResponse:
    """Admin-only protected route: issue a full refund via the payment gateway."""
    return await PaymentService.refund_payment(db, transaction_id, payload.reason)


@router.post("/api/payments/webhook", response_model=WebhookAckResponse)
async def payment_webhook(
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
    x_webhook_signature: Annotated[str | None, Header(alias="X-Webhook-Signature")] = None,
) -> WebhookAckResponse:
    """Payment gateway webhook endpoint verifying HMAC-SHA256 signatures."""
    raw_body = await request.body()
    return await PaymentService.handle_webhook(db, x_webhook_signature, raw_body)
