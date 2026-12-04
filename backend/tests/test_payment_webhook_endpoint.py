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
            charipay_webhook_secret=SecretStr(WEBHOOK_SECRET),
        ),
    )


def test_unknown_provider_webhook_is_not_accepted(
    client, monkeypatch
):
    enable_live_webhooks(monkeypatch)

    response = client.post(
        "/api/v1/payments/webhooks/unregistered-provider",
        content=b"{}",
        headers={"x-webhook-signature": "sha256=" + ("0" * 64)},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Payment provider not found."


def test_provider_without_its_own_secret_is_not_accepted(
    client, monkeypatch
):
    from app.api.routes import payments as payments_route

    monkeypatch.setattr(
        payments_route,
        "get_settings",
        lambda: SimpleNamespace(
            payment_mode="live",
            charipay_webhook_secret=None,
            naps_webhook_secret=None,
        ),
    )

    response = client.post(
        "/api/v1/payments/webhooks/charipay",
        content=b"{}",
    )

    assert response.status_code == 503
    assert "not configured for this provider" in response.json()["detail"]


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


def test_same_event_id_with_modified_payload_is_rejected(
    client, db_session, payment_setup, monkeypatch
):
    enable_live_webhooks(monkeypatch)
    payment = make_pending_payment(db_session, payment_setup)
    original_body, original_signature = signed_event(payment)
    modified_body, modified_signature = signed_event(payment, amount="499.00")

    first = client.post(
        "/api/v1/payments/webhooks/charipay",
        content=original_body,
        headers={"x-webhook-signature": original_signature},
    )
    second = client.post(
        "/api/v1/payments/webhooks/charipay",
        content=modified_body,
        headers={"x-webhook-signature": modified_signature},
    )

    assert first.status_code == 200
    assert second.status_code == 409
    assert "different payload" in second.json()["detail"]
    db_session.refresh(payment)
    assert payment.payment_status == "Paid"
    events = db_session.scalars(
        select(PaymentWebhookEvent).where(
            PaymentWebhookEvent.payment_provider == "charipay",
            PaymentWebhookEvent.event_id == "evt_charipay_001",
        )
    ).all()
    assert len(events) == 1
    assert events[0].payload_sha256 == hashlib.sha256(original_body).hexdigest()


def test_rejected_webhook_event_cannot_be_replayed(
    client, db_session, payment_setup, monkeypatch
):
    enable_live_webhooks(monkeypatch)
    payment = make_pending_payment(db_session, payment_setup)
    body, signature = signed_event(payment, amount="1.00")
    headers = {"x-webhook-signature": signature}

    first = client.post(
        "/api/v1/payments/webhooks/charipay",
        content=body,
        headers=headers,
    )
    replay = client.post(
        "/api/v1/payments/webhooks/charipay",
        content=body,
        headers=headers,
    )

    assert first.status_code == 400
    assert replay.status_code == 409
    assert "amount or currency" in replay.json()["detail"]
    db_session.refresh(payment)
    assert payment.payment_status == "Pending"
    events = db_session.scalars(
        select(PaymentWebhookEvent).where(
            PaymentWebhookEvent.payment_provider == "charipay",
            PaymentWebhookEvent.event_id == "evt_charipay_001",
        )
    ).all()
    assert len(events) == 1
    assert events[0].processing_status == "Rejected"
