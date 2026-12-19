import uuid
import hashlib
import secrets
from datetime import datetime, timezone, timedelta

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import require_role
from app.db.session import get_db
from app.core.config import get_settings
from app.services.email import send_guest_review_invitation_email
from app.models import Customer, GuestReviewAccess, HeroImage, HomepageContent, Location, Payment, PricingRule, Refund, Reservation, ReservationStatusHistory, User, Vehicle, VehiclePhoto
from app.schemas.customer import CustomerRead, CustomerUpdate
from app.schemas.admin import AdminCustomerRead
from app.schemas.location import LocationCreate, LocationRead, LocationUpdate
from app.schemas.payment import PaymentRead
from app.schemas.refund import RefundCreate, RefundRead
from app.schemas.pricing_rule import (
    PricingRuleCreate,
    PricingRuleRead,
    PricingRuleUpdate,
)
from app.schemas.reservation import ReservationRead, ReservationStatusHistoryRead, ReservationStatusUpdate
from app.schemas.vehicle import VehicleCreate, VehicleRead, VehicleUpdate
from app.schemas.vehicle_photo import VehiclePhotoCreate, VehiclePhotoRead, VehiclePhotoUpdate
from app.schemas.hero_image import HeroImageRead, HeroImageUpdate
from app.schemas.homepage_content import HomepageContentUpdate
from app.services.image_storage import (
    ALLOWED_IMAGE_TYPES,
    MAX_IMAGE_BYTES,
    ImageStorageError,
    delete_image,
    make_s3_reference,
    presigned_image_url,
    presigned_upload_url,
    read_uploaded_image,
    upload_image,
)


router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
)


def _photo_read(photo: VehiclePhoto) -> VehiclePhotoRead:
    result = VehiclePhotoRead.model_validate(photo)
    if photo.image_url.startswith("s3://"):
        try:
            result = result.model_copy(update={"image_url": presigned_image_url(photo.image_url)})
        except ImageStorageError:
            result = result.model_copy(update={"image_url": ""})
    return result


def _vehicle_read(vehicle: Vehicle) -> VehicleRead:
    result = VehicleRead.model_validate(vehicle)
    photos = []
    for photo in result.photos:
        image_url = photo.image_url
        if image_url.startswith("s3://"):
            try:
                image_url = presigned_image_url(image_url)
            except ImageStorageError:
                image_url = ""
        photos.append(photo.model_copy(update={"image_url": image_url}))
    return result.model_copy(update={"photos": photos})

def _validate_image_upload(content_type: str | None, content: bytes) -> str:
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=415, detail="Upload a JPEG, PNG, or WebP image.")
    if not content or len(content) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image must be between 1 byte and 8 MB.")
    signatures = {
        "image/jpeg": content.startswith(b"\xff\xd8\xff"),
        "image/png": content.startswith(b"\x89PNG\r\n\x1a\n"),
        "image/webp": len(content) >= 12 and content[:4] == b"RIFF" and content[8:12] == b"WEBP",
    }
    if not signatures.get(content_type, False):
        raise HTTPException(status_code=415, detail="The uploaded file does not match its image type.")
    return ALLOWED_IMAGE_TYPES[content_type]



