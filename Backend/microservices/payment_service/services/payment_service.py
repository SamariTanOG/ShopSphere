import hashlib
import hmac
import json

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from microservices.payment_service.models.payment import PaymentTransactionModel
from microservices.payment_service.schemas.payment import (
    PaymentConfirmRequest,
    PaymentIntentCreateRequest,
    PaymentTransactionResponse,
    WebhookAckResponse,
)
from microservices.payment_service.services.providers import resolve_payment_provider
from shared.config import get_settings
from shared.events import PaymentProcessedEvent, get_event_bus
from shared.telemetry import get_current_trace_ids, get_tracer, set_span_attributes

tracer = get_tracer("shopsphere.payment.service")


class PaymentService:
    """Business logic for payment intents, capture, refunds, and webhook verification."""

    @classmethod
    async def create_intent(
        cls, db: AsyncSession, user_id: str, payload: PaymentIntentCreateRequest
    ) -> PaymentTransactionResponse:
        with tracer.start_as_current_span("payment.service.create_intent"):
            provider = resolve_payment_provider(payload.payment_method)
            result = await provider.create_intent(payload.amount, payload.currency)
            trace_id, _ = get_current_trace_ids()

            txn = PaymentTransactionModel(
                order_id=payload.order_id,
                user_id=user_id,
                provider=result.provider,
                payment_method=payload.payment_method,
                provider_intent_id=result.provider_intent_id,
                client_secret=result.client_secret,
                amount=round(payload.amount, 2),
                currency=payload.currency.upper(),
                status=result.status,
                card_last4=payload.card_last4,
                trace_id=trace_id,
            )
            db.add(txn)
            await db.commit()
            await db.refresh(txn)

            set_span_attributes(
                {
                    "payment.transaction_id": txn.id,
                    "payment.provider": txn.provider,
                    "payment.amount": txn.amount,
                }
            )
            return PaymentTransactionResponse.model_validate(txn)

    @classmethod
    async def confirm_payment(
        cls,
        db: AsyncSession,
        transaction_id: str,
        user_id: str,
        role: str,
        payload: PaymentConfirmRequest,
    ) -> PaymentTransactionResponse:
        with tracer.start_as_current_span("payment.service.confirm_payment"):
            txn = await db.scalar(
                select(PaymentTransactionModel).where(PaymentTransactionModel.id == transaction_id)
            )
            if txn is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Payment transaction not found",
                )
            if txn.user_id != user_id and role != "admin":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Not authorized to confirm this payment",
                )
            if txn.status == "succeeded":
                return PaymentTransactionResponse.model_validate(txn)

            card_last4 = payload.card_last4 or txn.card_last4
            provider = resolve_payment_provider(txn.payment_method)
            confirm_result = await provider.confirm_intent(txn.provider_intent_id, card_last4)

            txn.status = confirm_result.status
            txn.failure_reason = confirm_result.failure_reason
            if card_last4:
                txn.card_last4 = card_last4

            trace_id, _ = get_current_trace_ids()
            if trace_id:
                txn.trace_id = trace_id

            await db.commit()
            await db.refresh(txn)

            await get_event_bus().publish(
                "payment.processed",
                PaymentProcessedEvent(
                    transaction_id=txn.id,
                    order_id=txn.order_id,
                    user_id=txn.user_id,
                    provider=txn.provider,
                    amount=txn.amount,
                    currency=txn.currency,
                    status=txn.status,
                ),
            )

            if txn.status == "failed":
                raise HTTPException(
                    status_code=status.HTTP_402_PAYMENT_REQUIRED,
                    detail=txn.failure_reason or "Payment authorization failed",
                )

            return PaymentTransactionResponse.model_validate(txn)

    @staticmethod
    async def get_transaction(
        db: AsyncSession, transaction_id: str, user_id: str, role: str
    ) -> PaymentTransactionResponse:
        txn = await db.scalar(
            select(PaymentTransactionModel).where(PaymentTransactionModel.id == transaction_id)
        )
        if txn is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")
        if txn.user_id != user_id and role != "admin":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Forbidden")
        return PaymentTransactionResponse.model_validate(txn)

    @staticmethod
    async def list_user_transactions(db: AsyncSession, user_id: str) -> list[PaymentTransactionResponse]:
        rows = (
            await db.scalars(
                select(PaymentTransactionModel)
                .where(PaymentTransactionModel.user_id == user_id)
                .order_by(PaymentTransactionModel.created_at.desc())
            )
        ).all()
        return [PaymentTransactionResponse.model_validate(r) for r in rows]

    @staticmethod
    async def list_all_transactions(db: AsyncSession) -> list[PaymentTransactionResponse]:
        rows = (
            await db.scalars(
                select(PaymentTransactionModel).order_by(PaymentTransactionModel.created_at.desc())
            )
        ).all()
        return [PaymentTransactionResponse.model_validate(r) for r in rows]

    @classmethod
    async def refund_payment(
        cls, db: AsyncSession, transaction_id: str, reason: str
    ) -> PaymentTransactionResponse:
        with tracer.start_as_current_span("payment.service.refund_payment"):
            txn = await db.scalar(
                select(PaymentTransactionModel).where(PaymentTransactionModel.id == transaction_id)
            )
            if txn is None:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Transaction not found")
            if txn.status != "succeeded":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Only succeeded payments can be refunded",
                )

            provider = resolve_payment_provider(txn.payment_method)
            txn.status = await provider.refund_intent(txn.provider_intent_id, txn.amount)
            txn.failure_reason = f"Refunded: {reason}"
            await db.commit()
            await db.refresh(txn)

            await get_event_bus().publish(
                "payment.processed",
                PaymentProcessedEvent(
                    transaction_id=txn.id,
                    order_id=txn.order_id,
                    user_id=txn.user_id,
                    provider=txn.provider,
                    amount=txn.amount,
                    currency=txn.currency,
                    status=txn.status,
                ),
            )
            return PaymentTransactionResponse.model_validate(txn)

    @staticmethod
    async def handle_webhook(
        db: AsyncSession, signature: str | None, raw_body: bytes
    ) -> WebhookAckResponse:
        settings = get_settings()
        if signature:
            expected = hmac.new(
                settings.STRIPE_WEBHOOK_SECRET.encode("utf-8"),
                raw_body,
                hashlib.sha256,
            ).hexdigest()
            if not hmac.compare_digest(signature, expected):
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid webhook signature",
                )

        payload = json.loads(raw_body.decode("utf-8"))
        event_type = payload.get("type", "payment_intent.succeeded")
        intent_id = payload.get("provider_intent_id")
        txn_id = None
        if intent_id:
            txn = await db.scalar(
                select(PaymentTransactionModel).where(
                    PaymentTransactionModel.provider_intent_id == intent_id
                )
            )
            if txn is not None:
                txn.status = "succeeded" if "succeeded" in event_type else txn.status
                await db.commit()
                txn_id = txn.id

        return WebhookAckResponse(received=True, event_type=event_type, transaction_id=txn_id)
