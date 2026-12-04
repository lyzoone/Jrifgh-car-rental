from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import require_role
from app.models import User
from app.schemas.customer import CustomerRead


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
