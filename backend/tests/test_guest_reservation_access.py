import hashlib
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import engine, get_db
from app.main import app
from app.models import (
    Customer,
    GuestReservationAccess,
    Location,
    Payment,
    Reservation,
    ReservationStatusHistory,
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



def _create_guest_token(db_session, reservation, *, expires_at=None):
    raw_token = "guest-pay-" + uuid.uuid4().hex + "-" + uuid.uuid4().hex
    db_session.add(
        GuestReservationAccess(
            reservation_id=reservation.id,
            token_hash=hashlib.sha256(raw_token.encode("utf-8")).hexdigest(),
            expires_at=expires_at or datetime.now(timezone.utc) + timedelta(days=7),
        )
    )
    db_session.flush()
    return raw_token


def test_guest_can_start_checkout_with_private_token(
    client, db_session, guest_reservation
):
    reservation = guest_reservation["reservation"]
    token = _create_guest_token(db_session, reservation)

    response = client.post(
        "/api/v1/payments/guest/checkout",
        json={"token": token},
    )

    assert response.status_code == 201
    data = response.json()
    assert data["amount"] == "600.00"
    assert data["currency"] == "MAD"
    assert data["payment_provider"] == "Sandbox"
    assert data["mode"] == "sandbox"
    payment = db_session.get(Payment, data["payment_id"])
    assert payment is not None
    assert payment.reservation_id == reservation.id


def test_guest_sandbox_success_confirms_reservation_with_no_user_actor(
    client, db_session, guest_reservation
):
    reservation = guest_reservation["reservation"]
    token = _create_guest_token(db_session, reservation)
    checkout = client.post(
        "/api/v1/payments/guest/checkout",
        json={"token": token},
    )
    payment_id = checkout.json()["payment_id"]

    response = client.post(
        f"/api/v1/payments/guest/{payment_id}/sandbox/complete",
        json={"token": token, "outcome": "success"},
    )

    assert checkout.status_code == 201
    assert response.status_code == 200
    assert response.json()["payment_status"] == "Paid"
    db_session.refresh(reservation)
    assert reservation.reservation_status == "Confirmed"
    history = db_session.scalar(
        select(ReservationStatusHistory).where(
            ReservationStatusHistory.reservation_id == reservation.id,
            ReservationStatusHistory.new_status == "Confirmed",
        )
    )
    assert history is not None
    assert history.changed_by_user_id is None


def test_guest_sandbox_failure_keeps_reservation_pending(
    client, db_session, guest_reservation
):
    reservation = guest_reservation["reservation"]
    token = _create_guest_token(db_session, reservation)
    checkout = client.post(
        "/api/v1/payments/guest/checkout",
        json={"token": token},
    )
    payment_id = checkout.json()["payment_id"]

    response = client.post(
        f"/api/v1/payments/guest/{payment_id}/sandbox/complete",
        json={"token": token, "outcome": "failure"},
    )

    assert checkout.status_code == 201
    assert response.status_code == 200
    assert response.json()["payment_status"] == "Failed"
    db_session.refresh(reservation)
    assert reservation.reservation_status == "Pending"


def test_guest_cannot_checkout_with_expired_or_invalid_token(
    client, db_session, guest_reservation
):
    reservation = guest_reservation["reservation"]
    expired = _create_guest_token(
        db_session,
        reservation,
        expires_at=datetime.now(timezone.utc) - timedelta(minutes=1),
    )

    expired_response = client.post(
        "/api/v1/payments/guest/checkout",
        json={"token": expired},
    )
    invalid_response = client.post(
        "/api/v1/payments/guest/checkout",
        json={"token": "x" * 64},
    )

    assert expired_response.status_code == 404
    assert invalid_response.status_code == 404


def test_guest_token_cannot_complete_another_reservations_payment(
    client, db_session, guest_reservation
):
    reservation = guest_reservation["reservation"]
    token = _create_guest_token(db_session, reservation)
    other_reservation = Reservation(
        reservation_number=f"JR-{uuid.uuid4().hex[:12].upper()}",
        customer_id=reservation.customer_id,
        vehicle_id=reservation.vehicle_id,
        pickup_location_id=reservation.pickup_location_id,
        return_location_id=reservation.return_location_id,
        pickup_datetime=datetime(2037, 5, 10, 10, tzinfo=timezone.utc),
        return_datetime=datetime(2037, 5, 12, 10, tzinfo=timezone.utc),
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
    db_session.add(other_reservation)
    db_session.flush()
    payment = Payment(
        reservation_id=other_reservation.id,
        amount=Decimal("600.00"),
        currency="MAD",
        payment_method="Card",
        payment_provider="Sandbox",
        payment_status="Pending",
    )
    db_session.add(payment)
    db_session.flush()

    response = client.post(
        f"/api/v1/payments/guest/{payment.id}/sandbox/complete",
        json={"token": token, "outcome": "success"},
    )
    assert response.status_code == 404