@router.get(
    "/dashboard/summary",
    status_code=status.HTTP_200_OK,
)
def get_dashboard_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return live fleet, customer, reservation, payment, and revenue totals."""

    from collections import defaultdict
    from decimal import Decimal

    from app.schemas.admin import (
        AdminDashboardSummary,
        DashboardRecentReservation,
        RevenueByCurrency,
    )

    total_vehicles = db.scalar(select(func.count()).select_from(Vehicle)) or 0
    total_customers = db.scalar(select(func.count()).select_from(Customer)) or 0
    registered_accounts = db.scalar(
        select(func.count())
        .select_from(User)
        .where(User.customer_id.is_not(None))
    ) or 0
    guest_profiles = max(total_customers - registered_accounts, 0)
    total_reservations = db.scalar(select(func.count()).select_from(Reservation)) or 0
    total_payments = db.scalar(select(func.count()).select_from(Payment)) or 0

    reservation_status_counts = {
        reservation_status: count
        for reservation_status, count in db.execute(
            select(Reservation.reservation_status, func.count())
            .group_by(Reservation.reservation_status)
        ).all()
    }
    vehicle_status_counts = {
        availability_status: count
        for availability_status, count in db.execute(
            select(Vehicle.availability_status, func.count())
            .group_by(Vehicle.availability_status)
        ).all()
    }

    revenue_totals = defaultdict(Decimal)
    collected_payments = db.execute(
        select(Payment.currency, func.sum(Payment.amount))
        .where(
            Payment.payment_status.in_(
                ["Paid", "Partially Paid", "Partially Refunded", "Refunded"]
            )
        )
        .group_by(Payment.currency)
    ).all()
    for currency, amount in collected_payments:
        revenue_totals[currency] += amount or Decimal("0")

    successful_refunds = db.execute(
        select(Refund.currency, func.sum(Refund.amount))
        .where(Refund.refund_status == "Succeeded")
        .group_by(Refund.currency)
    ).all()
    for currency, amount in successful_refunds:
        revenue_totals[currency] -= amount or Decimal("0")

    revenue_by_currency = [
        RevenueByCurrency(currency=currency, amount=amount)
        for currency, amount in sorted(revenue_totals.items())
    ]

    recent_rows = db.execute(
        select(
            Reservation,
            Customer.first_name,
            Customer.last_name,
            Vehicle.name,
        )
        .join(Customer, Customer.id == Reservation.customer_id)
        .join(Vehicle, Vehicle.id == Reservation.vehicle_id)
        .order_by(Reservation.created_at.desc(), Reservation.id.desc())
        .limit(5)
    ).all()
    recent_reservations = [
        DashboardRecentReservation(
            id=reservation.id,
            reservation_number=reservation.reservation_number,
            customer_id=reservation.customer_id,
            customer_name=f"{first_name} {last_name}",
            vehicle_id=reservation.vehicle_id,
            vehicle_name=vehicle_name,
            reservation_status=reservation.reservation_status,
            total_price=reservation.total_price,
            currency=reservation.currency,
            created_at=reservation.created_at,
        )
        for reservation, first_name, last_name, vehicle_name in recent_rows
    ]

    return AdminDashboardSummary(
        total_vehicles=total_vehicles,
        total_customers=total_customers,
        registered_accounts=registered_accounts,
        guest_profiles=guest_profiles,
        total_reservations=total_reservations,
        total_payments=total_payments,
        pending_reservations=reservation_status_counts.get("Pending", 0),
        reservation_status_counts=reservation_status_counts,
        vehicle_status_counts=vehicle_status_counts,
        revenue_by_currency=revenue_by_currency,
        recent_reservations=recent_reservations,
    )


@router.get(
    "/customers",
    response_model=list[AdminCustomerRead],
    status_code=status.HTTP_200_OK,
)
def get_all_customers(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return customer profiles and identify which have a registered login account."""

    statement = (
        select(Customer, User.created_at)
        .outerjoin(User, User.customer_id == Customer.id)
        .order_by(Customer.created_at.desc())
    )
    rows = db.execute(statement).all()

    return [
        {
            **CustomerRead.model_validate(customer).model_dump(),
            "is_registered": account_created_at is not None,
            "account_created_at": account_created_at,
        }
        for customer, account_created_at in rows
    ]


@router.get(
    "/customers/{customer_id}",
    response_model=CustomerRead,
    status_code=status.HTTP_200_OK,
)
def get_customer_by_id(
    customer_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return one customer by their ID."""

    customer = db.get(Customer, customer_id)
    if customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found.",
        )
    return customer


@router.patch(
    "/customers/{customer_id}",
    response_model=CustomerRead,
    status_code=status.HTTP_200_OK,
)
def update_customer(
    customer_id: uuid.UUID,
    data: CustomerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Update an existing customer profile."""

    customer = db.get(Customer, customer_id)
    if customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found.",
        )

    updates = data.model_dump(exclude_unset=True)
    required_fields = {"first_name", "last_name", "email", "phone"}

    for field in required_fields:
        if field in updates and updates[field] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{field} cannot be null.",
            )

    if not updates:
        return customer

    if "email" in updates:
        email = str(updates["email"]).strip().lower()

        existing_customer = db.scalar(
            select(Customer.id).where(
                func.lower(Customer.email) == email,
                Customer.id != customer.id,
            )
        )

        user_statement = select(User.id).where(
            func.lower(User.email) == email
        )

        if customer.user is not None:
            user_statement = user_statement.where(
                User.id != customer.user.id
            )

        existing_user = db.scalar(user_statement)

        if existing_customer is not None or existing_user is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        updates["email"] = email

    for field, value in updates.items():
        setattr(customer, field, value)

    if "email" in updates and customer.user is not None:
        customer.user.email = updates["email"]

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Customer update could not be completed. The email may already be in use.",
        )

    db.refresh(customer)
    return customer


@router.get(
    "/payments",
    response_model=list[PaymentRead],
    status_code=status.HTTP_200_OK,
)
def get_all_payments(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return all payment records, newest first."""

    statement = select(Payment).order_by(Payment.created_at.desc())
    payments = db.scalars(statement).all()
    return payments


@router.get(
    "/payments/{payment_id}",
    response_model=PaymentRead,
    status_code=status.HTTP_200_OK,
)
def get_payment_by_id(
    payment_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return one payment record by its ID."""

    payment = db.get(Payment, payment_id)
    if payment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found.",
        )
    return payment


@router.get(
    "/reservations",
    response_model=list[ReservationRead],
    status_code=status.HTTP_200_OK,
)
def get_all_reservations(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return all reservations, newest first."""

    statement = select(Reservation).order_by(Reservation.created_at.desc())
    reservations = db.scalars(statement).all()
    return reservations


@router.get(
    "/reservations/{reservation_id}",
    response_model=ReservationRead,
    status_code=status.HTTP_200_OK,
)
def get_reservation_by_id(
    reservation_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return one reservation by its ID."""

    reservation = db.get(Reservation, reservation_id)
    if reservation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reservation not found.",
        )
    return reservation


