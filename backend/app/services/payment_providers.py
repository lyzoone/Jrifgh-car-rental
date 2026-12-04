from dataclasses import dataclass
from decimal import Decimal
from typing import Literal, Protocol
from uuid import UUID
import uuid


PaymentMode = Literal["sandbox", "live"]
PaymentOutcome = Literal["success", "failure"]
ProviderPaymentStatus = Literal["Paid", "Failed"]


@dataclass(frozen=True)
class CheckoutSession:
    """Provider-neutral details needed by the API to continue checkout."""

    payment_provider: str
    mode: PaymentMode
    checkout_url: str | None = None
    sandbox_completion_path: str | None = None


@dataclass(frozen=True)
class ProviderPaymentResult:
    """Normalized result returned by a payment provider adapter."""

    payment_status: ProviderPaymentStatus
    transaction_reference: str | None = None


class PaymentProvider(Protocol):
    """Contract implemented by each payment provider adapter."""

    payment_provider: str
    mode: PaymentMode

    def create_checkout_session(
        self,
        *,
        payment_id: UUID,
        reservation_id: UUID,
        amount: Decimal,
        currency: str,
    ) -> CheckoutSession:
        ...

    def simulate_payment_result(
        self, outcome: PaymentOutcome
    ) -> ProviderPaymentResult:
        ...


class PaymentProviderNotConfigured(RuntimeError):
    """Raised when the selected payment mode has no configured adapter."""


class SandboxPaymentProvider:
    """Local-only provider adapter; it never contacts a payment network."""

    payment_provider = "Sandbox"
    mode: PaymentMode = "sandbox"

    def create_checkout_session(
        self,
        *,
        payment_id: UUID,
        reservation_id: UUID,
        amount: Decimal,
        currency: str,
    ) -> CheckoutSession:
        # The unused values are part of the common provider contract. A real
        # adapter will need them when creating a hosted provider checkout.
        del reservation_id, amount, currency
        return CheckoutSession(
            payment_provider=self.payment_provider,
            mode=self.mode,
            sandbox_completion_path=(
                f"/api/v1/payments/{payment_id}/sandbox/complete"
            ),
        )

    def simulate_payment_result(
        self, outcome: PaymentOutcome
    ) -> ProviderPaymentResult:
        if outcome == "failure":
            return ProviderPaymentResult(payment_status="Failed")

        return ProviderPaymentResult(
            payment_status="Paid",
            transaction_reference=f"sandbox_{uuid.uuid4().hex}",
        )


def get_payment_provider(settings: object) -> PaymentProvider:
    """Resolve the configured provider without silently enabling live payments."""
    payment_mode = getattr(settings, "payment_mode", "sandbox")

    if payment_mode == "sandbox":
        return SandboxPaymentProvider()

    raise PaymentProviderNotConfigured(
        "Live payment processing is not configured. "
        "A provider adapter and approved merchant credentials are required."
    )
