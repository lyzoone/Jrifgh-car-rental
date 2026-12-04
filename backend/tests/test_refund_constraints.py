import unittest
import uuid
from datetime import datetime, timezone
from decimal import Decimal

import app.models

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.session import engine
from app.db.base import Base
from app.models.customer import Customer
from app.models.location import Location
from app.models.reservation import Reservation
from app.models.vehicle import Vehicle
from app.models.payment import Payment
from app.models.refund import Refund


class TestRefundConstraints(unittest.TestCase):

    def setUp(self):
        self.connection = engine.connect()
        self.transaction = self.connection.begin()
        self.session = Session(bind=self.connection)

        customer = Customer(
            first_name="Test",
            last_name="Customer",
            email=f"{uuid.uuid4()}@example.test",
            phone="+212600000000",
        )

        location = Location(
            name="Test Office",
            location_type="Office",
            address="Test Address",
            city="Marrakech",
            country="Morocco",
        )

        vehicle = Vehicle(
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

        self.session.add_all([customer, location, vehicle])
        self.session.flush()

        reservation = Reservation(
            reservation_number=f"TEST-{uuid.uuid4().hex[:12]}",
            customer_id=customer.id,
            vehicle_id=vehicle.id,
            pickup_location_id=location.id,
            return_location_id=location.id,
            pickup_datetime=datetime(2030, 1, 10, 10, tzinfo=timezone.utc),
            return_datetime=datetime(2030, 1, 11, 10, tzinfo=timezone.utc),
            rental_days=1,
            daily_rate=Decimal("300.00"),
            currency="MAD",
            base_amount=Decimal("300.00"),
            discount_amount=Decimal("0.00"),
            additional_charges=Decimal("0.00"),
            tax_amount=Decimal("0.00"),
            total_price=Decimal("300.00"),
            reservation_status="Pending",
        )

        self.session.add(reservation)
        self.session.flush()

        payment = Payment(
            reservation_id=reservation.id,
            amount=Decimal("300.00"),
            currency="MAD",
            payment_method="Card",
            payment_provider="Test",
            payment_status="Paid",
        )

        self.session.add(payment)
        self.session.flush()
        self.payment_id = payment.id

    def tearDown(self):
        self.session.close()
        if self.transaction.is_active:
            self.transaction.rollback()
        self.connection.close()

    def make_refund(self, amount=Decimal("100.00"), status="Pending"):
        return Refund(
            payment_id=self.payment_id,
            amount=amount,
            currency="MAD",
            refund_status=status,
        )

    def test_zero_and_negative_refunds_rejected(self):
        for amount in [Decimal("0.00"), Decimal("-1.00")]:
            with self.subTest(amount=amount):
                refund = self.make_refund(amount=amount)

                with self.assertRaises(IntegrityError):
                    with self.session.begin_nested():
                        self.session.add(refund)
                        self.session.flush()

    def test_valid_refund_statuses_allowed(self):
        for status in ["Pending", "Succeeded", "Failed"]:
            with self.subTest(status=status):
                refund = self.make_refund(status=status)
                self.session.add(refund)
                self.session.flush()

    def test_invalid_refund_status_rejected(self):
        refund = self.make_refund(status="Invalid")

        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.add(refund)
                self.session.flush()


if __name__ == "__main__":
    unittest.main()
