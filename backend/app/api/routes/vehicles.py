from datetime import datetime
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Reservation, Vehicle
from app.schemas.vehicle import VehicleRead


router = APIRouter(
    prefix="/vehicles",
    tags=["Vehicles"],
)


@router.get("/", response_model=list[VehicleRead])
def list_vehicles(db: Session = Depends(get_db)):
    statement = select(Vehicle).order_by(Vehicle.name)
    vehicles = db.scalars(statement).all()

    return vehicles


@router.get("/search", response_model=list[VehicleRead])
def search_available_vehicles(
    category: str | None = Query(default=None, min_length=1, max_length=50),
    brand: str | None = Query(default=None, min_length=1, max_length=50),
    transmission: str | None = Query(default=None, min_length=1, max_length=20),
    fuel_type: str | None = Query(default=None, min_length=1, max_length=20),
    seats: int | None = Query(default=None, gt=0),
    min_daily_rate: Decimal | None = Query(default=None, ge=0),
    max_daily_rate: Decimal | None = Query(default=None, ge=0),
    pickup_datetime: datetime | None = None,
    return_datetime: datetime | None = None,
    db: Session = Depends(get_db),
):
    """Search rentable vehicles and optionally check a requested rental period."""

    if (pickup_datetime is None) != (return_datetime is None):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Both pickup_datetime and return_datetime are required for a date-based search.",
        )

    if pickup_datetime is not None and return_datetime is not None:
        if pickup_datetime.utcoffset() is None or return_datetime.utcoffset() is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Pickup and return datetimes must include a timezone.",
            )
        if return_datetime <= pickup_datetime:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Return datetime must be after pickup datetime.",
            )

    if (
        min_daily_rate is not None
        and max_daily_rate is not None
        and max_daily_rate < min_daily_rate
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="max_daily_rate must be greater than or equal to min_daily_rate.",
        )

    statement = select(Vehicle).where(
        Vehicle.availability_status == "Available"
    )

    if category:
        statement = statement.where(Vehicle.category.ilike(f"%{category.strip()}%"))
    if brand:
        statement = statement.where(Vehicle.brand.ilike(f"%{brand.strip()}%"))
    if transmission:
        statement = statement.where(
            Vehicle.transmission.ilike(f"%{transmission.strip()}%")
        )
    if fuel_type:
        statement = statement.where(Vehicle.fuel_type.ilike(f"%{fuel_type.strip()}%"))
    if seats is not None:
        statement = statement.where(Vehicle.seats >= seats)
    if min_daily_rate is not None:
        statement = statement.where(Vehicle.daily_rate >= min_daily_rate)
    if max_daily_rate is not None:
        statement = statement.where(Vehicle.daily_rate <= max_daily_rate)

    if pickup_datetime is not None and return_datetime is not None:
        confirmed_overlap = (
            select(Reservation.id)
            .where(
                Reservation.vehicle_id == Vehicle.id,
                Reservation.reservation_status == "Confirmed",
                Reservation.pickup_datetime < return_datetime,
                Reservation.return_datetime > pickup_datetime,
            )
            .exists()
        )
        statement = statement.where(~confirmed_overlap)

    statement = statement.order_by(Vehicle.daily_rate, Vehicle.name)
    return db.scalars(statement).all()


@router.get("/{vehicle_id}", response_model=VehicleRead)
def get_vehicle(vehicle_id: UUID, db: Session = Depends(get_db)):
    statement = select(Vehicle).where(Vehicle.id == vehicle_id)
    vehicle = db.scalar(statement)

    if vehicle is None:
        raise HTTPException(
            status_code=404,
            detail="Vehicle not found",
        )

    return vehicle
