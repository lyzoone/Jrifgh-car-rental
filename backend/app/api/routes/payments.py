from datetime import datetime, timezone
import hashlib
import re
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import require_role
from app.core.config import get_settings
from app.db.session import get_db
from app.models import (
    GuestReservationAccess,
    Payment,
    PaymentWebhookEvent,
    Reservation,
    ReservationStatusHistory,
    User,
    Vehicle,
)
from app.services.payment_webhooks import (
    WebhookPayloadError,
    WebhookSignatureError,
    parse_verified_payment_webhook,
    verify_hmac_sha256_signature,
)
from app.services.payment_providers import (
    PaymentProvider,
    PaymentProviderNotConfigured,
    SandboxPaymentProvider,
    get_payment_provider,
)
from app.schemas.payment import (
    GuestPaymentCheckoutCreate,
    GuestSandboxPaymentComplete,
    PaymentCheckoutCreate,
    PaymentCheckoutRead,
    PaymentRead,
    SandboxPaymentComplete,
)


router = APIRouter(prefix="/payments", tags=["Payments"])


def _get_checkout_provider() -> PaymentProvider:
    """Resolve checkout mode and fail closed when no live adapter exists."""
    settings = get_settings()
    try:
        provider = get_payment_provider(settings)
    except PaymentProviderNotConfigured as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    if settings.environment == "production" and provider.mode == "sandbox":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sandbox checkout is not available in production.",
        )
    return provider


def _require_sandbox_provider() -> SandboxPaymentProvider:
    """Only allow simulated completion while sandbox mode is explicitly selected."""
    settings = get_settings()
    if (
        settings.environment == "production"
        or getattr(settings, "payment_mode", "sandbox") != "sandbox"
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sandbox payment endpoints are not available.",
        )
    provider = get_payment_provider(settings)
    if not isinstance(provider, SandboxPaymentProvider):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sandbox payment endpoints are not available.",
        )
    return provider


def _ensure_vehicle_available_for_confirmation(
    db: Session, reservation: Reservation
) -> None:
    """Serialize confirmation per vehicle and recheck confirmed booking conflicts."""
    vehicle = db.scalar(
        select(Vehicle)
        .where(Vehicle.id == reservation.vehicle_id)
        .with_for_update()
    )
    if vehicle is None or vehicle.availability_status != "Available":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The vehicle is no longer available for this reservation.",
        )

    overlapping_reservation = db.scalar(
        select(Reservation.id)
        .where(
            Reservation.vehicle_id == reservation.vehicle_id,
            Reservation.id != reservation.id,
            Reservation.reservation_status.in_(("Pending", "Confirmed")),
            Reservation.pickup_datetime < reservation.return_datetime,
            Reservation.return_datetime > reservation.pickup_datetime,
        )
        .limit(1)
    )
    if overlapping_reservation is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The vehicle has already been confirmed for an overlapping reservation. This payment cannot confirm this booking.",
        )


def _checkout_response(
    payment: Payment, provider: PaymentProvider
) -> PaymentCheckoutRead:
    session = provider.create_checkout_session(
        payment_id=payment.id,
        reservation_id=payment.reservation_id,
        amount=payment.amount,
        currency=payment.currency,
    )
    return PaymentCheckoutRead(
        payment_id=payment.id,
        reservation_id=payment.reservation_id,
        amount=payment.amount,
        currency=payment.currency,
        payment_provider=session.payment_provider,
        payment_status="Pending",
        mode=session.mode,
        checkout_url=session.checkout_url,
        sandbox_completion_path=session.sandbox_completion_path,
    )


def _get_guest_reservation(
    db: Session, token: str, *, lock: bool = False
) -> Reservation:
    """Resolve a guest reservation only from its private, expiring bearer token."""
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    statement = select(GuestReservationAccess).where(
        GuestReservationAccess.token_hash == token_hash,
        GuestReservationAccess.expires_at > datetime.now(timezone.utc),
        GuestReservationAccess.revoked_at.is_(None),
    )
    if lock:
        statement = statement.with_for_update()
    access = db.scalar(statement)
    if access is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This private reservation link is invalid or has expired.",
        )

    reservation_statement = select(Reservation).where(
        Reservation.id == access.reservation_id
    )
    if lock:
        reservation_statement = reservation_statement.with_for_update()
    reservation = db.scalar(reservation_statement)
    if reservation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This private reservation link is invalid or has expired.",
        )
    return reservation


