from decimal import Decimal
from types import SimpleNamespace
from uuid import uuid4

import pytest

from app.services.payment_providers import (
    PaymentProviderNotConfigured,
    SandboxPaymentProvider,
    get_payment_provider,
)


def test_sandbox_mode_resolves_sandbox_provider():
    provider = get_payment_provider(SimpleNamespace(payment_mode="sandbox"))

    assert isinstance(provider, SandboxPaymentProvider)
    assert provider.payment_provider == "Sandbox"
    assert provider.mode == "sandbox"


def test_sandbox_provider_creates_provider_neutral_checkout_session():
    provider = SandboxPaymentProvider()
    payment_id = uuid4()

    session = provider.create_checkout_session(
        payment_id=payment_id,
        reservation_id=uuid4(),
        amount=Decimal("500.00"),
        currency="MAD",
    )

    assert session.payment_provider == "Sandbox"
    assert session.mode == "sandbox"
    assert session.checkout_url is None
    assert session.sandbox_completion_path == (
        f"/api/v1/payments/{payment_id}/sandbox/complete"
    )


def test_sandbox_provider_normalizes_success_and_failure_results():
    provider = SandboxPaymentProvider()

    success = provider.simulate_payment_result("success")
    failure = provider.simulate_payment_result("failure")

    assert success.payment_status == "Paid"
    assert success.transaction_reference.startswith("sandbox_")
    assert failure.payment_status == "Failed"
    assert failure.transaction_reference is None


def test_live_mode_requires_a_real_provider_adapter():
    with pytest.raises(
        PaymentProviderNotConfigured,
        match="Live payment processing is not configured",
    ):
        get_payment_provider(SimpleNamespace(payment_mode="live"))
