import hashlib
import hmac
import json
from decimal import Decimal
from uuid import uuid4

import pytest

from app.services.payment_webhooks import (
    WebhookPayloadError,
    WebhookSignatureError,
    parse_verified_payment_webhook,
    verify_hmac_sha256_signature,
)


SECRET = "test-webhook-secret-that-is-long-enough"


def make_payload(**overrides):
    payload = {
        "id": "evt_test_001",
        "type": "payment.succeeded",
        "data": {
            "payment_id": str(uuid4()),
            "transaction_reference": "provider-txn-123",
            "amount": "500.00",
            "currency": "MAD",
        },
    }
    payload.update(overrides)
    return json.dumps(payload, separators=(",", ":")).encode("utf-8")


def signature_for(body):
    digest = hmac.new(SECRET.encode(), body, hashlib.sha256).hexdigest()
    return f"sha256={digest}"


def test_valid_hmac_signature_is_accepted():
    body = make_payload()
    verify_hmac_sha256_signature(
        raw_body=body,
        signature_header=signature_for(body),
        secret=SECRET,
    )


def test_invalid_hmac_signature_is_rejected():
    with pytest.raises(WebhookSignatureError):
        verify_hmac_sha256_signature(
            raw_body=make_payload(),
            signature_header="sha256=" + ("0" * 64),
            secret=SECRET,
        )


def test_missing_hmac_signature_is_rejected():
    with pytest.raises(WebhookSignatureError):
        verify_hmac_sha256_signature(
            raw_body=make_payload(), signature_header=None, secret=SECRET
        )


def test_verified_success_event_is_normalized():
    body = make_payload()
    verify_hmac_sha256_signature(
        raw_body=body,
        signature_header=signature_for(body),
        secret=SECRET,
    )
    event = parse_verified_payment_webhook(body)
    assert event.event_id == "evt_test_001"
    assert event.payment_status == "Paid"
    assert event.amount == Decimal("500.00")
    assert event.currency == "MAD"
    assert event.transaction_reference == "provider-txn-123"
    assert event.payload_sha256 == hashlib.sha256(body).hexdigest()


def test_failed_event_does_not_require_transaction_reference():
    body = make_payload(
        **{
            "type": "payment.failed",
            "data": {
                "payment_id": str(uuid4()),
                "amount": "500.00",
                "currency": "MAD",
            },
        }
    )
    event = parse_verified_payment_webhook(body)
    assert event.payment_status == "Failed"
    assert event.transaction_reference is None


def test_success_event_requires_transaction_reference():
    body = make_payload(
        **{
            "data": {
                "payment_id": str(uuid4()),
                "amount": "500.00",
                "currency": "MAD",
            }
        }
    )
    with pytest.raises(WebhookPayloadError, match="transaction reference"):
        parse_verified_payment_webhook(body)


def test_unsupported_event_type_is_rejected():
    body = make_payload(**{"type": "refund.succeeded"})
    with pytest.raises(WebhookPayloadError, match="Unsupported"):
        parse_verified_payment_webhook(body)


def test_non_finite_amount_is_rejected():
    body = make_payload(
        **{
            "data": {
                "payment_id": str(uuid4()),
                "transaction_reference": "txn-123",
                "amount": "NaN",
                "currency": "MAD",
            }
        }
    )
    with pytest.raises(WebhookPayloadError, match="finite"):
        parse_verified_payment_webhook(body)
