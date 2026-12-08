"""Add the five confirmed JRIFGH fleet vehicles and their local photos.

Safe to rerun: matches vehicles by brand, model, and year, and avoids duplicate photos.
Run from the backend directory after applying Alembic migrations:
    PYTHONPATH=. .venv/bin/python scripts/seed_confirmed_fleet.py
"""
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.vehicle import Vehicle
from app.models.vehicle_photo import VehiclePhoto


FLEET = [
    {
        "name": "Peugeot 208",
        "brand": "Peugeot",
        "model": "208",
        "category": "Economy",
        "year": 2024,
        "doors": 4,
        "daily_rate": 300,
        "transmission": "Manual",
        "fuel_type": "Diesel",
        "seats": 5,
        "luggage_capacity": 2,
        "availability_status": "Available",
        "photo": "/vehicles/IMG-20241208-WA0041.jpeg",
        "alt_text": "Peugeot 208",
    },
    {
        "name": "Renault Clio 5",
        "brand": "Renault",
        "model": "Clio 5",
        "category": "Economy",
        "year": 2024,
        "doors": 4,
        "daily_rate": 300,
        "transmission": "Manual",
        "fuel_type": "Diesel",
        "seats": 5,
        "luggage_capacity": 2,
        "availability_status": "Available",
        "photo": "/vehicles/IMG-20241208-WA0036.jpeg",
        "alt_text": "Renault Clio 5",
    },
    {
        "name": "Dacia Logan",
        "brand": "Dacia",
        "model": "Logan",
        "category": "Economy",
        "year": 2022,
        "doors": 4,
        "daily_rate": 250,
        "transmission": "Manual",
        "fuel_type": "Diesel",
        "seats": 5,
        "luggage_capacity": 2,
        "availability_status": "Available",
        "photo": "/vehicles/IMG-20230206-WA0032.jpeg",
        "alt_text": "Dacia Logan",
    },
    {
        "name": "Dacia Sandero",
        "brand": "Dacia",
        "model": "Sandero",
        "category": "Economy",
        "year": 2022,
        "doors": 4,
        "daily_rate": 250,
        "transmission": "Manual",
        "fuel_type": "Diesel",
        "seats": 5,
        "luggage_capacity": 2,
        "availability_status": "Available",
        "photo": "/vehicles/IMG-20230206-WA0050.jpeg",
        "alt_text": "Dacia Sandero",
    },
    {
        "name": "Hyundai Tucson",
        "brand": "Hyundai",
        "model": "Tucson",
        "category": "SUV",
        "year": 2025,
        "doors": 4,
        "daily_rate": 350,
        "transmission": "Automatic",
        "fuel_type": "Diesel",
        "seats": 5,
        "luggage_capacity": 3,
        "availability_status": "Available",
        "photo": "/vehicles/IMG-20260201-WA0032.jpeg",
        "alt_text": "Hyundai Tucson",
    },
]


def main() -> None:
    added = 0
    photos_added = 0
    with SessionLocal() as db:
        try:
            for item in FLEET:
                values = {key: value for key, value in item.items() if key not in {"photo", "alt_text"}}
                vehicle = db.scalar(
                    select(Vehicle).where(
                        Vehicle.brand == item["brand"],
                        Vehicle.model == item["model"],
                        Vehicle.year == item["year"],
                    )
                )
                if vehicle is None:
                    vehicle = Vehicle(**values)
                    db.add(vehicle)
                    db.flush()
                    added += 1

                photo_path = item["photo"]
                existing_photo = db.scalar(
                    select(VehiclePhoto).where(
                        VehiclePhoto.vehicle_id == vehicle.id,
                        VehiclePhoto.image_url == photo_path,
                    )
                )
                if existing_photo is None:
                    has_primary = db.scalar(
                        select(VehiclePhoto.id).where(
                            VehiclePhoto.vehicle_id == vehicle.id,
                            VehiclePhoto.is_primary.is_(True),
                        )
                    ) is not None
                    db.add(
                        VehiclePhoto(
                            vehicle_id=vehicle.id,
                            image_url=photo_path,
                            alt_text=item["alt_text"],
                            display_order=0,
                            is_primary=not has_primary,
                        )
                    )
                    photos_added += 1
            db.commit()
        except Exception:
            db.rollback()
            raise

    print(f"Fleet seed complete: {added} vehicles added, {photos_added} photos added.")
    print("Existing vehicles, including the Dacia Duster, were not changed.")


if __name__ == "__main__":
    main()
