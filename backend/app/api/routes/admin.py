from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import require_role
from app.db.session import get_db
from app.models import Customer, User
from app.schemas.customer import CustomerRead

import uuid

from fastapi import HTTPException


router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
)


@router.get("/test")
def admin_test(
    current_user: User = Depends(require_role("Admin")),
):
    """Test that only Admin users can access this endpoint."""

    return {
        "message": "Admin access granted.",
        "role": current_user.role,
    }


@router.get(
    "/customers",
    response_model=list[CustomerRead],
    status_code=status.HTTP_200_OK,
)
def get_all_customers(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("Admin")),
):
    """Return all registered customer profiles."""

    statement = select(Customer).order_by(Customer.created_at.desc())

    customers = db.scalars(statement).all()

    return customers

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