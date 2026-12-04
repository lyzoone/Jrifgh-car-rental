from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import Vehicle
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
