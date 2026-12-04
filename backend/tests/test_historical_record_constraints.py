import unittest
import uuid
from datetime import datetime, timezone
from decimal import Decimal

from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

import app.models
from app.db.session import engine
from app.models.customer import Customer
from app.models.location import Location
from app.models.vehicle import Vehicle
from app.models.reservation import Reservation
from app.models.payment import Payment
from app.models.refund import Refund
from app.models.user import User
from app.models.reservation_status_history import ReservationStatusHistory


class TestHistoricalRecordConstraints(unittest.TestCase):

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

        self.reservation = Reservation(
            reservation_number=f"TEST-{uuid.uuid4().hex[:12]}",
            customer_id=self.customer.id,
            vehicle_id=self.vehicle.id,
            pickup_location_id=self.location.id,
            return_location_id=self.location.id,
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
            reservation_status="Confirmed",
        )

        self.session.add(self.reservation)
        self.session.flush()

    def tearDown(self):
        self.session.close()
        if self.transaction.is_active:
            self.transaction.rollback()
        self.connection.close()

    def make_payment(self):
        return Payment(
            reservation_id=self.reservation.id,
            amount=Decimal("300.00"),
            currency="MAD",
            payment_method="Card",
            payment_provider="Stripe",
            payment_status="Paid",
        )

    def make_user(self):
        return User(
            email=f"{uuid.uuid4()}@example.test",
            password_hash="test-password-hash",
            role="Admin",
        )

    def test_payment_prevents_reservation_deletion(self):
        payment = self.make_payment()
        self.session.add(payment)
        self.session.flush()

        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.execute(
                    delete(Reservation).where(
                        Reservation.id == self.reservation.id
                    )
                )

    def test_refund_prevents_payment_deletion(self):
        payment = self.make_payment()
        self.session.add(payment)
        self.session.flush()

        refund = Refund(
            payment_id=payment.id,
            amount=Decimal("100.00"),
            currency="MAD",
            refund_reason="Test refund",
            refund_status="Succeeded",
        )
        self.session.add(refund)
        self.session.flush()

        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.execute(
                    delete(Payment).where(Payment.id == payment.id)
                )

    def test_status_history_prevents_reservation_deletion(self):
        history = ReservationStatusHistory(
            reservation_id=self.reservation.id,
            old_status="Pending",
            new_status="Confirmed",
            change_reason="Test status change",
        )
        self.session.add(history)
        self.session.flush()

        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.execute(
                    delete(Reservation).where(
                        Reservation.id == self.reservation.id
                    )
                )

    def test_deleting_user_preserves_history_and_clears_user_reference(self):
        user = self.make_user()
        self.session.add(user)
        self.session.flush()

        history = ReservationStatusHistory(
            reservation_id=self.reservation.id,
            old_status="Pending",
            new_status="Confirmed",
            changed_by_user_id=user.id,
            change_reason="Test administrator action",
        )
        self.session.add(history)
        self.session.flush()

        self.session.execute(
            delete(User).where(User.id == user.id)
        )

        remaining_user_id = self.session.execute(
            select(ReservationStatusHistory.changed_by_user_id).where(
                ReservationStatusHistory.id == history.id
            )
        ).scalar_one()

        self.assertIsNone(remaining_user_id)

        remaining_history = self.session.get(
            ReservationStatusHistory, history.id
        )
        self.assertIsNotNone(remaining_history)


if __name__ == "__main__":
    unittest.main()
