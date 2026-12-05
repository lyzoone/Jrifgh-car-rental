from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Location


router = APIRouter(prefix="/locations", tags=["Locations"])


class PublicLocationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    name: str
    location_type: str
    city: str
    country: str
    pickup_available: bool
    return_available: bool


@router.get("", response_model=list[PublicLocationRead])
@router.get("/", response_model=list[PublicLocationRead])
def list_public_locations(db: Session = Depends(get_db)):
    """List active locations and customer-facing pickup/return availability."""
    statement = (
        select(Location)
        .where(
            Location.is_active.is_(True),
            (Location.pickup_available.is_(True))
            | (Location.return_available.is_(True)),
        )
        .order_by(Location.city, Location.name)
    )
    return db.scalars(statement).all()
