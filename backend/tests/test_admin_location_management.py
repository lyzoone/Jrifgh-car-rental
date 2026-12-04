import uuid
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import create_access_token
from app.db.session import engine
from app.main import app
from app.models import Location, User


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
def location(db_session):
    record = Location(
        name="Marrakech Airport",
        location_type="Airport",
        address="Menara Airport",
        city="Marrakech",
        country="Morocco",
        latitude=Decimal("31.6069000"),
        longitude=Decimal("-8.0363000"),
        pickup_available=True,
        return_available=True,
        meeting_instructions="Meet at the arrivals hall.",
        operating_hours={"daily": "08:00-22:00"},
        is_active=True,
    )
    db_session.add(record)
    db_session.flush()
    return record


def test_admin_can_list_locations(admin_client, location):
    response = admin_client.get("/api/v1/admin/locations")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["id"] == str(location.id)


def test_admin_can_view_location_details(admin_client, location):
    response = admin_client.get(f"/api/v1/admin/locations/{location.id}")

    assert response.status_code == 200
    assert response.json()["name"] == "Marrakech Airport"
    assert response.json()["location_type"] == "Airport"
    assert response.json()["city"] == "Marrakech"


def test_admin_can_create_location(admin_client):
    response = admin_client.post(
        "/api/v1/admin/locations",
        json={
            "name": "Casablanca Office",
            "location_type": "Office",
            "address": "City Centre",
            "city": "Casablanca",
            "country": "Morocco",
            "pickup_available": True,
            "return_available": True,
            "is_active": True,
        },
    )

    assert response.status_code == 201
    assert response.json()["name"] == "Casablanca Office"
    assert response.json()["location_type"] == "Office"
    assert response.json()["is_active"] is True


def test_admin_can_update_location_details(admin_client, location):
    response = admin_client.patch(
        f"/api/v1/admin/locations/{location.id}",
        json={
            "name": "Marrakech Menara Airport",
            "meeting_instructions": "Meet beside the main exit.",
        },
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Marrakech Menara Airport"
    assert response.json()["meeting_instructions"] == "Meet beside the main exit."


def test_admin_can_deactivate_location(admin_client, location):
    response = admin_client.patch(
        f"/api/v1/admin/locations/{location.id}",
        json={"is_active": False},
    )

    assert response.status_code == 200
    assert response.json()["is_active"] is False


def test_admin_can_disable_pickup_at_location(admin_client, location):
    response = admin_client.patch(
        f"/api/v1/admin/locations/{location.id}",
        json={"pickup_available": False},
    )

    assert response.status_code == 200
    assert response.json()["pickup_available"] is False
    assert response.json()["return_available"] is True


def test_viewing_missing_location_returns_404(admin_client):
    response = admin_client.get(
        f"/api/v1/admin/locations/{uuid.uuid4()}"
    )

    assert response.status_code == 404


def test_updating_missing_location_returns_404(admin_client):
    response = admin_client.patch(
        f"/api/v1/admin/locations/{uuid.uuid4()}",
        json={"name": "Unknown Location"},
    )

    assert response.status_code == 404


def test_required_location_field_cannot_be_set_to_null(admin_client, location):
    response = admin_client.patch(
        f"/api/v1/admin/locations/{location.id}",
        json={"name": None},
    )

    assert response.status_code == 422


def test_invalid_location_coordinates_are_rejected(admin_client):
    response = admin_client.post(
        "/api/v1/admin/locations",
        json={
            "name": "Invalid Airport",
            "location_type": "Airport",
            "address": "Test Address",
            "city": "Marrakech",
            "country": "Morocco",
            "latitude": "91",
            "longitude": "0",
        },
    )

    assert response.status_code == 422


def test_customer_role_cannot_create_location(client, db_session):
    customer_user = User(
        email=f"customer-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Customer",
    )
    db_session.add(customer_user)
    db_session.flush()

    token = create_access_token(subject=str(customer_user.id))
    client.cookies.set("access_token", token)

    response = client.post(
        "/api/v1/admin/locations",
        json={
            "name": "Unauthorized Location",
            "location_type": "Office",
            "address": "Test Address",
            "city": "Marrakech",
            "country": "Morocco",
        },
    )

    assert response.status_code == 403


def test_unauthenticated_request_cannot_create_location(client):
    response = client.post(
        "/api/v1/admin/locations",
        json={
            "name": "Unauthorized Location",
            "location_type": "Office",
            "address": "Test Address",
            "city": "Marrakech",
            "country": "Morocco",
        },
    )

    assert response.status_code == 401
