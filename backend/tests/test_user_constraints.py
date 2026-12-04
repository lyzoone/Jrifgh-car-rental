import unittest
import uuid

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.session import engine
from app.models.user import User


class TestUserEmailConstraint(unittest.TestCase):

    def setUp(self):
        self.connection = engine.connect()
        self.transaction = self.connection.begin()
        self.session = Session(bind=self.connection)

    def tearDown(self):
        self.session.close()
        if self.transaction.is_active:
            self.transaction.rollback()
        self.connection.close()

    def test_email_is_case_insensitive(self):
        email = f"Test-{uuid.uuid4().hex}@example.test"

        first_user = User(
            email=email,
            password_hash="test-hash",
            role="Customer",
        )

        self.session.add(first_user)
        self.session.flush()

        second_user = User(
            email=email.lower(),
            password_hash="another-test-hash",
            role="Customer",
        )

        with self.assertRaises(IntegrityError):
            with self.session.begin_nested():
                self.session.add(second_user)
                self.session.flush()


if __name__ == "__main__":
    unittest.main()
