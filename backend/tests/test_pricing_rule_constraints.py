import unittest
import uuid
from datetime import date
from decimal import Decimal

from sqlalchemy import insert
from sqlalchemy.exc import IntegrityError

from app.db.session import engine
from app.models.pricing_rule import PricingRule


class TestPricingRuleConstraints(unittest.TestCase):

    def setUp(self):
        self.connection = engine.connect()
        self.transaction = self.connection.begin()

    def tearDown(self):
        self.transaction.rollback()
        self.connection.close()

    def create_rule(self, **overrides):
        values = {
            "id": uuid.uuid4(),
            "name": f"Test Rule {uuid.uuid4().hex[:8]}",
            "rule_type": "Seasonal",
            "adjustment_type": "Fixed Amount",
            "adjustment_value": Decimal("10.00"),
            "is_active": True,
        }
        values.update(overrides)
        return insert(PricingRule).values(**values)

    def assert_rule_rejected(self, **overrides):
        with self.assertRaises(IntegrityError):
            with self.connection.begin_nested():
                self.connection.execute(self.create_rule(**overrides))

    def test_valid_rule_types_allowed(self):
        for rule_type in ("Seasonal", "Duration Discount", "Additional Charge"):
            with self.subTest(rule_type=rule_type):
                with self.connection.begin_nested():
                    self.connection.execute(
                        self.create_rule(rule_type=rule_type)
                    )

    def test_invalid_rule_type_rejected(self):
        self.assert_rule_rejected(rule_type="Invalid Type")

    def test_valid_adjustment_types_allowed(self):
        for adjustment_type in ("Fixed Amount", "Percentage"):
            with self.subTest(adjustment_type=adjustment_type):
                with self.connection.begin_nested():
                    self.connection.execute(
                        self.create_rule(adjustment_type=adjustment_type)
                    )

    def test_invalid_adjustment_type_rejected(self):
        self.assert_rule_rejected(adjustment_type="Invalid Type")

    def test_negative_adjustment_value_rejected(self):
        self.assert_rule_rejected(adjustment_value=Decimal("-1.00"))

    def test_zero_adjustment_value_allowed(self):
        with self.connection.begin_nested():
            self.connection.execute(
                self.create_rule(adjustment_value=Decimal("0.00"))
            )

    def test_end_date_before_start_date_rejected(self):
        self.assert_rule_rejected(
            start_date=date(2026, 12, 10),
            end_date=date(2026, 12, 9),
        )

    def test_equal_start_and_end_dates_allowed(self):
        with self.connection.begin_nested():
            self.connection.execute(
                self.create_rule(
                    start_date=date(2026, 12, 10),
                    end_date=date(2026, 12, 10),
                )
            )

    def test_zero_and_negative_minimum_rental_days_rejected(self):
        for days in (0, -1):
            with self.subTest(days=days):
                self.assert_rule_rejected(minimum_rental_days=days)

    def test_zero_and_negative_maximum_rental_days_rejected(self):
        for days in (0, -1):
            with self.subTest(days=days):
                self.assert_rule_rejected(maximum_rental_days=days)

    def test_maximum_rental_days_below_minimum_rejected(self):
        self.assert_rule_rejected(
            minimum_rental_days=5,
            maximum_rental_days=3,
        )

    def test_valid_rental_day_range_allowed(self):
        with self.connection.begin_nested():
            self.connection.execute(
                self.create_rule(
                    minimum_rental_days=3,
                    maximum_rental_days=7,
                )
            )


if __name__ == "__main__":
    unittest.main()
