from uuid import UUID
import hashlib
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import require_role
from app.db.session import get_db
from app.models import Customer, GuestReviewAccess, Reservation, Review, User, Vehicle
from app.schemas.review import GuestReviewSubmission, ReviewCreate, ReviewRead, PublicReviewRead, ReviewStatusUpdate


router = APIRouter(prefix="/reviews", tags=["Reviews"])


@router.post(
    "/reservations/{reservation_id}",
    response_model=ReviewRead,
    status_code=status.HTTP_201_CREATED,
)
def create_review(
    reservation_id: UUID,
    data: ReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Customer")),
):
    customer = current_user.customer
    if customer is None:
        raise HTTPException(status_code=404, detail="Customer profile not found.")

    reservation = db.scalar(
        select(Reservation).where(
            Reservation.id == reservation_id,
            Reservation.customer_id == customer.id,
            Reservation.reservation_status == "Completed",
        )
    )
    if reservation is None:
        raise HTTPException(
            status_code=404,
            detail="Completed reservation not found.",
        )

    existing = db.scalar(
        select(Review.id).where(Review.reservation_id == reservation.id)
    )
    if existing is not None:
        raise HTTPException(
            status_code=409,
            detail="A review has already been submitted for this reservation.",
        )

    review = Review(
        reservation_id=reservation.id,
        customer_id=customer.id,
        rating=data.rating,
        comment=data.comment,
        review_status="Pending",
    )
    db.add(review)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="A review has already been submitted for this reservation.",
        )

    db.refresh(review)
    return review


@router.post("/guest", response_model=ReviewRead, status_code=status.HTTP_201_CREATED)
def create_guest_review(
    data: GuestReviewSubmission,
    db: Session = Depends(get_db),
):
    """Accept one review through a secure guest invitation token."""

    token_hash = hashlib.sha256(data.token.encode()).hexdigest()
    access = db.scalar(
        select(GuestReviewAccess)
        .where(GuestReviewAccess.token_hash == token_hash)
        .with_for_update()
    )
    now = datetime.now(timezone.utc)

    if (
        access is None
        or access.used_at is not None
        or access.expires_at <= now
    ):
        raise HTTPException(status_code=400, detail="This review link is invalid, expired, or already used.")

    reservation = db.get(Reservation, access.reservation_id)
    if (
        reservation is None
        or reservation.reservation_status != "Completed"
        or reservation.customer.user is not None
    ):
        raise HTTPException(status_code=400, detail="This guest review link is not valid for this reservation.")

    review = Review(
        reservation_id=reservation.id,
        customer_id=reservation.customer_id,
        rating=data.rating,
        comment=data.comment,
        review_status="Pending",
    )
    access.used_at = now
    db.add(review)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="A review has already been submitted for this reservation.")

    db.refresh(review)
    return review


@router.get("/mine", response_model=list[ReviewRead])
def get_my_reviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Customer")),
):
    customer = current_user.customer
    if customer is None:
        raise HTTPException(status_code=404, detail="Customer profile not found.")

    return db.scalars(
        select(Review)
        .where(Review.customer_id == customer.id)
        .order_by(Review.created_at.desc())
    ).all()


@router.get("/public", response_model=list[PublicReviewRead])
def get_public_reviews(db: Session = Depends(get_db)):
    rows = db.execute(
        select(Review, Customer, Vehicle)
        .join(Customer, Review.customer_id == Customer.id)
        .join(Reservation, Review.reservation_id == Reservation.id)
        .join(Vehicle, Reservation.vehicle_id == Vehicle.id)
        .where(Review.review_status == "Approved")
        .order_by(Review.created_at.desc())
    ).all()

    return [
        {
            "id": review.id,
            "rating": review.rating,
            "comment": review.comment,
            "customer_name": customer.first_name,
            "vehicle_name": vehicle.name,
            "created_at": review.created_at,
        }
        for review, customer, vehicle in rows
    ]


admin_reviews_router = APIRouter(
    prefix="/admin/reviews",
    tags=["Admin Reviews"],
)


@admin_reviews_router.get("")
def get_all_reviews(
    review_status: str | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    statement = (
        select(Review, Customer, Reservation, Vehicle)
        .join(Customer, Review.customer_id == Customer.id)
        .join(Reservation, Review.reservation_id == Reservation.id)
        .join(Vehicle, Reservation.vehicle_id == Vehicle.id)
        .order_by(Review.created_at.desc())
    )

    if review_status is not None:
        if review_status not in {"Pending", "Approved", "Rejected"}:
            raise HTTPException(status_code=400, detail="Invalid review status.")
        statement = statement.where(Review.review_status == review_status)

    rows = db.execute(statement).all()
    return [
        {
            "id": review.id,
            "reservation_id": review.reservation_id,
            "reservation_number": reservation.reservation_number,
            "customer_name": f"{customer.first_name} {customer.last_name}",
            "vehicle_name": vehicle.name,
            "rating": review.rating,
            "comment": review.comment,
            "review_status": review.review_status,
            "created_at": review.created_at,
        }
        for review, customer, reservation, vehicle in rows
    ]


@admin_reviews_router.patch("/{review_id}", response_model=ReviewRead)
def moderate_review(
    review_id: UUID,
    data: ReviewStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    review = db.get(Review, review_id)
    if review is None:
        raise HTTPException(status_code=404, detail="Review not found.")

    review.review_status = data.review_status
    db.commit()
    db.refresh(review)
    return review
