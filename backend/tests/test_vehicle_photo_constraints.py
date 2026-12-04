import unittest
from decimal import Decimal

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.session import engine
from app.models.vehicle import Vehicle
from app.models.vehicle_photo import VehiclePhoto


class TestVehiclePhotoConstraint(unittest.TestCase):

    def setUp(self):
        self.connection = engine.connect()
        self.transaction = self.connection.begin()
        self.session = Session(bind=self.connection)

        self.vehicle = Vehicle(
            name="Test Vehicle",
            brand="Test Brand",
            model="Test Model",
            category="Economy",
            daily_rate=Decimal("300.00"),
            transmission="Manual",
            fuel_type="Petrol",
            seats=5,
            luggage_capacity=2,
        )

        self.session.add(self.vehicle)
        self.session.flush()

    def tearDown(self):
        self.session.close()
        if self.transaction.is_active:
            self.transaction.rollback()
        self.connection.close()

    def test_only_one_primary_photo_allowed(self):
        first_photo = VehiclePhoto(
            vehicle_id=self.vehicle.id,
            image_url="https://example.test/photo1.jpg",
            is_primary=True,
        )
        self.session.add(first_photo)
        self.session.flush()

        second_photo = VehiclePhoto(
            vehicle_id=self.vehicle.id,
            image_url="https://example.test/photo2.jpg",
            is_primary=True,
        )

        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.add(second_photo)
                self.session.flush()

    def test_multiple_non_primary_photos_allowed(self):
        photos = [
            VehiclePhoto(
                vehicle_id=self.vehicle.id,
                image_url="https://example.test/photo1.jpg",
                is_primary=False,
            ),
            VehiclePhoto(
                vehicle_id=self.vehicle.id,
                image_url="https://example.test/photo2.jpg",
                is_primary=False,
            ),
        ]

        self.session.add_all(photos)
        self.session.flush()


if __name__ == "__main__":
    unittest.main()
