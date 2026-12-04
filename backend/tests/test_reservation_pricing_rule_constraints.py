import unittest
import uuid
from datetime import datetime, timezone, timedelta
from decimal import Decimal

from sqlalchemy import delete
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

import app.models
from app.db.session import engine
from app.models.customer import Customer
from app.models.location import Location
from app.models.vehicle import Vehicle
from app.models.reservation import Reservation
from app.models.pricing_rule import PricingRule
from app.models.reservation_pricing_rule import ReservationPricingRule


class TestReservationPricingRuleConstraints(unittest.TestCase):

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

        self.pricing_rule = PricingRule(
            name=f"Test Rule {uuid.uuid4().hex[:8]}",
            rule_type="Seasonal",
            adjustment_type="Fixed Amount",
            adjustment_value=Decimal("50.00"),
        )

        self.session.add_all([
            self.customer,
            self.location,
            self.vehicle,
            self.pricing_rule,
        ])
        self.session.flush()

        self.reservation1 = self.make_reservation(
            datetime(2030, 1, 10, 10, tzinfo=timezone.utc)
        )
        self.reservation2 = self.make_reservation(
            datetime(2030, 1, 12, 10, tzinfo=timezone.utc)
        )

        self.session.add_all([
            self.reservation1,
            self.reservation2,
        ])
        self.session.flush()

    def tearDown(self):
        self.session.close()
        if self.transaction.is_active:
            self.transaction.rollback()
        self.connection.close()

    def make_reservation(self, pickup):
        returned = pickup + timedelta(days=1)

        return Reservation(
            reservation_number=f"TEST-{uuid.uuid4().hex[:12]}",
            customer_id=self.customer.id,
            vehicle_id=self.vehicle.id,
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
            reservation_status="Confirmed",
        )

    def make_link(
        self,
        reservation,
        adjustment_type="Fixed Amount",
        applied_value=Decimal("50.00"),
    ):
        return ReservationPricingRule(
            reservation_id=reservation.id,
            pricing_rule_id=self.pricing_rule.id,
            applied_value=applied_value,
            adjustment_type=adjustment_type,
            rule_name_snapshot=self.pricing_rule.name,
        )

    def test_same_rule_cannot_be_applied_twice_to_same_reservation(self):
        self.session.add(self.make_link(self.reservation1))
        self.session.flush()

        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.add(self.make_link(self.reservation1))
                self.session.flush()

    def test_same_rule_can_be_applied_to_different_reservations(self):
        with self.session.begin_nested():
            self.session.add(self.make_link(self.reservation1))
            self.session.flush()

        with self.session.begin_nested():
            self.session.add(self.make_link(self.reservation2))
            self.session.flush()

    def test_negative_applied_value_rejected(self):
        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.add(
                    self.make_link(
                        self.reservation1,
                        applied_value=Decimal("-1.00"),
                    )
                )
                self.session.flush()

    def test_zero_applied_value_allowed(self):
        with self.session.begin_nested():
            self.session.add(
                self.make_link(
                    self.reservation1,
                    applied_value=Decimal("0.00"),
                )
            )
            self.session.flush()

    def test_valid_adjustment_types_allowed(self):
        test_cases = [
            (self.reservation1, "Fixed Amount"),
            (self.reservation2, "Percentage"),
        ]

        for reservation, adjustment_type in test_cases:
            with self.subTest(adjustment_type=adjustment_type):
                with self.session.begin_nested():
                    self.session.add(
                        self.make_link(
                            reservation,
                            adjustment_type=adjustment_type,
                        )
                    )
                    self.session.flush()

    def test_invalid_adjustment_type_rejected(self):
        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.add(
                    self.make_link(
                        self.reservation1,
                        adjustment_type="Invalid Type",
                    )
                )
                self.session.flush()

    def test_reservation_with_pricing_link_cannot_be_deleted(self):
        self.session.add(self.make_link(self.reservation1))
        self.session.flush()

        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.execute(
                    delete(Reservation).where(
                        Reservation.id == self.reservation1.id
                    )
                )
                self.session.flush()

    def test_pricing_rule_with_reservation_link_cannot_be_deleted(self):
        self.session.add(self.make_link(self.reservation1))
        self.session.flush()

        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.execute(
                    delete(PricingRule).where(
                        PricingRule.id == self.pricing_rule.id
                    )
                )
                self.session.flush()


if __name__ == "__main__":
    unittest.main()
