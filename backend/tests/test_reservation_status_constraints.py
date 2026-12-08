import unittest
import uuid
from datetime import datetime, timezone
from decimal import Decimal

import app.models

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.session import engine
from app.models.customer import Customer
from app.models.location import Location
from app.models.reservation import Reservation
from app.models.vehicle import Vehicle


class TestReservationStatusConstraints(unittest.TestCase):

    def setUp(self):
        self.connection = engine.connect()
        self.transaction = self.connection.begin()
        self.session = Session(bind=self.connection)

        self.customer = Customer(
            first_name="Test",
            last_name="Customer",
            email=f"{uuid.uuid4()}@example.test",
            phone="+212600000000",
        )

        self.location = Location(
            name="Test Office",
            location_type="Office",
            address="Test Address",
            city="Marrakech",
            country="Morocco",
        )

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

        self.session.add_all([
            self.customer,
            self.location,
            self.vehicle,
        ])
        self.session.flush()

    def tearDown(self):
        self.session.close()
        if self.transaction.is_active:
            self.transaction.rollback()
        self.connection.close()

    def make_reservation(self, status, day_offset=0):
        return Reservation(
            reservation_number=f"TEST-{uuid.uuid4().hex[:12]}",
            customer_id=self.customer.id,
            vehicle_id=self.vehicle.id,
            pickup_location_id=self.location.id,
            return_location_id=self.location.id,
            pickup_datetime=datetime(
                2030, 1, 10 + day_offset, 10, tzinfo=timezone.utc
            ),
            return_datetime=datetime(
                2030, 1, 11 + day_offset, 10, tzinfo=timezone.utc
            ),
            rental_days=1,
            daily_rate=Decimal("300.00"),
            currency="MAD",
            base_amount=Decimal("300.00"),
            discount_amount=Decimal("0.00"),
            additional_charges=Decimal("0.00"),
            tax_amount=Decimal("0.00"),
            total_price=Decimal("300.00"),
            reservation_status=status,
        )

    def test_valid_reservation_statuses_allowed(self):
        valid_statuses = [
            "Pending",
            "Confirmed",
            "Cancelled",
            "Completed",
        ]

        for day_offset, status in enumerate(valid_statuses):
            with self.subTest(status=status):
                reservation = self.make_reservation(status, day_offset=day_offset)
                self.session.add(reservation)
                self.session.flush()

    def test_invalid_reservation_status_rejected(self):
        reservation = self.make_reservation("Invalid")

        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.add(reservation)
                self.session.flush()


if __name__ == "__main__":
    unittest.main()
