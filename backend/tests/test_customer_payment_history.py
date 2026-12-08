import uuid
from datetime import datetime, timezone
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.db.session import engine, get_db
from app.core.security import create_access_token
from app.main import app
from app.models import Customer, Location, Payment, Reservation, User, Vehicle


@pytest.fixture
def db_session():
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
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()


@pytest.fixture
def payment_setup(db_session):
    customer = Customer(
        first_name="Payment",
        last_name="Customer",
        email=f"payment-{uuid.uuid4().hex}@example.com",
        phone="+212600000001",
    )
    user = User(
        customer=customer,
        email=customer.email,
        password_hash="test-password-hash",
        role="Customer",
    )
    other_customer = Customer(
        first_name="Other",
        last_name="Customer",
        email=f"other-{uuid.uuid4().hex}@example.com",
        phone="+212600000002",
    )
    other_user = User(
        customer=other_customer,
        email=other_customer.email,
        password_hash="test-password-hash",
        role="Customer",
    )
    admin = User(
        email=f"admin-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Admin",
    )
    vehicle = Vehicle(
        name="Payment Test Car",
        brand="Dacia",
        model="Logan",
        category="Economy",
        daily_rate=Decimal("250.00"),
        transmission="Manual",
        fuel_type="Petrol",
        seats=5,
        luggage_capacity=3,
        availability_status="Available",
    )
    other_vehicle = Vehicle(
        name="Other Payment Test Car",
        brand="Renault",
        model="Clio",
        category="Economy",
        daily_rate=Decimal("250.00"),
        transmission="Manual",
        fuel_type="Petrol",
        seats=5,
        luggage_capacity=3,
        availability_status="Available",
    )
    location = Location(
        name="Payment Test Office",
        location_type="Office",
        address="Test address",
        city="Casablanca",
        country="Morocco",
        pickup_available=True,
        return_available=True,
        is_active=True,
    )
    db_session.add_all([customer, user, other_customer, other_user, admin, vehicle, other_vehicle, location])
    db_session.flush()

    def create_reservation(owner, reservation_vehicle):
        reservation = Reservation(
            reservation_number=f"JR-{uuid.uuid4().hex[:12].upper()}",
            customer_id=owner.id,
            vehicle_id=reservation_vehicle.id,
            pickup_location_id=location.id,
            return_location_id=location.id,
            pickup_datetime=datetime(2036, 5, 10, 10, tzinfo=timezone.utc),
            return_datetime=datetime(2036, 5, 12, 10, tzinfo=timezone.utc),
            rental_days=2,
            daily_rate=Decimal("250.00"),
            currency="MAD",
            base_amount=Decimal("500.00"),
            discount_amount=Decimal("0.00"),
            additional_charges=Decimal("0.00"),
            tax_amount=Decimal("0.00"),
            total_price=Decimal("500.00"),
            reservation_status="Pending",
        )
        db_session.add(reservation)
        db_session.flush()
        return reservation

    own_reservation = create_reservation(customer, vehicle)
    other_reservation = create_reservation(other_customer, other_vehicle)

    own_payment = Payment(
        reservation_id=own_reservation.id,
        amount=Decimal("500.00"),
        currency="MAD",
        payment_method="Card",
        payment_provider="Test",
        transaction_reference="test-own-payment",
        payment_status="Paid",
        paid_at=datetime.now(timezone.utc),
    )
    other_payment = Payment(
        reservation_id=other_reservation.id,
        amount=Decimal("250.00"),
        currency="MAD",
        payment_method="Card",
        payment_provider="Test",
        transaction_reference="test-other-payment",
        payment_status="Pending",
    )
    db_session.add_all([own_payment, other_payment])
    db_session.flush()

    return {
        "user": user,
        "admin": admin,
        "own_payment": own_payment,
        "other_payment": other_payment,
    }


def authenticate(client, user):
    client.cookies.set(
        "access_token",
        create_access_token(subject=str(user.id)),
    )


def test_customer_can_list_only_their_payment_history(
    client, payment_setup
):
    authenticate(client, payment_setup["user"])

    response = client.get("/api/v1/customers/me/payments")

    assert response.status_code == 200
    payments = response.json()
    assert len(payments) == 1
    assert payments[0]["id"] == str(payment_setup["own_payment"].id)
    assert payments[0]["payment_status"] == "Paid"


def test_customer_can_view_one_of_their_payments(client, payment_setup):
    authenticate(client, payment_setup["user"])

    response = client.get(
        f"/api/v1/customers/me/payments/{payment_setup['own_payment'].id}"
    )

    assert response.status_code == 200
    assert response.json()["id"] == str(payment_setup["own_payment"].id)


def test_customer_cannot_view_another_customers_payment(
    client, payment_setup
):
    authenticate(client, payment_setup["user"])

    response = client.get(
        f"/api/v1/customers/me/payments/{payment_setup['other_payment'].id}"
    )

    assert response.status_code == 404


def test_customer_payment_history_requires_customer_role(
    client, payment_setup
):
    authenticate(client, payment_setup["admin"])

    response = client.get("/api/v1/customers/me/payments")

    assert response.status_code == 403


def test_customer_payment_history_requires_authentication(client):
    response = client.get("/api/v1/customers/me/payments")

    assert response.status_code == 401
