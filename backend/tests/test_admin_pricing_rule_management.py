import uuid
from datetime import date
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import create_access_token
from app.db.session import engine
from app.main import app
from app.models import PricingRule, User


@pytest.fixture
def db_session():
    """Provide a database session inside a rollback-safe transaction."""

    connection = engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection)

    try:
        yield session
    finally:
        session.close()
        if transaction.is_active:
            transaction.rollback()
        connection.close()


@pytest.fixture
def client(db_session):
    """Use the test database session for requests made through TestClient."""

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()


@pytest.fixture
def admin_client(client, db_session):
    admin = User(
        email=f"admin-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Admin",
    )
    db_session.add(admin)
    db_session.flush()

    token = create_access_token(subject=str(admin.id))
    client.cookies.set("access_token", token)
    return client


@pytest.fixture
def pricing_rule(db_session):
    record = PricingRule(
        name="Winter Special",
        rule_type="Seasonal",
        description="Winter rental adjustment",
        adjustment_type="Percentage",
        adjustment_value=Decimal("10.00"),
        start_date=date(2030, 1, 1),
        end_date=date(2030, 2, 28),
        minimum_rental_days=2,
        maximum_rental_days=14,
        is_active=True,
    )
    db_session.add(record)
    db_session.flush()
    return record


def test_admin_can_list_pricing_rules(admin_client, pricing_rule):
    response = admin_client.get("/api/v1/admin/pricing-rules")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["id"] == str(pricing_rule.id)


def test_admin_can_view_pricing_rule_details(admin_client, pricing_rule):
    response = admin_client.get(
        f"/api/v1/admin/pricing-rules/{pricing_rule.id}"
    )

    assert response.status_code == 200
    assert response.json()["id"] == str(pricing_rule.id)
    assert response.json()["name"] == "Winter Special"
    assert response.json()["adjustment_value"] == "10.00"


def test_admin_can_create_pricing_rule(admin_client):
    response = admin_client.post(
        "/api/v1/admin/pricing-rules",
        json={
            "name": "Long Rental Discount",
            "rule_type": "Duration Discount",
            "description": "Discount for longer rentals",
            "adjustment_type": "Percentage",
            "adjustment_value": "15.00",
            "minimum_rental_days": 7,
            "is_active": True,
        },
    )

    assert response.status_code == 201
    assert response.json()["name"] == "Long Rental Discount"
    assert response.json()["adjustment_value"] == "15.00"
    assert response.json()["minimum_rental_days"] == 7


def test_admin_can_update_pricing_rule(admin_client, pricing_rule):
    response = admin_client.patch(
        f"/api/v1/admin/pricing-rules/{pricing_rule.id}",
        json={
            "name": "Updated Winter Special",
            "adjustment_value": "12.50",
        },
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Winter Special"
    assert response.json()["adjustment_value"] == "12.50"
    assert response.json()["rule_type"] == "Seasonal"


def test_admin_can_deactivate_pricing_rule(admin_client, pricing_rule):
    response = admin_client.patch(
        f"/api/v1/admin/pricing-rules/{pricing_rule.id}",
        json={"is_active": False},
    )

    assert response.status_code == 200
    assert response.json()["is_active"] is False


def test_invalid_combined_date_range_update_returns_422(
    admin_client,
    pricing_rule,
):
    response = admin_client.patch(
        f"/api/v1/admin/pricing-rules/{pricing_rule.id}",
        json={"end_date": "2029-12-31"},
    )

    assert response.status_code == 422


def test_viewing_missing_pricing_rule_returns_404(admin_client):
    response = admin_client.get(
        f"/api/v1/admin/pricing-rules/{uuid.uuid4()}"
    )

    assert response.status_code == 404


def test_updating_missing_pricing_rule_returns_404(admin_client):
    response = admin_client.patch(
        f"/api/v1/admin/pricing-rules/{uuid.uuid4()}",
        json={"name": "Missing Rule"},
    )

    assert response.status_code == 404


def test_customer_role_cannot_list_pricing_rules(client, db_session):
    customer_user = User(
        email=f"customer-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Customer",
    )
    db_session.add(customer_user)
    db_session.flush()

    token = create_access_token(subject=str(customer_user.id))
    client.cookies.set("access_token", token)

    response = client.get("/api/v1/admin/pricing-rules")

    assert response.status_code == 403


def test_unauthenticated_request_cannot_list_pricing_rules(client):
    response = client.get("/api/v1/admin/pricing-rules")

    assert response.status_code == 401