@router.patch(
    "/reservations/{reservation_id}/status",
    response_model=ReservationRead,
    status_code=status.HTTP_200_OK,
)
def update_reservation_status(
    reservation_id: uuid.UUID,
    data: ReservationStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Change reservation status and invite completed guests to review."""

    reservation = db.scalar(
        select(Reservation)
        .where(Reservation.id == reservation_id)
        .with_for_update()
    )
    if reservation is None:
        raise HTTPException(status_code=404, detail="Reservation not found.")

    current_status = reservation.reservation_status
    target_status = data.reservation_status
    allowed_transitions = {
        "Pending": {"Confirmed", "Cancelled"},
        "Confirmed": {"Cancelled", "Completed"},
        "Cancelled": set(),
        "Completed": set(),
    }

    if target_status == current_status:
        raise HTTPException(status_code=409, detail="The reservation already has this status.")

    if target_status not in allowed_transitions[current_status]:
        raise HTTPException(
            status_code=409,
            detail=f"Cannot change a reservation from {current_status} to {target_status}.",
        )

    if target_status == "Confirmed":
        paid_total = db.scalar(
            select(func.coalesce(func.sum(Payment.amount), 0)).where(
                Payment.reservation_id == reservation.id,
                Payment.payment_status == "Paid",
            )
        ) or 0
        if paid_total < reservation.total_price:
            raise HTTPException(
                status_code=409,
                detail="A reservation can only be confirmed after its full payment has been verified.",
            )

    review_token = None
    review_email = None
    review_expiry_days = 90

    if target_status == "Completed" and reservation.customer.user is None:
        review_token = secrets.token_urlsafe(32)
        review_email = reservation.customer.email
        db.add(
            GuestReviewAccess(
                reservation_id=reservation.id,
                token_hash=hashlib.sha256(review_token.encode()).hexdigest(),
                expires_at=datetime.now(timezone.utc) + timedelta(days=review_expiry_days),
            )
        )

    reservation.reservation_status = target_status
    db.add(
        ReservationStatusHistory(
            reservation_id=reservation.id,
            old_status=current_status,
            new_status=target_status,
            changed_by_user_id=current_user.id,
            change_reason=data.change_reason,
        )
    )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="The status change conflicts with another confirmed reservation or a database constraint.",
        )

    db.refresh(reservation)

    if review_token and review_email:
        settings = get_settings()
        review_url = (
            f"{settings.public_app_url.rstrip('/')}/guest-review#token={review_token}"
        )
        send_guest_review_invitation_email(
            recipient=review_email,
            reservation_number=reservation.reservation_number,
            review_url=review_url,
            expires_in_days=review_expiry_days,
        )

    return reservation


@router.get(
    "/reservations/{reservation_id}/status-history",
    response_model=list[ReservationStatusHistoryRead],
    status_code=status.HTTP_200_OK,
)
def get_reservation_status_history(
    reservation_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return the complete status history for a reservation."""

    reservation = db.get(Reservation, reservation_id)
    if reservation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reservation not found.",
        )

    statement = (
        select(ReservationStatusHistory, User.email, User.role)
        .outerjoin(User, User.id == ReservationStatusHistory.changed_by_user_id)
        .where(ReservationStatusHistory.reservation_id == reservation_id)
        .order_by(ReservationStatusHistory.created_at, ReservationStatusHistory.id)
    )
    rows = db.execute(statement).all()
    return [
        {
            **ReservationStatusHistoryRead.model_validate(history).model_dump(),
            "changed_by_email": email,
            "changed_by_role": role,
        }
        for history, email, role in rows
    ]


@router.get(
    "/pricing-rules",
    response_model=list[PricingRuleRead],
    status_code=status.HTTP_200_OK,
)
def get_all_pricing_rules(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return all pricing rules, newest first."""

    statement = select(PricingRule).order_by(PricingRule.created_at.desc())
    return db.scalars(statement).all()


@router.get(
    "/pricing-rules/{pricing_rule_id}",
    response_model=PricingRuleRead,
    status_code=status.HTTP_200_OK,
)
def get_pricing_rule_by_id(
    pricing_rule_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return one pricing rule by its ID."""

    pricing_rule = db.get(PricingRule, pricing_rule_id)
    if pricing_rule is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pricing rule not found.",
        )
    return pricing_rule


@router.post(
    "/pricing-rules",
    response_model=PricingRuleRead,
    status_code=status.HTTP_201_CREATED,
)
def create_pricing_rule(
    data: PricingRuleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Create a pricing rule."""

    pricing_rule = PricingRule(**data.model_dump())
    db.add(pricing_rule)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Pricing rule could not be created.",
        )

    db.refresh(pricing_rule)
    return pricing_rule


@router.patch(
    "/pricing-rules/{pricing_rule_id}",
    response_model=PricingRuleRead,
    status_code=status.HTTP_200_OK,
)
def update_pricing_rule(
    pricing_rule_id: uuid.UUID,
    data: PricingRuleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Update a pricing rule, including activating or deactivating it."""

    pricing_rule = db.get(PricingRule, pricing_rule_id)
    if pricing_rule is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Pricing rule not found.",
        )

    updates = data.model_dump(exclude_unset=True)
    required_fields = {
        "name",
        "rule_type",
        "adjustment_type",
        "adjustment_value",
        "is_active",
    }

    for field in required_fields:
        if field in updates and updates[field] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{field} cannot be null.",
            )

    if not updates:
        return pricing_rule

    merged_values = {
        "name": pricing_rule.name,
        "rule_type": pricing_rule.rule_type,
        "description": pricing_rule.description,
        "adjustment_type": pricing_rule.adjustment_type,
        "adjustment_value": pricing_rule.adjustment_value,
        "start_date": pricing_rule.start_date,
        "end_date": pricing_rule.end_date,
        "minimum_rental_days": pricing_rule.minimum_rental_days,
        "maximum_rental_days": pricing_rule.maximum_rental_days,
        "is_active": pricing_rule.is_active,
    }
    merged_values.update(updates)

    try:
        PricingRuleCreate.model_validate(merged_values)
    except ValidationError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="The updated pricing rule has an invalid date or rental-day range.",
        )

    for field, value in updates.items():
        setattr(pricing_rule, field, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Pricing rule update could not be completed.",
        )

    db.refresh(pricing_rule)
    return pricing_rule