@router.post(
    "/checkout",
    response_model=PaymentCheckoutRead,
    status_code=status.HTTP_201_CREATED,
)
def create_checkout(
    data: PaymentCheckoutCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Customer")),
):
    """Create a provider checkout using the server-calculated reservation total."""
    provider = _get_checkout_provider()

    if current_user.customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer profile not found.",
        )

    reservation = db.scalar(
        select(Reservation)
        .where(
            Reservation.id == data.reservation_id,
            Reservation.customer_id == current_user.customer.id,
        )
        .with_for_update()
    )
    if reservation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reservation not found.",
        )

    if reservation.reservation_status != "Pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending reservations can enter checkout.",
        )

    existing_payments = db.scalars(
        select(Payment)
        .where(Payment.reservation_id == reservation.id)
        .order_by(Payment.created_at.desc(), Payment.id.desc())
        .with_for_update()
    ).all()

    if any(
        payment.payment_status in {
            "Paid",
            "Partially Paid",
            "Partially Refunded",
            "Refunded",
        }
        for payment in existing_payments
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This reservation already has a successful payment.",
        )

    pending_for_provider = next(
        (
            payment
            for payment in existing_payments
            if payment.payment_status == "Pending"
            and payment.payment_provider == provider.payment_provider
        ),
        None,
    )
    if pending_for_provider is not None:
        return _checkout_response(pending_for_provider, provider)

    if any(
        payment.payment_status == "Pending"
        and payment.payment_provider != provider.payment_provider
        for payment in existing_payments
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A checkout is already pending with another payment provider.",
        )

    payment = Payment(
        reservation_id=reservation.id,
        amount=reservation.total_price,
        currency=reservation.currency,
        payment_method="Card",
        payment_provider=provider.payment_provider,
        payment_status="Pending",
    )
    db.add(payment)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The sandbox checkout could not be created. Please try again.",
        )

    db.refresh(payment)
    return _checkout_response(payment, provider)


@router.post(
    "/guest/checkout",
    response_model=PaymentCheckoutRead,
    status_code=status.HTTP_201_CREATED,
)
def create_guest_checkout(
    data: GuestPaymentCheckoutCreate,
    db: Session = Depends(get_db),
):
    """Create checkout for a guest reservation using its private access token."""
    provider = _get_checkout_provider()
    reservation = _get_guest_reservation(db, data.token, lock=True)

    if reservation.reservation_status != "Pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending reservations can enter checkout.",
        )

    payments = db.scalars(
        select(Payment)
        .where(Payment.reservation_id == reservation.id)
        .order_by(Payment.created_at.desc(), Payment.id.desc())
        .with_for_update()
    ).all()

    if any(
        payment.payment_status in {
            "Paid", "Partially Paid", "Partially Refunded", "Refunded"
        }
        for payment in payments
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This reservation already has a successful payment.",
        )

    pending = next(
        (
            payment for payment in payments
            if payment.payment_status == "Pending"
            and payment.payment_provider == provider.payment_provider
        ),
        None,
    )
    if pending is not None:
        return _checkout_response(pending, provider)

    if any(
        payment.payment_status == "Pending"
        and payment.payment_provider != provider.payment_provider
        for payment in payments
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A checkout is already pending with another payment provider.",
        )

    payment = Payment(
        reservation_id=reservation.id,
        amount=reservation.total_price,
        currency=reservation.currency,
        payment_method="Card",
        payment_provider=provider.payment_provider,
        payment_status="Pending",
    )
    db.add(payment)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The guest checkout could not be created. Please try again.",
        )
    db.refresh(payment)
    return _checkout_response(payment, provider)


