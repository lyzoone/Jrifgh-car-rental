import unittest
import uuid
from datetime import datetime, timezone
from decimal import Decimal

import app.models

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.session import engine
from app.models.customer import Customer
from app.models.location import Location
from app.models.reservation import Reservation
from app.models.vehicle import Vehicle


class TestReservationOverlap(unittest.TestCase):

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

        self.vehicle1 = self.make_vehicle("Test Vehicle 1")
        self.vehicle2 = self.make_vehicle("Test Vehicle 2")

        self.session.add_all([
            self.customer,
            self.location,
            self.vehicle1,
            self.vehicle2,
        ])
        self.session.flush()

    def make_vehicle(self, name):
        return Vehicle(
            name=name,
            brand="Test Brand",
            model="Test Model",
            category="Economy",
            daily_rate=Decimal("300.00"),
            transmission="Manual",
            fuel_type="Petrol",
            seats=5,
            luggage_capacity=2,
        )

    def make_reservation(self, vehicle, pickup, returned, status="Confirmed"):
        return Reservation(
            reservation_number=f"TEST-{uuid.uuid4().hex[:12]}",
            customer_id=self.customer.id,
            vehicle_id=vehicle.id,
            pickup_location_id=self.location.id,
            return_location_id=self.location.id,
            pickup_datetime=pickup,
            return_datetime=returned,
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

    def tearDown(self):
        self.session.close()
        if self.transaction.is_active:
            self.transaction.rollback()
        self.connection.close()

    def test_same_vehicle_overlapping_reservations_rejected(self):
        first = self.make_reservation(
            self.vehicle1,
            datetime(2030, 1, 10, 10, tzinfo=timezone.utc),
            datetime(2030, 1, 10, 12, tzinfo=timezone.utc),
        )
        self.session.add(first)
        self.session.flush()

        second = self.make_reservation(
            self.vehicle1,
            datetime(2030, 1, 10, 11, tzinfo=timezone.utc),
            datetime(2030, 1, 10, 13, tzinfo=timezone.utc),
        )

        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.add(second)
                self.session.flush()

    def test_different_vehicles_can_have_overlapping_reservations(self):
        first = self.make_reservation(
            self.vehicle1,
            datetime(2030, 1, 10, 10, tzinfo=timezone.utc),
            datetime(2030, 1, 10, 12, tzinfo=timezone.utc),
        )
        second = self.make_reservation(
            self.vehicle2,
            datetime(2030, 1, 10, 11, tzinfo=timezone.utc),
            datetime(2030, 1, 10, 13, tzinfo=timezone.utc),
        )

        self.session.add_all([first, second])
        self.session.flush()

    def test_same_vehicle_back_to_back_reservations_allowed(self):
        first = self.make_reservation(
            self.vehicle1,
            datetime(2030, 1, 10, 10, tzinfo=timezone.utc),
            datetime(2030, 1, 10, 12, tzinfo=timezone.utc),
        )
        second = self.make_reservation(
            self.vehicle1,
            datetime(2030, 1, 10, 12, tzinfo=timezone.utc),
            datetime(2030, 1, 10, 14, tzinfo=timezone.utc),
        )

        self.session.add_all([first, second])
        self.session.flush()


    def test_same_vehicle_overlapping_pending_reservations_rejected(self):
        first = self.make_reservation(
            self.vehicle1,
            datetime(2030, 1, 10, 10, tzinfo=timezone.utc),
            datetime(2030, 1, 10, 12, tzinfo=timezone.utc),
            status="Pending",
        )
        self.session.add(first)
        self.session.flush()

        second = self.make_reservation(
            self.vehicle1,
            datetime(2030, 1, 10, 11, tzinfo=timezone.utc),
            datetime(2030, 1, 10, 13, tzinfo=timezone.utc),
            status="Pending",
        )

        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.add(second)
                self.session.flush()

    def test_pending_and_confirmed_overlapping_reservations_rejected(self):
        first = self.make_reservation(
            self.vehicle1,
            datetime(2030, 1, 10, 10, tzinfo=timezone.utc),
            datetime(2030, 1, 10, 12, tzinfo=timezone.utc),
            status="Pending",
        )
        self.session.add(first)
        self.session.flush()

        second = self.make_reservation(
            self.vehicle1,
            datetime(2030, 1, 10, 11, tzinfo=timezone.utc),
            datetime(2030, 1, 10, 13, tzinfo=timezone.utc),
            status="Confirmed",
        )

        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.add(second)
                self.session.flush()

    def test_cancelled_reservation_does_not_block_new_booking(self):
        first = self.make_reservation(
            self.vehicle1,
            datetime(2030, 1, 10, 10, tzinfo=timezone.utc),
            datetime(2030, 1, 10, 12, tzinfo=timezone.utc),
            status="Cancelled",
        )
        second = self.make_reservation(
            self.vehicle1,
            datetime(2030, 1, 10, 11, tzinfo=timezone.utc),
            datetime(2030, 1, 10, 13, tzinfo=timezone.utc),
            status="Pending",
        )

        self.session.add_all([first, second])
        self.session.flush()


if __name__ == "__main__":
    unittest.main()
