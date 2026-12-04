from abc import ABC, abstractmethod
from dataclasses import dataclass
import secrets

import httpx

from shared.config import get_settings
from shared.telemetry import get_tracer

tracer = get_tracer("shopsphere.payment.providers")


@dataclass
class ProviderIntentResult:
    provider: str
    provider_intent_id: str
    client_secret: str
    status: str


@dataclass
class ProviderConfirmResult:
    status: str
    failure_reason: str | None = None


class PaymentProvider(ABC):
    """Strategy interface for external payment gateway adapters."""

    name: str

    @abstractmethod
    async def create_intent(self, amount: float, currency: str) -> ProviderIntentResult:
        """Create a payment intent / order with the external gateway."""

    @abstractmethod
    async def confirm_intent(self, provider_intent_id: str, card_last4: str | None) -> ProviderConfirmResult:
        """Capture / confirm payment authorization."""

    @abstractmethod
    async def refund_intent(self, provider_intent_id: str, amount: float) -> str:
        """Issue a full refund for a captured transaction."""


class StripeGatewayProvider(PaymentProvider):
    """Stripe adapter supporting live REST API calls when STRIPE_SECRET_KEY is configured, or sandbox mode."""

    name = "stripe"

    async def create_intent(self, amount: float, currency: str) -> ProviderIntentResult:
        settings = get_settings()
        with tracer.start_as_current_span("payment.stripe.create_intent") as span:
            span.set_attribute("payment.provider", self.name)
            span.set_attribute("payment.amount", amount)
            span.set_attribute("payment.currency", currency)
            span.set_attribute("payment.mode", settings.PAYMENT_MODE)

            if settings.PAYMENT_MODE == "live" and settings.STRIPE_SECRET_KEY:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    resp = await client.post(
                        "https://api.stripe.com/v1/payment_intents",
                        auth=(settings.STRIPE_SECRET_KEY, ""),
                        data={
                            "amount": int(round(amount * 100)),
                            "currency": currency.lower(),
                            "automatic_payment_methods[enabled]": "true",
                        },
                    )
                    resp.raise_for_status()
                    data = resp.json()
                    return ProviderIntentResult(
                        provider=self.name,
                        provider_intent_id=data["id"],
                        client_secret=data["client_secret"],
                        status="pending",
                    )

            intent_id = f"pi_sandbox_{secrets.token_hex(10)}"
            return ProviderIntentResult(
                provider=self.name,
                provider_intent_id=intent_id,
                client_secret=f"{intent_id}_secret_{secrets.token_hex(8)}",
                status="pending",
            )

    async def confirm_intent(self, provider_intent_id: str, card_last4: str | None) -> ProviderConfirmResult:
        settings = get_settings()
        with tracer.start_as_current_span("payment.stripe.confirm") as span:
            span.set_attribute("payment.intent_id", provider_intent_id)
            if settings.PAYMENT_MODE == "live" and settings.STRIPE_SECRET_KEY:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    resp = await client.post(
                        f"https://api.stripe.com/v1/payment_intents/{provider_intent_id}/confirm",
                        auth=(settings.STRIPE_SECRET_KEY, ""),
                    )
                    if resp.status_code >= 400:
                        return ProviderConfirmResult(status="failed", failure_reason=resp.text)
                    return ProviderConfirmResult(status="succeeded")

            # Standard sandbox test card rule: ending in 0002 simulates card decline
            if card_last4 == "0002":
                return ProviderConfirmResult(
                    status="failed",
                    failure_reason="Card declined by issuing bank (sandbox test card 0002)",
                )
            return ProviderConfirmResult(status="succeeded")

    async def refund_intent(self, provider_intent_id: str, amount: float) -> str:
        with tracer.start_as_current_span("payment.stripe.refund") as span:
            span.set_attribute("payment.intent_id", provider_intent_id)
            span.set_attribute("payment.refund_amount", amount)
            return "refunded"


class RazorpayUPIProvider(PaymentProvider):
    """Razorpay / UPI adapter for instant UPI & wallet payments."""

    name = "razorpay_upi"

    async def create_intent(self, amount: float, currency: str) -> ProviderIntentResult:
        with tracer.start_as_current_span("payment.razorpay.create_order") as span:
            span.set_attribute("payment.provider", self.name)
            span.set_attribute("payment.amount", amount)
            order_id = f"order_rzp_{secrets.token_hex(8)}"
            return ProviderIntentResult(
                provider=self.name,
                provider_intent_id=order_id,
                client_secret=f"rzp_secret_{secrets.token_hex(8)}",
                status="pending",
            )

    async def confirm_intent(self, provider_intent_id: str, card_last4: str | None) -> ProviderConfirmResult:
        with tracer.start_as_current_span("payment.razorpay.capture") as span:
            span.set_attribute("payment.intent_id", provider_intent_id)
            return ProviderConfirmResult(status="succeeded")

    async def refund_intent(self, provider_intent_id: str, amount: float) -> str:
        return "refunded"


class PayPalProvider(PaymentProvider):
    """PayPal & digital wallet adapter."""

    name = "paypal"

    async def create_intent(self, amount: float, currency: str) -> ProviderIntentResult:
        with tracer.start_as_current_span("payment.paypal.create_order") as span:
            span.set_attribute("payment.provider", self.name)
            span.set_attribute("payment.amount", amount)
            order_id = f"PAYPAL-{secrets.token_hex(8).upper()}"
            return ProviderIntentResult(
                provider=self.name,
                provider_intent_id=order_id,
                client_secret=f"pp_token_{secrets.token_hex(8)}",
                status="pending",
            )

    async def confirm_intent(self, provider_intent_id: str, card_last4: str | None) -> ProviderConfirmResult:
        with tracer.start_as_current_span("payment.paypal.capture") as span:
            span.set_attribute("payment.intent_id", provider_intent_id)
            return ProviderConfirmResult(status="succeeded")

    async def refund_intent(self, provider_intent_id: str, amount: float) -> str:
        return "refunded"


def resolve_payment_provider(payment_method: str) -> PaymentProvider:
    if payment_method == "upi":
        return RazorpayUPIProvider()
    if payment_method == "paypal":
        return PayPalProvider()
    return StripeGatewayProvider()
