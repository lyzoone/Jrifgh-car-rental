from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import require_role
from app.core.config import get_settings
from app.db.session import get_db
from app.models import Payment, Reservation, ReservationStatusHistory, User
from app.services.payment_providers import (
    PaymentProvider,
    PaymentProviderNotConfigured,
    SandboxPaymentProvider,
    get_payment_provider,
)
from app.schemas.payment import (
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
