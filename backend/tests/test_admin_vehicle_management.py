import uuid
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import create_access_token
from app.db.session import engine
from app.main import app
from app.models import User, Vehicle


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
def vehicle(db_session):
    record = Vehicle(
        name="Dacia Logan",
        brand="Dacia",
        model="Logan",
        category="Economy",
        year=2024,
        daily_rate=Decimal("250.00"),
        transmission="Manual",
        fuel_type="Petrol",
        seats=5,
        luggage_capacity=3,
        availability_status="Available",
    )
    db_session.add(record)
    db_session.flush()
    return record


def test_admin_can_create_vehicle(admin_client):
    response = admin_client.post(
        "/api/v1/admin/vehicles",
        json={
            "name": "Dacia Duster",
            "brand": "Dacia",
            "model": "Duster",
            "category": "SUV",
            "year": 2025,
            "daily_rate": "450.00",
            "transmission": "Automatic",
            "fuel_type": "Diesel",
            "seats": 5,
            "luggage_capacity": 4,
            "availability_status": "Available",
        },
    )

    assert response.status_code == 201
    assert response.json()["name"] == "Dacia Duster"
    assert response.json()["daily_rate"] == "450.00"
    assert response.json()["availability_status"] == "Available"


def test_admin_can_update_vehicle_details(admin_client, vehicle):
    response = admin_client.patch(
        f"/api/v1/admin/vehicles/{vehicle.id}",
        json={
            "daily_rate": "275.00",
            "description": "Updated fleet description",
        },
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Dacia Logan"
    assert response.json()["daily_rate"] == "275.00"
    assert response.json()["description"] == "Updated fleet description"


def test_admin_can_update_vehicle_availability(admin_client, vehicle):
    response = admin_client.patch(
        f"/api/v1/admin/vehicles/{vehicle.id}",
        json={"availability_status": "Maintenance"},
    )

    assert response.status_code == 200
    assert response.json()["availability_status"] == "Maintenance"


def test_updating_missing_vehicle_returns_404(admin_client):
    response = admin_client.patch(
        f"/api/v1/admin/vehicles/{uuid.uuid4()}",
        json={"daily_rate": "300.00"},
    )

    assert response.status_code == 404


def test_required_vehicle_field_cannot_be_set_to_null(admin_client, vehicle):
    response = admin_client.patch(
        f"/api/v1/admin/vehicles/{vehicle.id}",
        json={"name": None},
    )

    assert response.status_code == 422


def test_invalid_vehicle_update_returns_422(admin_client, vehicle):
    response = admin_client.patch(
        f"/api/v1/admin/vehicles/{vehicle.id}",
        json={"daily_rate": "-1.00"},
    )

    assert response.status_code == 422


def test_customer_role_cannot_create_vehicle(client, db_session):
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
        "/api/v1/admin/vehicles",
        json={
            "name": "Unauthorized Vehicle",
            "brand": "Test",
            "model": "Test",
            "category": "Economy",
            "daily_rate": "100.00",
            "transmission": "Manual",
            "fuel_type": "Petrol",
            "seats": 5,
            "luggage_capacity": 2,
        },
    )

    assert response.status_code == 403


def test_unauthenticated_request_cannot_create_vehicle(client):
    response = client.post(
        "/api/v1/admin/vehicles",
        json={
            "name": "Unauthorized Vehicle",
            "brand": "Test",
            "model": "Test",
            "category": "Economy",
            "daily_rate": "100.00",
            "transmission": "Manual",
            "fuel_type": "Petrol",
            "seats": 5,
            "luggage_capacity": 2,
        },
    )

    assert response.status_code == 401


def test_admin_can_list_vehicles(admin_client, vehicle):
    response = admin_client.get("/api/v1/admin/vehicles")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["id"] == str(vehicle.id)
    assert response.json()[0]["name"] == "Dacia Logan"


def test_admin_can_view_vehicle_details(admin_client, vehicle):
    response = admin_client.get(f"/api/v1/admin/vehicles/{vehicle.id}")

    assert response.status_code == 200
    assert response.json()["id"] == str(vehicle.id)
    assert response.json()["name"] == "Dacia Logan"
    assert response.json()["daily_rate"] == "250.00"


def test_viewing_missing_vehicle_returns_404(admin_client):
    response = admin_client.get(f"/api/v1/admin/vehicles/{uuid.uuid4()}")

    assert response.status_code == 404


def test_customer_role_cannot_list_vehicles(client, db_session):
    customer_user = User(
        email=f"customer-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Customer",
    )
    db_session.add(customer_user)
    db_session.flush()

    token = create_access_token(subject=str(customer_user.id))
    client.cookies.set("access_token", token)
    response = client.get("/api/v1/admin/vehicles")

    assert response.status_code == 403


def test_unauthenticated_request_cannot_list_vehicles(client):
    response = client.get("/api/v1/admin/vehicles")

    assert response.status_code == 401