@router.post(
    "/{payment_id}/sandbox/complete",
    response_model=PaymentRead,
    status_code=status.HTTP_200_OK,
)
def complete_sandbox_payment(
    payment_id: UUID,
    data: SandboxPaymentComplete,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Customer")),
):
    """Simulate a provider result; this endpoint never processes real money."""
    provider = _require_sandbox_provider()

    if current_user.customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer profile not found.",
        )

    reservation_id = db.scalar(
        select(Payment.reservation_id).where(Payment.id == payment_id)
    )
    if reservation_id is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found.",
        )

    # Lock the reservation first, then the payment, consistently with checkout.
    reservation = db.scalar(
        select(Reservation)
        .where(
            Reservation.id == reservation_id,
            Reservation.customer_id == current_user.customer.id,
        )
        .with_for_update()
    )
    if reservation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found.",
        )

    payment = db.scalar(
        select(Payment)
        .where(
            Payment.id == payment_id,
            Payment.reservation_id == reservation.id,
        )
        .with_for_update()
    )
    if payment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found.",
        )
    print(f"DEBUG sandbox outcome received: {data.outcome}", flush=True)
    provider_result = provider.simulate_payment_result(data.outcome)
    if payment.payment_status == provider_result.payment_status:
        return payment

    if payment.payment_status != "Pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This payment has already reached a different final status.",
        )

    if provider_result.payment_status == "Failed":
        payment.payment_status = provider_result.payment_status
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The sandbox payment result could not be saved.",
            )
        db.refresh(payment)
        return payment

    if reservation.reservation_status != "Pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The reservation is no longer pending and cannot be confirmed by this payment.",
        )

    _ensure_vehicle_available_for_confirmation(db, reservation)

    old_status = reservation.reservation_status
    payment.payment_status = provider_result.payment_status
    payment.transaction_reference = provider_result.transaction_reference
    payment.paid_at = datetime.now(timezone.utc)
    reservation.reservation_status = "Confirmed"
    db.add(
        ReservationStatusHistory(
            reservation_id=reservation.id,
            old_status=old_status,
            new_status="Confirmed",
            changed_by_user_id=current_user.id,
            change_reason="Sandbox payment simulated successfully.",
        )
    )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The reservation could not be confirmed. The vehicle may have been booked by someone else.",
        )

    db.refresh(payment)
    return payment


@router.post(
    "/guest/{payment_id}/sandbox/complete",
    response_model=PaymentRead,
    status_code=status.HTTP_200_OK,
)
def complete_guest_sandbox_payment(
    payment_id: UUID,
    data: GuestSandboxPaymentComplete,
    db: Session = Depends(get_db),
):
    """Complete a guest sandbox payment only with its matching private token."""
    provider = _require_sandbox_provider()
    reservation = _get_guest_reservation(db, data.token, lock=True)

    payment = db.scalar(
        select(Payment)
        .where(
            Payment.id == payment_id,
            Payment.reservation_id == reservation.id,
        )
        .with_for_update()
    )
    if payment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found.",
        )

    provider_result = provider.simulate_payment_result(data.outcome)
    if payment.payment_status == provider_result.payment_status:
        return payment
    if payment.payment_status != "Pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This payment has already reached a different final status.",
        )

    if provider_result.payment_status == "Failed":
        payment.payment_status = "Failed"
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The guest sandbox payment result could not be saved.",
            )
        db.refresh(payment)
        return payment

    if reservation.reservation_status != "Pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The reservation is no longer pending and cannot be confirmed by this payment.",
        )

    _ensure_vehicle_available_for_confirmation(db, reservation)
    payment.payment_status = "Paid"
    payment.transaction_reference = provider_result.transaction_reference
    payment.paid_at = datetime.now(timezone.utc)
    reservation.reservation_status = "Confirmed"
    db.add(
        ReservationStatusHistory(
            reservation_id=reservation.id,
            old_status="Pending",
            new_status="Confirmed",
            changed_by_user_id=None,
            change_reason="Guest sandbox payment simulated successfully.",
        )
    )
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The reservation could not be confirmed. The vehicle may have been booked by someone else.",
        )
    db.refresh(payment)
    return payment


