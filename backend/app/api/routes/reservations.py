import hashlib
import math
import secrets
from datetime import datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_UP
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import require_role
from app.db.session import get_db
from app.models import (
    Customer,
    GuestReservationAccess,
    Location,
    PricingRule,
    Reservation,
    ReservationPricingRule,
    ReservationStatusHistory,
    User,
    Vehicle,
)
from app.schemas.reservation import (
    GuestReservationAccessRequest,
    GuestReservationAccessResponse,
    GuestReservationCreate,
    GuestReservationResponse,
    ReservationCreate,
    ReservationQuote,
    ReservationRead,
    ReservationStatusHistoryRead,
)
from app.core.config import get_settings
from app.services.email import send_guest_reservation_access_email


router = APIRouter(prefix="/reservations", tags=["Reservations"])


def _get_customer_user(current_user: User) -> User:
    if current_user.customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer profile not found.",
        )
    return current_user


def _get_pricing_adjustments(
    db: Session,
    *,
    rental_days: int,
    pickup_datetime,
    return_datetime,
    base_amount: Decimal,
):
    """Calculate matching active rules without writing to the database."""
    money = Decimal("0.01")
    occupied_start = pickup_datetime.date()
    occupied_end = (return_datetime - timedelta(microseconds=1)).date()
    rules = db.scalars(
        select(PricingRule)
        .where(PricingRule.is_active.is_(True))
        .order_by(PricingRule.created_at, PricingRule.id)
    ).all()

    discount_total = Decimal("0.00")
    additional_total = Decimal("0.00")
    applied_rules = []
    for rule in rules:
        if rule.start_date is not None and occupied_end < rule.start_date:
            continue
        if rule.end_date is not None and occupied_start > rule.end_date:
            continue
        if rule.minimum_rental_days is not None and rental_days < rule.minimum_rental_days:
            continue
        if rule.maximum_rental_days is not None and rental_days > rule.maximum_rental_days:
            continue

        calculated = (
            base_amount * rule.adjustment_value / Decimal("100")
            if rule.adjustment_type == "Percentage"
            else rule.adjustment_value
        ).quantize(money, rounding=ROUND_HALF_UP)
        if calculated <= 0:
            continue

        if rule.rule_type == "Duration Discount":
            remaining = max(Decimal("0.00"), base_amount - discount_total)
            applied = min(calculated, remaining)
            if applied <= 0:
                continue
            discount_total += applied
        else:
            applied = calculated
            additional_total += applied
        applied_rules.append((rule, applied))

    return discount_total.quantize(money), additional_total.quantize(money), applied_rules


