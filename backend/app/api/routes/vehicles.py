from datetime import datetime
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import HeroImage, HomepageContent, Reservation, Vehicle, VehiclePhoto
from app.schemas.vehicle import VehicleRead
from app.schemas.hero_image import HeroImageRead
from app.services.image_storage import ImageStorageError, presigned_image_url


router = APIRouter(
    prefix="/vehicles",
    tags=["Vehicles"],
)


def _vehicle_read(vehicle: Vehicle) -> VehicleRead:
    result = VehicleRead.model_validate(vehicle)
    photos = []
    for photo in result.photos:
        image_url = photo.image_url
        if image_url.startswith("s3://"):
            try:
                image_url = presigned_image_url(image_url)
            except ImageStorageError:
                # Keep the vehicle visible even if one private image cannot be signed.
                # An empty URL lets the frontend use its local vehicle fallback image.
                image_url = ""
        photos.append(photo.model_copy(update={"image_url": image_url}))
    return result.model_copy(update={"photos": photos})


@router.get("/hero-images", response_model=list[HeroImageRead])
def list_active_hero_images(db: Session = Depends(get_db)):
    """Return active homepage hero images with temporary private S3 URLs."""
    images = db.scalars(
        select(HeroImage)
        .where(HeroImage.is_active.is_(True))
        .order_by(HeroImage.display_order, HeroImage.created_at)
    ).all()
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


@router.get("/hero-images/{image_id}/image")
def get_hero_image(image_id: UUID, db: Session = Depends(get_db)):
    """Serve a homepage hero image stored directly in PostgreSQL."""
    item = db.get(HeroImage, image_id)
    if item is None or item.image_data is None or item.content_type is None:
        raise HTTPException(status_code=404, detail="Hero image not found.")
    return Response(content=item.image_data, media_type=item.content_type, headers={"Cache-Control": "public, max-age=300"})


@router.get("/", response_model=list[VehicleRead])
def list_vehicles(db: Session = Depends(get_db)):
    statement = select(Vehicle).order_by(Vehicle.name)
    vehicles = db.scalars(statement).all()

    return [_vehicle_read(vehicle) for vehicle in vehicles]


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
    return [_vehicle_read(vehicle) for vehicle in db.scalars(statement).all()]


@router.get("/photos/{photo_id}/image")
def get_vehicle_photo_image(photo_id: UUID, db: Session = Depends(get_db)):
    """Serve a saved fleet photo stored in PostgreSQL."""
    photo = db.get(VehiclePhoto, photo_id)
    if photo is None or photo.image_data is None or photo.content_type is None:
        raise HTTPException(status_code=404, detail="Vehicle photo not found.")
    return Response(
        content=photo.image_data,
        media_type=photo.content_type,
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )




@router.get("/homepage-content")
def get_public_homepage_content(db: Session = Depends(get_db)):
    """Return the public homepage hero text."""
    item = db.get(HomepageContent, 1)
    if item is None:
        return {
            "tagline": "RENT. EXPLORE. EXPERIENCE.",
            "headline": "YOUR JOURNEY. YOUR MOROCCO.",
            "description": "Discover Morocco with the freedom of your own car. Choose the right vehicle, pick your location and enjoy the road.",
        }
    return {
        "tagline": item.tagline,
        "headline": item.headline,
        "description": item.description,
    }


@router.get("/{vehicle_id}", response_model=VehicleRead)
def get_vehicle(vehicle_id: UUID, db: Session = Depends(get_db)):
    statement = select(Vehicle).where(Vehicle.id == vehicle_id)
    vehicle = db.scalar(statement)

    if vehicle is None:
        raise HTTPException(
            status_code=404,
            detail="Vehicle not found",
        )

    return _vehicle_read(vehicle)
