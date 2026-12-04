import uuid
from datetime import datetime, timezone
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import create_access_token
from app.db.session import engine
from app.main import app
from app.models import Customer, Location, Payment, Reservation, User, Vehicle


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
def payment(db_session):
    customer = Customer(
        first_name="Payment",
        last_name="Test",
        email=f"payment-{uuid.uuid4().hex}@example.com",
        phone="+212600000010",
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
    db_session.add_all([customer, location, vehicle])
    db_session.flush()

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
    db_session.add(reservation)
    db_session.flush()

    record = Payment(
        reservation_id=reservation.id,
        amount=Decimal("300.00"),
        currency="MAD",
        payment_method="Card",
        payment_provider="Test",
        payment_status="Pending",
    )
    db_session.add(record)
    db_session.flush()
    return record


def test_admin_can_list_payments(admin_client, payment):
    response = admin_client.get("/api/v1/admin/payments")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["id"] == str(payment.id)


def test_admin_can_view_payment_details(admin_client, payment):
    response = admin_client.get(f"/api/v1/admin/payments/{payment.id}")

    assert response.status_code == 200
    assert response.json()["id"] == str(payment.id)
    assert response.json()["amount"] == "300.00"
    assert response.json()["payment_status"] == "Pending"


def test_viewing_missing_payment_returns_404(admin_client):
    response = admin_client.get(
        f"/api/v1/admin/payments/{uuid.uuid4()}"
    )

    assert response.status_code == 404


def test_customer_role_cannot_list_payments(client, db_session):
    customer_user = User(
        email=f"customer-user-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Customer",
    )
    db_session.add(customer_user)
    db_session.flush()

    token = create_access_token(subject=str(customer_user.id))
    client.cookies.set("access_token", token)

    response = client.get("/api/v1/admin/payments")

    assert response.status_code == 403


def test_unauthenticated_request_cannot_list_payments(client):
    response = client.get("/api/v1/admin/payments")

    assert response.status_code == 401
