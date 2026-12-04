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
from app.models import Customer, Location, Payment, Refund, Reservation, User, Vehicle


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
def refund(db_session):
    customer = Customer(
        first_name="Refund",
        last_name="Test",
        email=f"refund-{uuid.uuid4().hex}@example.com",
        phone="+212600000011",
    )
    location = Location(
        name="Refund Test Office",
        location_type="Office",
        address="Test Address",
        city="Marrakech",
        country="Morocco",
    )
    vehicle = Vehicle(
        name="Refund Test Vehicle",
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
        reservation_number=f"REFUND-{uuid.uuid4().hex[:12]}",
        customer_id=customer.id,
        vehicle_id=vehicle.id,
        pickup_location_id=location.id,
        return_location_id=location.id,
        pickup_datetime=datetime(2030, 2, 10, 10, tzinfo=timezone.utc),
        return_datetime=datetime(2030, 2, 11, 10, tzinfo=timezone.utc),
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

    payment = Payment(
        reservation_id=reservation.id,
        amount=Decimal("300.00"),
        currency="MAD",
        payment_method="Card",
        payment_provider="Test",
        payment_status="Paid",
    )
    db_session.add(payment)
    db_session.flush()

    record = Refund(
        payment_id=payment.id,
        amount=Decimal("100.00"),
        currency="MAD",
        refund_reason="Customer request",
        refund_reference="test-refund-reference",
        refund_status="Pending",
    )
    db_session.add(record)
    db_session.flush()
    return record


def test_admin_can_list_refunds(admin_client, refund):
    response = admin_client.get("/api/v1/admin/refunds")

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["id"] == str(refund.id)
    assert response.json()[0]["refund_status"] == "Pending"


def test_admin_can_view_refund_details(admin_client, refund):
    response = admin_client.get(f"/api/v1/admin/refunds/{refund.id}")

    assert response.status_code == 200
    assert response.json()["id"] == str(refund.id)
    assert response.json()["amount"] == "100.00"
    assert response.json()["currency"] == "MAD"
    assert response.json()["refund_reason"] == "Customer request"
    assert response.json()["refund_reference"] == "test-refund-reference"


def test_viewing_missing_refund_returns_404(admin_client):
    response = admin_client.get(
        f"/api/v1/admin/refunds/{uuid.uuid4()}"
    )

    assert response.status_code == 404


def test_customer_role_cannot_list_refunds(client, db_session):
    customer_user = User(
        email=f"customer-user-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Customer",
    )
    db_session.add(customer_user)
    db_session.flush()

    token = create_access_token(subject=str(customer_user.id))
    client.cookies.set("access_token", token)

    response = client.get("/api/v1/admin/refunds")

    assert response.status_code == 403


def test_unauthenticated_request_cannot_list_refunds(client):
    response = client.get("/api/v1/admin/refunds")

    assert response.status_code == 401