@router.get(
    "/locations",
    response_model=list[LocationRead],
    status_code=status.HTTP_200_OK,
)
def get_all_locations(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return all rental pickup and return locations."""

    statement = select(Location).order_by(Location.created_at.desc())
    return db.scalars(statement).all()


@router.get(
    "/locations/{location_id}",
    response_model=LocationRead,
    status_code=status.HTTP_200_OK,
)
def get_location_by_id(
    location_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return one rental location by its ID."""

    location = db.get(Location, location_id)
    if location is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Location not found.",
        )
    return location


@router.post(
    "/locations",
    response_model=LocationRead,
    status_code=status.HTTP_201_CREATED,
)
def create_location(
    data: LocationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Create an airport, office, or other rental location."""

    location = Location(**data.model_dump())
    db.add(location)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Location could not be created.",
        )

    db.refresh(location)
    return location


@router.patch(
    "/locations/{location_id}",
    response_model=LocationRead,
    status_code=status.HTTP_200_OK,
)
def update_location(
    location_id: uuid.UUID,
    data: LocationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Update location details or activate/deactivate a location."""

    location = db.get(Location, location_id)
    if location is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Location not found.",
        )

    updates = data.model_dump(exclude_unset=True)
    required_fields = {
        "name",
        "location_type",
        "address",
        "city",
        "country",
        "pickup_available",
        "return_available",
        "is_active",
    }

    for field in required_fields:
        if field in updates and updates[field] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{field} cannot be null.",
            )

    if not updates:
        return location

    merged_values = {
        "name": location.name,
        "location_type": location.location_type,
        "address": location.address,
        "city": location.city,
        "country": location.country,
        "latitude": location.latitude,
        "longitude": location.longitude,
        "pickup_available": location.pickup_available,
        "return_available": location.return_available,
        "meeting_instructions": location.meeting_instructions,
        "operating_hours": location.operating_hours,
        "is_active": location.is_active,
    }
    merged_values.update(updates)

    try:
        LocationCreate.model_validate(merged_values)
    except ValidationError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="The updated location contains invalid field values.",
        )

    for field, value in updates.items():
        setattr(location, field, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Location update could not be completed.",
        )

    db.refresh(location)
    return location

@router.get(
    "/vehicles",
    response_model=list[VehicleRead],
    status_code=status.HTTP_200_OK,
)
def get_all_vehicles(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return all vehicles in the rental fleet, ordered by name."""

    statement = select(Vehicle).order_by(Vehicle.name)
    return [_vehicle_read(vehicle) for vehicle in db.scalars(statement).all()]


@router.get(
    "/vehicles/{vehicle_id}",
    response_model=VehicleRead,
    status_code=status.HTTP_200_OK,
)
def get_vehicle_by_id(
    vehicle_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return one fleet vehicle by its ID."""

    vehicle = db.get(Vehicle, vehicle_id)
    if vehicle is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vehicle not found.",
        )
    return _vehicle_read(vehicle)


