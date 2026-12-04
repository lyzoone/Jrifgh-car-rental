import hashlib
import hmac
import json
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from uuid import UUID


class WebhookSignatureError(ValueError):
    """Raised when a provider webhook signature is missing or invalid."""


class WebhookPayloadError(ValueError):
    """Raised when a verified webhook body is not a supported event."""


@dataclass(frozen=True)
class VerifiedPaymentWebhook:
    event_id: str
    event_type: str
    payment_id: UUID
    transaction_reference: str | None
    amount: Decimal
    currency: str
    payment_status: str
    payload_sha256: str


def verify_hmac_sha256_signature(
    *, raw_body: bytes, signature_header: str | None, secret: str
) -> None:
    """Verify raw request bytes with an HMAC-SHA256 signature.

    The generic header format is sha256=<hex digest>. A real provider adapter
    must map its documented signing format to this verification contract.
    """
    if not signature_header or not signature_header.startswith("sha256="):
        raise WebhookSignatureError("Missing or malformed webhook signature.")

    supplied_digest = signature_header.removeprefix("sha256=").strip().lower()
    if len(supplied_digest) != 64:
        raise WebhookSignatureError("Invalid webhook signature.")

    expected_digest = hmac.new(
        secret.encode("utf-8"), raw_body, hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(supplied_digest, expected_digest):
        raise WebhookSignatureError("Invalid webhook signature.")


def parse_verified_payment_webhook(raw_body: bytes) -> VerifiedPaymentWebhook:
    """Parse the application's normalized provider-event envelope."""
    try:
        payload = json.loads(raw_body)
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise WebhookPayloadError("Webhook body must contain valid JSON.") from exc

    if not isinstance(payload, dict):
        raise WebhookPayloadError("Webhook body must be a JSON object.")
    data = payload.get("data")
    if not isinstance(data, dict):
        raise WebhookPayloadError("Webhook data object is required.")

    event_id = payload.get("id")
    event_type = payload.get("type")
    if not isinstance(event_id, str) or not event_id.strip() or len(event_id) > 255:
        raise WebhookPayloadError("A valid webhook event ID is required.")
    if event_type not in {"payment.succeeded", "payment.failed"}:
        raise WebhookPayloadError("Unsupported payment webhook event type.")

    try:
        payment_id = UUID(str(data["payment_id"]))
        amount = Decimal(str(data["amount"]))
    except (KeyError, ValueError, TypeError, InvalidOperation) as exc:
        raise WebhookPayloadError("Payment ID or amount is invalid.") from exc

    if not amount.is_finite() or amount < 0:
        raise WebhookPayloadError("Payment amount must be a finite non-negative number.")

    currency = data.get("currency")
    if not isinstance(currency, str) or len(currency) != 3 or not currency.isalpha():
        raise WebhookPayloadError("A valid three-letter currency is required.")

    transaction_reference = data.get("transaction_reference")
    if transaction_reference is not None and (
        not isinstance(transaction_reference, str)
        or not transaction_reference.strip()
        or len(transaction_reference) > 255
    ):
        raise WebhookPayloadError("Transaction reference is invalid.")
    payment_status = "Paid" if event_type == "payment.succeeded" else "Failed"
    if payment_status == "Paid" and transaction_reference is None:
        raise WebhookPayloadError(
            "A successful payment event requires a transaction reference."
        )

    return VerifiedPaymentWebhook(
        event_id=event_id,
        event_type=event_type,
        payment_id=payment_id,
        transaction_reference=transaction_reference,
        amount=amount,
        currency=currency.upper(),
        payment_status=payment_status,
        payload_sha256=hashlib.sha256(raw_body).hexdigest(),
    )
