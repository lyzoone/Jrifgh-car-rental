from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.deps import require_role
from app.db.session import get_db
from app.models import Customer, User
from app.schemas.customer import CustomerRead, CustomerUpdate


router = APIRouter(
    prefix="/customers",
    tags=["Customers"],
)


@router.get(
    "/me",
    response_model=CustomerRead,
    status_code=status.HTTP_200_OK,
)
def get_my_customer_profile(
    current_user: User = Depends(require_role("Customer")),
):
    """Return the profile belonging to the authenticated customer."""

    if current_user.customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer profile not found.",
        )

    return current_user.customer


@router.patch(
    "/me",
    response_model=CustomerRead,
    status_code=status.HTTP_200_OK,
)
def update_my_customer_profile(
    data: CustomerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Customer")),
):
    """Update only the profile linked to the authenticated customer account."""

    customer = current_user.customer
    if customer is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer profile not found.",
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

        existing_user = db.scalar(
            select(User.id).where(
                func.lower(User.email) == email,
                User.id != current_user.id,
            )
        )

        if existing_customer is not None or existing_user is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists.",
            )

        updates["email"] = email

    for field, value in updates.items():
        setattr(customer, field, value)

    if "email" in updates:
        current_user.email = updates["email"]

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