@router.post(
    "/vehicles/with-photo",
    response_model=VehicleRead,
    status_code=status.HTTP_201_CREATED,
)
def create_vehicle_with_photo(
    data_json: str = Form(...),
    file: UploadFile = File(...),
    alt_text: str | None = Form(default=None, max_length=255),
    display_order: int = Form(default=0, ge=0),
    is_primary: bool = Form(default=True),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Create a vehicle and its required first photo in one request.

    This endpoint deliberately uses a synchronous handler because SQLAlchemy
    and boto3 are synchronous. FastAPI runs it in its worker threadpool rather
    than blocking the ASGI event loop while the image is stored in S3.
    """
    try:
        data = VehicleCreate.model_validate_json(data_json)
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Vehicle details contain invalid field values.",
        ) from exc

    content = file.file.read(MAX_IMAGE_BYTES + 1)
    extension = _validate_image_upload(file.content_type, content)

    vehicle = Vehicle(**data.model_dump())
    uploaded_reference: str | None = None
    try:
        db.add(vehicle)
        db.flush()

        key = f"vehicles/{vehicle.id}/{uuid.uuid4().hex}{extension}"
        reference = make_s3_reference(key)
        upload_image(key, content, file.content_type)
        uploaded_reference = reference

        photo = VehiclePhoto(
            vehicle_id=vehicle.id,
            image_url=reference,
            alt_text=alt_text or f"{vehicle.name} vehicle photo",
            display_order=display_order,
            is_primary=True,
        )
        db.add(photo)
        db.flush()

        # Build the complete response while the transaction is still open.
        # This forces the vehicle/photo relationship to load before commit,
        # so a response-model construction error can still roll back the save.
        vehicle_response = VehicleRead.model_validate(vehicle)
        db.commit()
    except ImageStorageError as exc:
        db.rollback()
        if uploaded_reference:
            try:
                delete_image(uploaded_reference)
            except ImageStorageError:
                pass
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        db.rollback()
        if uploaded_reference:
            try:
                delete_image(uploaded_reference)
            except ImageStorageError:
                pass
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Vehicle and photo could not be saved together. No vehicle was retained.",
        ) from exc

    # Do not generate a presigned GET URL during the save transaction's
    # response. The admin inventory only needs the saved record; photo URLs
    # are signed when the inventory is loaded normally.
    return vehicle_response


@router.post(
    "/vehicles/with-photo-db",
    response_model=VehicleRead,
    status_code=status.HTTP_201_CREATED,
)
def create_vehicle_with_database_photo(
    data_json: str = Form(...),
    file: UploadFile = File(...),
    alt_text: str | None = Form(default=None, max_length=255),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Create a vehicle and persist its first photo in PostgreSQL, without S3."""
    try:
        data = VehicleCreate.model_validate_json(data_json)
    except ValidationError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Vehicle details contain invalid field values.",
        ) from exc

    content = file.file.read(MAX_IMAGE_BYTES + 1)
    content_type = file.content_type or ""
    _validate_image_upload(content_type, content)

    vehicle_id = uuid.uuid4()
    vehicle = Vehicle(id=vehicle_id, **data.model_dump())
    photo_id = uuid.uuid4()
    photo = VehiclePhoto(
        id=photo_id,
        vehicle_id=vehicle_id,
        image_url=f"/api/v1/vehicles/photos/{photo_id}/image",
        image_data=content,
        content_type=content_type,
        alt_text=alt_text or f"{vehicle.name} vehicle photo",
        display_order=0,
        is_primary=True,
    )
    db.add(vehicle)
    db.add(photo)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Vehicle and photo could not be saved.",
        ) from exc
    db.refresh(vehicle)
    return _vehicle_read(vehicle)

@router.post(
    "/vehicles",
    response_model=VehicleRead,
    status_code=status.HTTP_201_CREATED,
)
def create_vehicle(
    data: VehicleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Add a vehicle to the rental fleet."""

    vehicle = Vehicle(**data.model_dump())
    db.add(vehicle)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Vehicle could not be created.",
        )

    db.refresh(vehicle)
    return _vehicle_read(vehicle)


@router.patch(
    "/vehicles/{vehicle_id}",
    response_model=VehicleRead,
    status_code=status.HTTP_200_OK,
)
def update_vehicle(
    vehicle_id: uuid.UUID,
    data: VehicleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Update fleet details or the operational availability status."""

    vehicle = db.get(Vehicle, vehicle_id)
    if vehicle is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vehicle not found.",
        )

    updates = data.model_dump(exclude_unset=True)
    required_fields = {
        "name",
        "brand",
        "model",
        "category",
        "daily_rate",
        "transmission",
        "fuel_type",
        "doors",
        "seats",
        "luggage_capacity",
        "availability_status",
    }

    for field in required_fields:
        if field in updates and updates[field] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"{field} cannot be null.",
            )

    if not updates:
        return _vehicle_read(vehicle)

    merged_values = {
        "name": vehicle.name,
        "brand": vehicle.brand,
        "model": vehicle.model,
        "category": vehicle.category,
        "year": vehicle.year,
        "doors": vehicle.doors,
        "daily_rate": vehicle.daily_rate,
        "transmission": vehicle.transmission,
        "fuel_type": vehicle.fuel_type,
        "seats": vehicle.seats,
        "luggage_capacity": vehicle.luggage_capacity,
        "description": vehicle.description,
        "availability_status": vehicle.availability_status,
    }
    merged_values.update(updates)

    try:
        VehicleCreate.model_validate(merged_values)
    except ValidationError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="The updated vehicle contains invalid field values.",
        )

    for field, value in updates.items():
        setattr(vehicle, field, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Vehicle update could not be completed.",
        )

    db.refresh(vehicle)
    return _vehicle_read(vehicle)