@router.post(
    "/webhooks/{provider}",
    status_code=status.HTTP_200_OK,
)
async def receive_payment_webhook(
    provider: str,
    request: Request,
    db: Session = Depends(get_db),
):
    """Accept a signed, normalized provider event and process it once."""
    settings = get_settings()
    if settings.payment_mode != "live":
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Live payment webhooks are not enabled.",
        )
    if not re.fullmatch(r"[a-z0-9-]{2,30}", provider):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment provider not found.",
        )

    provider_name = provider.lower()
    # Explicit allowlist: adding a provider requires its own secret and
    # verification adapter rather than accepting arbitrary URL slugs.
    secret_settings = {
        "charipay": getattr(settings, "charipay_webhook_secret", None),
        "naps": getattr(settings, "naps_webhook_secret", None),
    }
    if provider_name not in secret_settings:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment provider not found.",
        )
    webhook_secret = secret_settings[provider_name]
    if webhook_secret is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Webhook verification is not configured for this provider.",
        )

    content_length = request.headers.get("content-length")
    if content_length and content_length.isdigit() and int(content_length) > 65536:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Webhook payload is too large.",
        )
    raw_body = await request.body()
    if len(raw_body) > 65536:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Webhook payload is too large.",
        )

    try:
        verify_hmac_sha256_signature(
            raw_body=raw_body,
            signature_header=request.headers.get("x-webhook-signature"),
            secret=webhook_secret.get_secret_value(),
        )
        event = parse_verified_payment_webhook(raw_body)
    except WebhookSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
        ) from exc
    except WebhookPayloadError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    existing_event = db.scalar(
        select(PaymentWebhookEvent)
        .where(
            PaymentWebhookEvent.payment_provider == provider_name,
            PaymentWebhookEvent.event_id == event.event_id,
        )
        .with_for_update()
    )
    if existing_event is not None:
        if existing_event.payload_sha256 != event.payload_sha256:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Webhook event ID was already used with a different payload.",
            )
        if existing_event.processing_status == "Processed":
            return {"received": True, "duplicate": True}
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=existing_event.failure_reason or "Webhook event was already rejected.",
        )

    webhook_record = PaymentWebhookEvent(
        payment_provider=provider_name,
        event_id=event.event_id,
        payload_sha256=event.payload_sha256,
        processing_status="Received",
    )
    db.add(webhook_record)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raced_event = db.scalar(
            select(PaymentWebhookEvent).where(
                PaymentWebhookEvent.payment_provider == provider_name,
                PaymentWebhookEvent.event_id == event.event_id,
            )
        )
        if (
            raced_event is not None
            and raced_event.payload_sha256 == event.payload_sha256
            and raced_event.processing_status == "Processed"
        ):
            return {"received": True, "duplicate": True}
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Webhook event has already been received.",
        )

    def reject_event(reason: str, http_status: int = 400):
        webhook_record.processing_status = "Rejected"
        webhook_record.failure_reason = reason[:255]
        db.commit()
        raise HTTPException(status_code=http_status, detail=reason)

    # Follow the same lock order as checkout and sandbox completion:
    # reservation first, then payment. Read the reservation ID without a lock,
    # lock the reservation, then lock and revalidate the payment relationship.
    reservation_id = db.scalar(
        select(Payment.reservation_id).where(Payment.id == event.payment_id)
    )
    if reservation_id is None:
        reject_event("Payment referenced by webhook was not found.", 404)

    reservation = db.scalar(
        select(Reservation)
        .where(Reservation.id == reservation_id)
        .with_for_update()
    )
    if reservation is None:
        reject_event("Reservation referenced by payment was not found.", 404)

    payment = db.scalar(
        select(Payment)
        .where(
            Payment.id == event.payment_id,
            Payment.reservation_id == reservation.id,
        )
        .with_for_update()
    )
    if payment is None:
        reject_event("Payment relationship changed while processing the webhook.", 409)
    if payment.payment_provider.lower() != provider_name:
        reject_event("Webhook provider does not match the payment.")
    if payment.amount != event.amount or payment.currency.upper() != event.currency:
        reject_event("Webhook amount or currency does not match the payment.")

    if payment.payment_status == event.payment_status:
        if (
            event.payment_status == "Paid"
            and payment.transaction_reference != event.transaction_reference
        ):
            reject_event("Payment is already paid with a different transaction reference.", 409)
        webhook_record.processing_status = "Processed"
        webhook_record.processed_at = datetime.now(timezone.utc)
        db.commit()
        return {"received": True, "duplicate": False}

    if payment.payment_status != "Pending":
        reject_event("Payment has already reached a different final status.", 409)

    if event.payment_status == "Paid":
        if reservation.reservation_status != "Pending":
            reject_event("Reservation is not pending and cannot be confirmed.", 409)
        try:
            _ensure_vehicle_available_for_confirmation(db, reservation)
        except HTTPException as exc:
            reject_event(str(exc.detail), exc.status_code)
        old_status = reservation.reservation_status
        payment.payment_status = "Paid"
        payment.transaction_reference = event.transaction_reference
        payment.paid_at = datetime.now(timezone.utc)
        reservation.reservation_status = "Confirmed"
        db.add(
            ReservationStatusHistory(
                reservation_id=reservation.id,
                old_status=old_status,
                new_status="Confirmed",
                changed_by_user_id=None,
                change_reason=f"Payment confirmed by {provider_name} webhook.",
            )
        )
    else:
        payment.payment_status = "Failed"

    webhook_record.processing_status = "Processed"
    webhook_record.processed_at = datetime.now(timezone.utc)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Webhook event could not be applied to the payment.",
        )
    return {"received": True, "duplicate": False}
