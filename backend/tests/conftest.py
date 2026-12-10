"""Safety checks shared by the backend test suite.

Tests must never connect to the live development or production database.
Individual test modules use rollback-backed SQLAlchemy transactions so test
records are discarded after each test.
"""

import pytest
from sqlalchemy.engine import make_url


def pytest_sessionstart(session):
    """Fail before test collection if the configured DB is not the test DB."""
    from app.core.config import get_settings

    database_url = get_settings().database_url
    if database_url is None:
        raise pytest.UsageError(
            "DATABASE_URL is required. Tests must use jrifgh_test_db."
        )

    database_name = make_url(database_url.get_secret_value()).database
    if database_name != "jrifgh_test_db":
        raise pytest.UsageError(
            "Refusing to run backend tests against "
            f"{database_name or 'an unnamed database'!r}. "
            "Set DATABASE_URL to a connection whose database is exactly "
            "'jrifgh_test_db'. The live jrifgh_db is never a test database."
        )