@router.delete(
    "/vehicles/{vehicle_id}",
    status_code=status.HTTP_200_OK,
)
def delete_vehicle(
    vehicle_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Delete a vehicle only when it has no reservation history."""

    vehicle = db.get(Vehicle, vehicle_id)
    if vehicle is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vehicle not found.",
        )

    reservation_count = db.scalar(
        select(func.count())
        .select_from(Reservation)
        .where(Reservation.vehicle_id == vehicle_id)
    ) or 0
    if reservation_count:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This vehicle has reservation history and cannot be deleted. Change its availability to Maintenance instead.",
        )

    db.delete(vehicle)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This vehicle is linked to other records and cannot be deleted.",
        )

    return {"message": "Vehicle deleted successfully."}


@router.get(
    "/vehicles/{vehicle_id}/photos",
    response_model=list[VehiclePhotoRead],
    status_code=status.HTTP_200_OK,
)
def get_vehicle_photos(
    vehicle_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """List a vehicle's photos in display order."""

    if db.get(Vehicle, vehicle_id) is None:
        raise HTTPException(status_code=404, detail="Vehicle not found.")

    statement = (
        select(VehiclePhoto)
        .where(VehiclePhoto.vehicle_id == vehicle_id)
        .order_by(VehiclePhoto.display_order, VehiclePhoto.created_at)
    )
    return [_photo_read(photo) for photo in db.scalars(statement).all()]


@router.post(
    "/vehicles/{vehicle_id}/photos",
    response_model=VehiclePhotoRead,
    status_code=status.HTTP_201_CREATED,
)
def create_vehicle_photo(
    vehicle_id: uuid.UUID,
    data: VehiclePhotoCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Attach an image URL to a vehicle."""

    if data.vehicle_id != vehicle_id:
        raise HTTPException(status_code=422, detail="Photo vehicle_id must match the URL.")
    if db.get(Vehicle, vehicle_id) is None:
        raise HTTPException(status_code=404, detail="Vehicle not found.")

    if data.is_primary:
        existing_primary = db.scalars(
            select(VehiclePhoto).where(
                VehiclePhoto.vehicle_id == vehicle_id,
                VehiclePhoto.is_primary.is_(True),
            )
        ).all()
        for photo in existing_primary:
            photo.is_primary = False

    photo = VehiclePhoto(
        vehicle_id=vehicle_id,
        image_url=str(data.image_url),
        alt_text=data.alt_text,
        display_order=data.display_order,
        is_primary=data.is_primary,
    )
    db.add(photo)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Vehicle photo could not be created.")
    db.refresh(photo)
    return photo



@router.post(
    "/vehicles/{vehicle_id}/photos/store-in-s3",
    status_code=status.HTTP_200_OK,
)
async def store_vehicle_photo_in_s3_only(
    vehicle_id: uuid.UUID,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Store an image in private S3 without creating a VehiclePhoto database record."""
    if db.get(Vehicle, vehicle_id) is None:
        raise HTTPException(status_code=404, detail="Vehicle not found.")
    content = await file.read(MAX_IMAGE_BYTES + 1)
    extension = _validate_image_upload(file.content_type, content)
    key = f"vehicles/{vehicle_id}/{uuid.uuid4().hex}{extension}"
    try:
        upload_image(key, content, file.content_type)
    except ImageStorageError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {
        "message": "Image uploaded to S3 successfully. It has not been attached to the fleet.",
        "key": key,
        "image_reference": make_s3_reference(key),
        "content_type": file.content_type,
        "size_bytes": len(content),
    }


@router.post(
    "/vehicles/{vehicle_id}/photos/upload-url",
    status_code=status.HTTP_200_OK,
)
def create_vehicle_photo_upload_url(
    vehicle_id: uuid.UUID,
    content_type: str = Form(...),
    file_size: int = Form(..., ge=1, le=MAX_IMAGE_BYTES),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Issue a short-lived S3 upload URL; image bytes never pass through Amplify."""
    if db.get(Vehicle, vehicle_id) is None:
        raise HTTPException(status_code=404, detail="Vehicle not found.")
    if content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(status_code=415, detail="Upload a JPEG, PNG, or WebP image.")
    key = f"vehicles/{vehicle_id}/{uuid.uuid4().hex}{ALLOWED_IMAGE_TYPES[content_type]}"
    try:
        url = presigned_upload_url(key, content_type)
    except ImageStorageError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {"upload_url": url, "key": key, "content_type": content_type}


@router.post(
    "/vehicles/{vehicle_id}/photos/finalize-upload",
    response_model=VehiclePhotoRead,
    status_code=status.HTTP_201_CREATED,
)
def finalize_vehicle_photo_upload(
    vehicle_id: uuid.UUID,
    key: str = Form(...),
    content_type: str = Form(...),
    alt_text: str | None = Form(default=None, max_length=255),
    display_order: int = Form(default=0, ge=0),
    is_primary: bool = Form(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Verify an S3 upload and attach it to the vehicle."""
    if db.get(Vehicle, vehicle_id) is None:
        raise HTTPException(status_code=404, detail="Vehicle not found.")
    if content_type not in ALLOWED_IMAGE_TYPES or not key.startswith(f"vehicles/{vehicle_id}/"):
        raise HTTPException(status_code=400, detail="Invalid vehicle image upload.")
    try:
        content, stored_content_type = read_uploaded_image(key)
    except ImageStorageError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    extension = _validate_image_upload(stored_content_type, content)
    if extension != ALLOWED_IMAGE_TYPES[content_type]:
        raise HTTPException(status_code=415, detail="The uploaded file type does not match its requested type.")

    reference = make_s3_reference(key)
    if is_primary:
        for existing in db.scalars(
            select(VehiclePhoto).where(
                VehiclePhoto.vehicle_id == vehicle_id,
                VehiclePhoto.is_primary.is_(True),
            )
        ).all():
            existing.is_primary = False
    photo = VehiclePhoto(
        vehicle_id=vehicle_id,
        image_url=reference,
        alt_text=alt_text,
        display_order=display_order,
        is_primary=is_primary,
    )
    db.add(photo)
    try:
        db.commit()
    except Exception:
        db.rollback()
        try:
            delete_image(reference)
        except ImageStorageError:
            pass
        raise
    db.refresh(photo)
    return _photo_read(photo)


@router.post(
    "/vehicles/{vehicle_id}/photos/upload",
    response_model=VehiclePhotoRead,
    status_code=status.HTTP_201_CREATED,
)
async def upload_vehicle_photo(
    vehicle_id: uuid.UUID,
    file: UploadFile = File(...),
    alt_text: str | None = Form(default=None, max_length=255),
    display_order: int = Form(default=0, ge=0),
    is_primary: bool = Form(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Upload a vehicle photo to private S3 storage."""
    if db.get(Vehicle, vehicle_id) is None:
        raise HTTPException(status_code=404, detail="Vehicle not found.")
    content = await file.read(MAX_IMAGE_BYTES + 1)
    extension = _validate_image_upload(file.content_type, content)
    key = f"vehicles/{vehicle_id}/{uuid.uuid4().hex}{extension}"
    reference = make_s3_reference(key)
    try:
        upload_image(key, content, file.content_type)
    except ImageStorageError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    if is_primary:
        for existing in db.scalars(
            select(VehiclePhoto).where(
                VehiclePhoto.vehicle_id == vehicle_id,
                VehiclePhoto.is_primary.is_(True),
            )
        ).all():
            existing.is_primary = False

    photo = VehiclePhoto(
        vehicle_id=vehicle_id,
        image_url=reference,
        alt_text=alt_text,
        display_order=display_order,
        is_primary=is_primary,
    )
    db.add(photo)
    try:
        db.commit()
    except Exception:
        db.rollback()
        try:
            delete_image(reference)
        except ImageStorageError:
            pass
        raise
    db.refresh(photo)
    return _photo_read(photo)


@router.patch(
    "/vehicle-photos/{photo_id}",
    response_model=VehiclePhotoRead,
    status_code=status.HTTP_200_OK,
)
def update_vehicle_photo(
    photo_id: uuid.UUID,
    data: VehiclePhotoUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Update a photo URL, description, display order, or primary selection."""

    photo = db.get(VehiclePhoto, photo_id)
    if photo is None:
        raise HTTPException(status_code=404, detail="Vehicle photo not found.")

    updates = data.model_dump(exclude_unset=True)
    for field in ("image_url", "display_order", "is_primary"):
        if field in updates and updates[field] is None:
            raise HTTPException(status_code=422, detail=f"{field} cannot be null.")

    if not updates:
        return _photo_read(photo)

    if updates.get("is_primary") is True:
        other_photos = db.scalars(
            select(VehiclePhoto).where(
                VehiclePhoto.vehicle_id == photo.vehicle_id,
                VehiclePhoto.id != photo.id,
                VehiclePhoto.is_primary.is_(True),
            )
        ).all()
        for other in other_photos:
            other.is_primary = False
        # Release the partial unique index before promoting this photo.
        db.flush()

    for field, value in updates.items():
        if field == "image_url":
            value = str(value)
        setattr(photo, field, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Vehicle photo update could not be completed.")
    db.refresh(photo)
    return _photo_read(photo)


@router.delete(
    "/vehicle-photos/{photo_id}",
    status_code=status.HTTP_200_OK,
)
def delete_vehicle_photo(
    photo_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Remove a photo from a vehicle."""

    photo = db.get(VehiclePhoto, photo_id)
    if photo is None:
        raise HTTPException(status_code=404, detail="Vehicle photo not found.")

    image_reference = photo.image_url
    db.delete(photo)
    db.commit()
    if image_reference.startswith("s3://"):
        try:
            delete_image(image_reference)
        except ImageStorageError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {"message": "Vehicle photo deleted."}


@router.get(
    "/hero-images",
    response_model=list[HeroImageRead],
    status_code=status.HTTP_200_OK,
)
def get_hero_images(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    images = db.scalars(select(HeroImage).order_by(HeroImage.display_order, HeroImage.created_at)).all()
    return [
        HeroImageRead(
            id=item.id,
            image_url=(f"/api/v1/vehicles/hero-images/{item.id}/image" if item.image_data is not None else presigned_image_url(item.image_key)),
            alt_text=item.alt_text,
            display_order=item.display_order,
            is_active=item.is_active,
            created_at=item.created_at,
        )
        for item in images
    ]


@router.post(
    "/hero-images/upload",
    response_model=HeroImageRead,
    status_code=status.HTTP_201_CREATED,
)
async def upload_hero_image(
    file: UploadFile = File(...),
    alt_text: str | None = Form(default=None, max_length=255),
    display_order: int = Form(default=0, ge=0),
    is_active: bool = Form(default=True),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    content = await file.read(MAX_IMAGE_BYTES + 1)
    extension = _validate_image_upload(file.content_type, content)
    key = f"hero/{uuid.uuid4().hex}{extension}"
    reference = make_s3_reference(key)
    try:
        upload_image(key, content, file.content_type)
    except ImageStorageError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    item = HeroImage(image_key=reference, alt_text=alt_text, display_order=display_order, is_active=is_active)
    db.add(item)
    try:
        db.commit()
    except Exception:
        db.rollback()
        try:
            delete_image(reference)
        except ImageStorageError:
            pass
        raise
    db.refresh(item)
    return HeroImageRead(
        id=item.id,
        image_url=(f"/api/v1/vehicles/hero-images/{item.id}/image" if item.image_data is not None else presigned_image_url(item.image_key)),
        alt_text=item.alt_text,
        display_order=item.display_order,
        is_active=item.is_active,
        created_at=item.created_at,
    )


@router.post(
    "/hero-images/upload-db",
    response_model=HeroImageRead,
    status_code=status.HTTP_201_CREATED,
)
async def upload_hero_image_to_database(
    file: UploadFile = File(...),
    alt_text: str | None = Form(default=None, max_length=255),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Save a homepage hero image in PostgreSQL without using S3."""
    content = await file.read(MAX_IMAGE_BYTES + 1)
    _validate_image_upload(file.content_type, content)
    db.query(HeroImage).update({HeroImage.is_active: False})
    item = HeroImage(image_key=None, image_data=content, content_type=file.content_type, alt_text=alt_text, display_order=0, is_active=True)
    db.add(item)
    db.commit()
    db.refresh(item)
    return HeroImageRead(id=item.id, image_url=f"/api/v1/vehicles/hero-images/{item.id}/image", alt_text=item.alt_text, display_order=item.display_order, is_active=item.is_active, created_at=item.created_at)


@router.patch(
    "/hero-images/{image_id}",
    response_model=HeroImageRead,
    status_code=status.HTTP_200_OK,
)
def update_hero_image(
    image_id: uuid.UUID,
    data: HeroImageUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    item = db.get(HeroImage, image_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Hero image not found.")
    updates = data.model_dump(exclude_unset=True)
    if updates.get("is_active") is True:
        db.query(HeroImage).filter(HeroImage.id != item.id).update({HeroImage.is_active: False})
        updates["display_order"] = 0
    for field, value in updates.items():
        setattr(item, field, value)
    db.commit()
    db.refresh(item)
    return HeroImageRead(
        id=item.id,
        image_url=(f"/api/v1/vehicles/hero-images/{item.id}/image" if item.image_data is not None else presigned_image_url(item.image_key)),
        alt_text=item.alt_text,
        display_order=item.display_order,
        is_active=item.is_active,
        created_at=item.created_at,
    )


@router.delete(
    "/hero-images/{image_id}",
    status_code=status.HTTP_200_OK,
)
def delete_hero_image(
    image_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    item = db.get(HeroImage, image_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Hero image not found.")
    reference = item.image_key
    uses_database_storage = item.image_data is not None
    db.delete(item)
    db.commit()
    if reference and not uses_database_storage:
        try:
            delete_image(reference)
        except ImageStorageError as exc:
            raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {"message": "Hero image deleted."}


@router.post(
    "/refunds",
    response_model=RefundRead,
    status_code=status.HTTP_201_CREATED,
)
def create_sandbox_refund(
    data: RefundCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Issue a full refund for a paid sandbox payment; never contacts a provider."""
    settings = get_settings()
    if (
        settings.environment == "production"
        or getattr(settings, "payment_mode", "sandbox") != "sandbox"
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Sandbox refunds are not available.",
        )

    payment = db.scalar(
        select(Payment)
        .where(Payment.id == data.payment_id)
        .with_for_update()
    )
    if payment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payment not found.",
        )

    if payment.payment_provider != "Sandbox":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only sandbox payments can be refunded through this endpoint.",
        )
    if payment.payment_status != "Paid":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only paid payments can be refunded.",
        )

    existing_refund = db.scalar(
        select(Refund.id).where(Refund.payment_id == payment.id).limit(1)
    )
    if existing_refund is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A refund has already been recorded for this payment.",
        )

    refund = Refund(
        payment_id=payment.id,
        amount=payment.amount,
        currency=payment.currency,
        refund_reason=data.refund_reason,
        refund_reference=f"sandbox_refund_{uuid.uuid4().hex}",
        refund_status="Succeeded",
        processed_at=datetime.now(timezone.utc),
    )
    payment.payment_status = "Refunded"
    db.add(refund)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="The sandbox refund could not be recorded.",
        )

    db.refresh(refund)
    return refund


@router.get(
    "/refunds",
    response_model=list[RefundRead],
    status_code=status.HTTP_200_OK,
)
def get_all_refunds(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return all refund records, newest first."""

    statement = select(Refund).order_by(Refund.created_at.desc())
    return db.scalars(statement).all()


@router.get(
    "/refunds/{refund_id}",
    response_model=RefundRead,
    status_code=status.HTTP_200_OK,
)
def get_refund_by_id(
    refund_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return one refund record by its ID."""

    refund = db.get(Refund, refund_id)
    if refund is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Refund not found.",
        )
    return refund


@router.get("/homepage-content")
def get_homepage_content(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return the editable homepage hero text to administrators."""
    item = db.get(HomepageContent, 1)
    if item is None:
        raise HTTPException(status_code=404, detail="Homepage content is not configured.")
    return item


@router.put("/homepage-content")
def update_homepage_content(
    data: HomepageContentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Update only the three editable homepage hero text fields."""
    item = db.get(HomepageContent, 1)
    if item is None:
        item = HomepageContent(id=1, **data.model_dump())
        db.add(item)
    else:
        for field, value in data.model_dump().items():
            setattr(item, field, value)
    db.commit()
    db.refresh(item)
    return item