def _calculate_pricing(db: Session, reservation: Reservation) -> None:
    """Apply matching pricing rules and snapshot each adjustment on a reservation."""
    discount, additional, applied_rules = _get_pricing_adjustments(
        db,
        rental_days=reservation.rental_days,
        pickup_datetime=reservation.pickup_datetime,
        return_datetime=reservation.return_datetime,
        base_amount=reservation.base_amount,
    )
    reservation.discount_amount = discount
    reservation.additional_charges = additional
    reservation.total_price = (
        reservation.base_amount - discount + additional
    ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    for rule, applied in applied_rules:
        db.add(
            ReservationPricingRule(
                reservation_id=reservation.id,
                pricing_rule_id=rule.id,
                applied_value=applied,
                adjustment_type=rule.adjustment_type,
                rule_name_snapshot=rule.name,
            )
        )


@router.post(
    "/guest",
    response_model=GuestReservationResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_guest_reservation(
    data: GuestReservationCreate,
    db: Session = Depends(get_db),
):
    """Create a pending reservation for a guest without creating a login account."""
    vehicle = db.scalar(
        select(Vehicle).where(Vehicle.id == data.vehicle_id).with_for_update()
    )
    if vehicle is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found.")
    if vehicle.availability_status != "Available":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This vehicle is not currently available.")

    pickup_location = db.get(Location, data.pickup_location_id)
    return_location = db.get(Location, data.return_location_id)
    if pickup_location is None or not pickup_location.is_active or not pickup_location.pickup_available:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Pickup location is unavailable.")
    if return_location is None or not return_location.is_active or not return_location.return_available:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Return location is unavailable.")

    overlap = db.scalar(
        select(Reservation.id).where(
            Reservation.vehicle_id == vehicle.id,
            Reservation.reservation_status.in_(("Pending", "Confirmed")),
            Reservation.pickup_datetime < data.return_datetime,
            Reservation.return_datetime > data.pickup_datetime,
        ).limit(1)
    )
    if overlap is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This vehicle is already reserved for the selected period.")

    duration = (
        data.return_datetime.astimezone(timezone.utc)
        - data.pickup_datetime.astimezone(timezone.utc)
    ).total_seconds()
    rental_days = max(1, math.ceil(duration / 86400))
    daily_rate = Decimal(vehicle.daily_rate).quantize(Decimal("0.01"))
    base_amount = (daily_rate * rental_days).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

    name_parts = data.full_name.strip().split(maxsplit=1)
    if len(name_parts) < 2:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Please enter your first and last name.")
    customer = Customer(
        first_name=name_parts[0],
        last_name=name_parts[1],
        email=str(data.email).strip().lower(),
        phone=data.phone.strip(),
    )
    reservation = Reservation(
        reservation_number=f"JR-{secrets.token_hex(6).upper()}",
        customer=customer,
        vehicle_id=vehicle.id,
        pickup_location_id=pickup_location.id,
        return_location_id=return_location.id,
        pickup_datetime=data.pickup_datetime,
        return_datetime=data.return_datetime,
        rental_days=rental_days,
        daily_rate=daily_rate,
        currency="MAD",
        base_amount=base_amount,
        discount_amount=Decimal("0.00"),
        additional_charges=Decimal("0.00"),
        tax_amount=Decimal("0.00"),
        total_price=base_amount,
        reservation_status="Pending",
        special_requests=data.special_requests,
    )
    db.add(reservation)
    try:
        db.flush()
        _calculate_pricing(db, reservation)
        access_token = secrets.token_urlsafe(32)
        access_expires_at = max(
            datetime.now(timezone.utc) + timedelta(days=30),
            data.return_datetime.astimezone(timezone.utc) + timedelta(days=30),
        )
        access_record = GuestReservationAccess(
            reservation_id=reservation.id,
            token_hash=hashlib.sha256(access_token.encode("utf-8")).hexdigest(),
            expires_at=access_expires_at,
        )
        db.add(access_record)
        db.add(ReservationStatusHistory(
            reservation_id=reservation.id,
            old_status=None,
            new_status="Pending",
            changed_by_user_id=None,
            change_reason="Guest reservation submitted; awaiting payment and confirmation.",
        ))
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="The reservation could not be created because the booking details changed. Please request a new quote.")
    db.refresh(reservation)

    settings = get_settings()
    access_url = (
        f"{settings.public_app_url.rstrip('/')}/guest-reservation#token={access_token}"
        if settings.public_app_url
        else ""
    )
    email_sent = bool(access_url) and send_guest_reservation_access_email(
        recipient=str(data.email).strip().lower(),
        reservation_number=reservation.reservation_number,
        access_url=access_url,
        expires_in_days=max(30, math.ceil((access_expires_at - datetime.now(timezone.utc)).total_seconds() / 86400)),
    )
    if not email_sent:
        access_record.revoked_at = datetime.now(timezone.utc)
        db.commit()

    return {
        "message": (
            "Your reservation request was received. A private access link was sent to your email."
            if email_sent
            else "Your reservation request was saved, but the confirmation email could not be sent. Please contact JRIFGH."
        ),
        "reservation_number": reservation.reservation_number,
        "reservation_status": reservation.reservation_status,
        "total_price": reservation.total_price,
        "currency": reservation.currency,
        "email_sent": email_sent,
        "email_expires_at": access_expires_at if email_sent else None,
    }


@router.post(
    "/guest/access",
    response_model=GuestReservationAccessResponse,
    status_code=status.HTTP_200_OK,
)
def view_guest_reservation(
    data: GuestReservationAccessRequest,
    db: Session = Depends(get_db),
):
    """Return limited guest reservation details only for a valid private email token."""
    token_hash = hashlib.sha256(data.token.encode("utf-8")).hexdigest()
    access_record = db.scalar(
        select(GuestReservationAccess).where(
            GuestReservationAccess.token_hash == token_hash,
            GuestReservationAccess.expires_at > datetime.now(timezone.utc),
            GuestReservationAccess.revoked_at.is_(None),
        )
    )
    if access_record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This private reservation link is invalid or has expired.",
        )

    reservation = db.get(Reservation, access_record.reservation_id)
    if reservation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="This private reservation link is invalid or has expired.",
        )

    return {
        "reservation_number": reservation.reservation_number,
        "reservation_status": reservation.reservation_status,
        "customer_name": f"{reservation.customer.first_name} {reservation.customer.last_name}",
        "vehicle_name": reservation.vehicle.name,
        "vehicle_brand": reservation.vehicle.brand,
        "vehicle_model": reservation.vehicle.model,
        "pickup_location": f"{reservation.pickup_location.name}, {reservation.pickup_location.city}, {reservation.pickup_location.country}",
        "return_location": f"{reservation.return_location.name}, {reservation.return_location.city}, {reservation.return_location.country}",
        "pickup_datetime": reservation.pickup_datetime,
        "return_datetime": reservation.return_datetime,
        "rental_days": reservation.rental_days,
        "total_price": reservation.total_price,
        "currency": reservation.currency,
    }


