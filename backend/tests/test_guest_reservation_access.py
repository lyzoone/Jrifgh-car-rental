import hashlib
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.db.session import engine, get_db
from app.main import app
from app.models import (
    Customer,
    GuestReservationAccess,
    Location,
    Reservation,
    Vehicle,
)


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
def guest_reservation(db_session):
    customer = Customer(
        first_name="Guest",
        last_name="Renter",
        email=f"guest-{uuid.uuid4().hex}@example.test",
        phone="+212600000010",
    )
    vehicle = Vehicle(
        name="Guest Access Test Car",
        brand="Dacia",
        model="Duster",
        category="SUV",
        daily_rate=Decimal("300.00"),
        transmission="Automatic",
        fuel_type="Diesel",
        seats=5,
        luggage_capacity=3,
        availability_status="Available",
    )
    location = Location(
        name="Guest Test Airport",
        location_type="Airport",
        address="Test address",
        city="Agadir",
        country="Morocco",
        pickup_available=True,
        return_available=True,
        is_active=True,
    )
    db_session.add_all([customer, vehicle, location])
    db_session.flush()

    reservation = Reservation(
        reservation_number=f"JR-{uuid.uuid4().hex[:12].upper()}",
        customer_id=customer.id,
        vehicle_id=vehicle.id,
        pickup_location_id=location.id,
        return_location_id=location.id,
        pickup_datetime=datetime(2035, 5, 10, 10, tzinfo=timezone.utc),
        return_datetime=datetime(2035, 5, 12, 10, tzinfo=timezone.utc),
        rental_days=2,
        daily_rate=Decimal("300.00"),
        currency="MAD",
        base_amount=Decimal("600.00"),
        discount_amount=Decimal("0.00"),
        additional_charges=Decimal("0.00"),
        tax_amount=Decimal("0.00"),
        total_price=Decimal("600.00"),
        reservation_status="Pending",
    )
    db_session.add(reservation)
    db_session.flush()
    return {"customer": customer, "vehicle": vehicle, "location": location, "reservation": reservation}


def test_guest_can_view_reservation_with_valid_private_email_token(
    client, db_session, guest_reservation
):
    raw_token = "test-" + uuid.uuid4().hex + "-" + uuid.uuid4().hex
    reservation = guest_reservation["reservation"]
    db_session.add(
        GuestReservationAccess(
            reservation_id=reservation.id,
            token_hash=hashlib.sha256(raw_token.encode("utf-8")).hexdigest(),
            expires_at=datetime.now(timezone.utc) + timedelta(days=7),
        )
    )
    db_session.flush()

    response = client.post(
        "/api/v1/reservations/guest/access",
        json={"token": raw_token},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["reservation_number"] == reservation.reservation_number
    assert data["reservation_status"] == "Pending"
    assert data["customer_name"] == "Guest Renter"
    assert data["vehicle_name"] == "Guest Access Test Car"
    assert data["pickup_location"] == "Guest Test Airport, Agadir, Morocco"
    assert data["total_price"] == "600.00"


def test_guest_cannot_view_reservation_with_reference_instead_of_private_token(
    client, guest_reservation
):
    reservation = guest_reservation["reservation"]
    response = client.post(
        "/api/v1/reservations/guest/access",
        json={"token": reservation.reservation_number},
    )
    assert response.status_code == 422


def test_expired_guest_reservation_link_is_rejected(
    client, db_session, guest_reservation
):
    raw_token = "expired-" + uuid.uuid4().hex + "-" + uuid.uuid4().hex
    reservation = guest_reservation["reservation"]
    db_session.add(
        GuestReservationAccess(
            reservation_id=reservation.id,
            token_hash=hashlib.sha256(raw_token.encode("utf-8")).hexdigest(),
            expires_at=datetime.now(timezone.utc) - timedelta(minutes=1),
        )
    )
    db_session.flush()

    response = client.post(
        "/api/v1/reservations/guest/access",
        json={"token": raw_token},
    )
    assert response.status_code == 404
