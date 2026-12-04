import hashlib
import hmac
import json
from decimal import Decimal
from types import SimpleNamespace
from uuid import uuid4

from pydantic import SecretStr
from sqlalchemy import select

from app.models import Payment, PaymentWebhookEvent, ReservationStatusHistory
from test_sandbox_payments import client, db_session, payment_setup


WEBHOOK_SECRET = "integration-webhook-secret-for-tests"


def signed_event(payment, *, event_id="evt_charipay_001", amount="500.00"):
    body = json.dumps(
        {
            "id": event_id,
            "type": "payment.succeeded",
            "data": {
                "payment_id": str(payment.id),
                "transaction_reference": "charipay-txn-001",
                "amount": amount,
                "currency": "MAD",
            },
        },
        separators=(",", ":"),
    ).encode()
    signature = hmac.new(
        WEBHOOK_SECRET.encode(), body, hashlib.sha256
    ).hexdigest()
    return body, f"sha256={signature}"


def enable_live_webhooks(monkeypatch):
    from app.api.routes import payments as payments_route

    monkeypatch.setattr(
        payments_route,
        "get_settings",
        lambda: SimpleNamespace(
            payment_mode="live",
            payment_webhook_secret=SecretStr(WEBHOOK_SECRET),
        ),
    )


def make_pending_payment(db_session, payment_setup):
    payment = Payment(
        reservation_id=payment_setup["reservation"].id,
        amount=Decimal("500.00"),
        currency="MAD",
        payment_method="Card",
        payment_provider="ChariPay",
        payment_status="Pending",
    )
    db_session.add(payment)
    db_session.flush()
    return payment


def test_signed_webhook_confirms_payment_and_reservation(
    client, db_session, payment_setup, monkeypatch
):
    enable_live_webhooks(monkeypatch)
    payment = make_pending_payment(db_session, payment_setup)
    body, signature = signed_event(payment)

    response = client.post(
        "/api/v1/payments/webhooks/charipay",
        content=body,
        headers={"x-webhook-signature": signature},
    )

    assert response.status_code == 200
    assert response.json() == {"received": True, "duplicate": False}
    db_session.refresh(payment)
    db_session.refresh(payment_setup["reservation"])
    assert payment.payment_status == "Paid"
    assert payment.transaction_reference == "charipay-txn-001"
    assert payment_setup["reservation"].reservation_status == "Confirmed"
    event = db_session.scalar(
        select(PaymentWebhookEvent).where(
            PaymentWebhookEvent.event_id == "evt_charipay_001"
        )
    )
    assert event.processing_status == "Processed"
    history = db_session.scalars(
        select(ReservationStatusHistory).where(
            ReservationStatusHistory.reservation_id == payment_setup["reservation"].id,
            ReservationStatusHistory.new_status == "Confirmed",
        )
    ).all()
    assert len(history) == 1


def test_repeated_webhook_event_is_processed_only_once(
    client, db_session, payment_setup, monkeypatch
):
    enable_live_webhooks(monkeypatch)
    payment = make_pending_payment(db_session, payment_setup)
    body, signature = signed_event(payment)

    first = client.post(
        "/api/v1/payments/webhooks/charipay",
        content=body,
        headers={"x-webhook-signature": signature},
    )
    second = client.post(
        "/api/v1/payments/webhooks/charipay",
        content=body,
        headers={"x-webhook-signature": signature},
    )

    assert first.status_code == 200
    assert second.status_code == 200
    assert second.json()["duplicate"] is True
    events = db_session.scalars(
        select(PaymentWebhookEvent).where(
            PaymentWebhookEvent.event_id == "evt_charipay_001"
        )
    ).all()
    assert len(events) == 1
    histories = db_session.scalars(
        select(ReservationStatusHistory).where(
            ReservationStatusHistory.reservation_id == payment_setup["reservation"].id,
            ReservationStatusHistory.new_status == "Confirmed",
        )
    ).all()
    assert len(histories) == 1


def test_invalid_webhook_signature_is_rejected_without_saving_event(
    client, db_session, payment_setup, monkeypatch
):
    enable_live_webhooks(monkeypatch)
    payment = make_pending_payment(db_session, payment_setup)
    body, _ = signed_event(payment)

    response = client.post(
        "/api/v1/payments/webhooks/charipay",
        content=body,
        headers={"x-webhook-signature": "sha256=" + ("0" * 64)},
    )

    assert response.status_code == 401
    assert db_session.scalar(
        select(PaymentWebhookEvent).where(
            PaymentWebhookEvent.event_id == "evt_charipay_001"
        )
    ) is None


def test_webhook_amount_mismatch_is_rejected_and_audited(
    client, db_session, payment_setup, monkeypatch
):
    enable_live_webhooks(monkeypatch)
    payment = make_pending_payment(db_session, payment_setup)
    body, signature = signed_event(payment, amount="1.00")

    response = client.post(
        "/api/v1/payments/webhooks/charipay",
        content=body,
        headers={"x-webhook-signature": signature},
    )

    assert response.status_code == 400
    db_session.refresh(payment)
    assert payment.payment_status == "Pending"
    event = db_session.scalar(
        select(PaymentWebhookEvent).where(
            PaymentWebhookEvent.event_id == "evt_charipay_001"
        )
    )
    assert event.processing_status == "Rejected"
    assert "amount or currency" in event.failure_reason