@router.post(
    "/quote",
    response_model=ReservationQuote,
    status_code=status.HTTP_200_OK,
)
def get_reservation_quote(
    data: ReservationCreate,
    db: Session = Depends(get_db),
):
    """Validate a public booking request and return the current server-side price."""
    vehicle = db.get(Vehicle, data.vehicle_id)
    if vehicle is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found.")
    if vehicle.availability_status != "Available":
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This vehicle is not currently available for rental.")

    pickup_location = db.get(Location, data.pickup_location_id)
    return_location = db.get(Location, data.return_location_id)
    if pickup_location is None or not pickup_location.is_active or not pickup_location.pickup_available:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Pickup location is unavailable.")
    if return_location is None or not return_location.is_active or not return_location.return_available:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Return location is unavailable.")

    overlap = db.scalar(
        select(Reservation.id).where(
            Reservation.vehicle_id == vehicle.id,
            Reservation.reservation_status.in_(("Pending", "Confirmed")),
            Reservation.pickup_datetime < data.return_datetime,
            Reservation.return_datetime > data.pickup_datetime,
        ).limit(1)
    )
    if overlap is not None:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This vehicle is already reserved for part of the selected period.")

    seconds = (
        data.return_datetime.astimezone(timezone.utc)
        - data.pickup_datetime.astimezone(timezone.utc)
    ).total_seconds()
    rental_days = max(1, math.ceil(seconds / 86400))
    daily_rate = Decimal(vehicle.daily_rate).quantize(Decimal("0.01"))
    base_amount = (daily_rate * rental_days).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    discount, additional, _ = _get_pricing_adjustments(
        db,
        rental_days=rental_days,
        pickup_datetime=data.pickup_datetime,
        return_datetime=data.return_datetime,
        base_amount=base_amount,
    )
    tax = Decimal("0.00")
    total = (base_amount - discount + additional + tax).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )
    return {
        "rental_days": rental_days,
        "daily_rate": daily_rate,
        "currency": "MAD",
        "base_amount": base_amount,
        "discount_amount": discount,
        "additional_charges": additional,
        "tax_amount": tax,
        "total_price": total,
    }


