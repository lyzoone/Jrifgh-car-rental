"""Replace the primary photos for the six JRIFGH fleet vehicles with local images.

Run from backend:
    PYTHONPATH=. .venv/bin/python scripts/update_fleet_photos.py

This updates only each vehicle's primary photo record; it does not alter vehicles,
reservations, or secondary photos.
"""
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.vehicle import Vehicle
from app.models.vehicle_photo import VehiclePhoto


PHOTO_ASSIGNMENTS = [
    ("Peugeot", "208", "/vehicles/IMG_1059.jpeg", "Peugeot 208"),
    ("Renault", "Clio 5", "/vehicles/IMG_0027.jpeg", "Renault Clio 5"),
    ("Dacia", "Logan", "/vehicles/IMG_1058.jpeg", "Dacia Logan"),
    ("Dacia", "Sandero", "/vehicles/IMG_0021.jpeg", "Dacia Sandero"),
    ("Hyundai", "Tucson", "/vehicles/IMG_0028.jpeg", "Hyundai Tucson"),
    # IMG_1058 is visibly a Logan, not a Duster. Use the existing Duster photo.
    ("Dacia", "Duster", "/vehicles/IMG_0023.jpeg", "Dacia Duster"),
]


def main() -> None:
    updated = 0
    with SessionLocal() as db:
        try:
            for brand, model, image_url, alt_text in PHOTO_ASSIGNMENTS:
                vehicles = db.scalars(
                    select(Vehicle).where(
                        Vehicle.brand == brand,
                        Vehicle.model == model,
                    )
                ).all()
                if len(vehicles) != 1:
                    raise RuntimeError(
                        f"Expected exactly one {brand} {model}; found {len(vehicles)}. "
                        "No changes were committed."
                    )

                vehicle = vehicles[0]
                primary = db.scalar(
                    select(VehiclePhoto).where(
                        VehiclePhoto.vehicle_id == vehicle.id,
                        VehiclePhoto.is_primary.is_(True),
                    )
                )
                if primary is None:
                    primary = VehiclePhoto(
                        vehicle_id=vehicle.id,
                        image_url=image_url,
                        alt_text=alt_text,
                        display_order=0,
                        is_primary=True,
                    )
                    db.add(primary)
                else:
                    primary.image_url = image_url
                    primary.alt_text = alt_text
                    primary.display_order = 0
                updated += 1

            db.commit()
        except Exception:
            db.rollback()
            raise

    print(f"Fleet photo update complete: {updated} primary photos updated.")


if __name__ == "__main__":
    main()
