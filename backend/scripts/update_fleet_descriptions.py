"""Add concise descriptions to the five seeded JRIFGH fleet vehicles.

Run from backend:
    PYTHONPATH=. .venv/bin/python scripts/update_fleet_descriptions.py
"""
from sqlalchemy import select

from app.db.session import SessionLocal
from app.models.vehicle import Vehicle


DESCRIPTIONS = {
    ("Peugeot", "208"): (
        "A practical and comfortable compact car for city driving and exploring "
        "Morocco. Seats up to five passengers."
    ),
    ("Renault", "Clio 5"): (
        "A compact, easy-to-drive car suited to city trips and everyday journeys "
        "around Morocco. Seats up to five passengers."
    ),
    ("Dacia", "Logan"): (
        "A practical four-door sedan with room for up to five passengers, suitable "
        "for everyday travel and longer journeys."
    ),
    ("Dacia", "Sandero"): (
        "A practical compact car for getting around town and travelling between "
        "destinations in Morocco. Seats up to five passengers."
    ),
    ("Hyundai", "Tucson"): (
        "A spacious SUV with automatic transmission, suitable for comfortable "
        "journeys around Morocco. Seats up to five passengers."
    ),
}


def main() -> None:
    updated = 0
    with SessionLocal() as db:
        try:
            for (brand, model), description in DESCRIPTIONS.items():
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
                vehicles[0].description = description
                updated += 1
            db.commit()
        except Exception:
            db.rollback()
            raise

    print(f"Fleet descriptions updated: {updated} vehicles.")
    print("The existing Dacia Duster description was not changed.")


if __name__ == "__main__":
    main()