@router.post(
    "",
    response_model=ReservationRead,
    status_code=status.HTTP_201_CREATED,
)
def create_reservation(
    data: ReservationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Customer")),
):
    """Create a pending reservation for the authenticated customer."""

    _get_customer_user(current_user)

    vehicle = db.scalar(
        select(Vehicle).where(Vehicle.id == data.vehicle_id).with_for_update()
    )
    if vehicle is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vehicle not found.",
        )
    if vehicle.availability_status != "Available":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This vehicle is not currently available for rental.",
        )

    pickup_location = db.get(Location, data.pickup_location_id)
    return_location = db.get(Location, data.return_location_id)

    if pickup_location is None or not pickup_location.is_active:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Pickup location is unavailable.",
        )
    if not pickup_location.pickup_available:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Pickup is not available at the selected location.",
        )
    if return_location is None or not return_location.is_active:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Return location is unavailable.",
        )
    if not return_location.return_available:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Return is not available at the selected location.",
        )

    overlap = db.scalar(
        select(Reservation.id).where(
            Reservation.vehicle_id == vehicle.id,
            Reservation.reservation_status.in_(("Pending", "Confirmed")),
            Reservation.pickup_datetime < data.return_datetime,
            Reservation.return_datetime > data.pickup_datetime,
        ).limit(1)
    )
    if overlap is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This vehicle is already reserved for part of the selected period.",
        )

    duration_seconds = (
        data.return_datetime.astimezone(timezone.utc)
        - data.pickup_datetime.astimezone(timezone.utc)
    ).total_seconds()
    rental_days = max(1, math.ceil(duration_seconds / 86400))
    daily_rate = Decimal(vehicle.daily_rate).quantize(Decimal("0.01"))
    base_amount = (daily_rate * rental_days).quantize(
        Decimal("0.01"), rounding=ROUND_HALF_UP
    )

    reservation = Reservation(
        reservation_number=f"JR-{secrets.token_hex(6).upper()}",
        customer_id=current_user.customer.id,
        vehicle_id=vehicle.id,
        pickup_location_id=pickup_location.id,
        return_location_id=return_location.id,
        pickup_datetime=data.pickup_datetime,
        return_datetime=data.return_datetime,
        rental_days=rental_days,
        daily_rate=daily_rate,
        currency="MAD",
        base_amount=base_amount,
        discount_amount=Decimal("0.00"),
        additional_charges=Decimal("0.00"),
        tax_amount=Decimal("0.00"),
        total_price=base_amount,
        reservation_status="Pending",
        special_requests=data.special_requests,
    )
    db.add(reservation)

    try:
        db.flush()
        _calculate_pricing(db, reservation)
        db.add(
            ReservationStatusHistory(
                reservation_id=reservation.id,
                old_status=None,
                new_status="Pending",
                changed_by_user_id=current_user.id,
                change_reason="Reservation created by customer.",
            )
        )
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The reservation could not be created because the vehicle or booking period changed. Please search again.",
        )

    db.refresh(reservation)
    return reservation


@router.get(
    "/me",
    response_model=list[ReservationRead],
    status_code=status.HTTP_200_OK,
)
def list_my_reservations(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Customer")),
):
    """List only reservations owned by the authenticated customer."""

    _get_customer_user(current_user)
    statement = (
        select(Reservation)
        .where(Reservation.customer_id == current_user.customer.id)
        .order_by(Reservation.created_at.desc(), Reservation.id.desc())
    )
    return db.scalars(statement).all()


@router.get(
    "/{reservation_id}",
    response_model=ReservationRead,
    status_code=status.HTTP_200_OK,
)
def get_my_reservation(
    reservation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Customer")),
):
    """Return a reservation only when it belongs to the authenticated customer."""

    _get_customer_user(current_user)
    reservation = db.scalar(
        select(Reservation).where(
            Reservation.id == reservation_id,
            Reservation.customer_id == current_user.customer.id,
        )
    )
    if reservation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reservation not found.",
        )
    return reservation


@router.get(
    "/{reservation_id}/status-history",
    response_model=list[ReservationStatusHistoryRead],
    status_code=status.HTTP_200_OK,
)
def get_my_reservation_status_history(
    reservation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Customer")),
):
    """Return status history only for a reservation owned by this customer."""

    _get_customer_user(current_user)
    reservation = db.scalar(
        select(Reservation).where(
            Reservation.id == reservation_id,
            Reservation.customer_id == current_user.customer.id,
        )
    )
    if reservation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reservation not found.",
        )

    statement = (
        select(ReservationStatusHistory)
        .where(ReservationStatusHistory.reservation_id == reservation_id)
        .order_by(ReservationStatusHistory.created_at, ReservationStatusHistory.id)
    )
    return db.scalars(statement).all()


@router.post(
    "/{reservation_id}/cancel",
    response_model=ReservationRead,
    status_code=status.HTTP_200_OK,
)
def cancel_my_reservation(
    reservation_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Customer")),
):
    """Cancel a customer's pending reservation before payment confirmation."""

    _get_customer_user(current_user)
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
            detail="Reservation not found.",
        )
    if reservation.reservation_status != "Pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only pending reservations can be cancelled online.",
        )

    reservation.reservation_status = "Cancelled"
    db.add(
        ReservationStatusHistory(
            reservation_id=reservation.id,
            old_status="Pending",
            new_status="Cancelled",
            changed_by_user_id=current_user.id,
            change_reason="Cancelled by customer.",
        )
    )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The reservation could not be cancelled. Please try again.",
        )

    db.refresh(reservation)
    return reservation
