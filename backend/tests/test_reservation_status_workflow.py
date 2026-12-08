import uuid
from datetime import datetime, timezone
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import create_access_token
from app.db.session import engine
from app.main import app
from app.models import (
    Customer,
    Location,
    Payment,
    Reservation,
    ReservationStatusHistory,
    User,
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
def setup_records(db_session):
    customer = Customer(
        first_name="Status",
        last_name="Customer",
        email=f"status-{uuid.uuid4().hex}@example.com",
        phone="+212600000001",
    )
    customer_user = User(
        customer=customer,
        email=customer.email,
        password_hash="test-password-hash",
        role="Customer",
    )
    admin = User(
        email=f"admin-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Admin",
    )
    vehicle = Vehicle(
        name="Status Test Car",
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
    location = Location(
        name="Status Test Office",
        location_type="Office",
        address="Test address",
        city="Casablanca",
        country="Morocco",
        pickup_available=True,
        return_available=True,
        is_active=True,
    )
    db_session.add_all([customer, customer_user, admin, vehicle, location])
    db_session.flush()
    return {
        "customer": customer,
        "customer_user": customer_user,
        "admin": admin,
        "vehicle": vehicle,
        "location": location,
    }


def authenticate(client, user):
    client.cookies.set(
        "access_token",
        create_access_token(subject=str(user.id)),
    )


def make_reservation(db_session, setup_records, status="Pending"):
    reservation = Reservation(
        reservation_number=f"JR-{uuid.uuid4().hex[:12].upper()}",
        customer_id=setup_records["customer"].id,
        vehicle_id=setup_records["vehicle"].id,
        pickup_location_id=setup_records["location"].id,
        return_location_id=setup_records["location"].id,
        pickup_datetime=datetime(2035, 5, 10, 10, tzinfo=timezone.utc),
        return_datetime=datetime(2035, 5, 12, 10, tzinfo=timezone.utc),
        rental_days=2,
        daily_rate=Decimal("250.00"),
        currency="MAD",
        base_amount=Decimal("500.00"),
        discount_amount=Decimal("0.00"),
        additional_charges=Decimal("0.00"),
        tax_amount=Decimal("0.00"),
        total_price=Decimal("500.00"),
        reservation_status=status,
    )
    db_session.add(reservation)
    db_session.flush()
    return reservation


def test_admin_can_confirm_pending_reservation_and_history_is_recorded(
    client, db_session, setup_records
):
    reservation = make_reservation(db_session, setup_records)
    db_session.add(
        Payment(
            reservation_id=reservation.id,
            amount=reservation.total_price,
            currency=reservation.currency,
            payment_method="Card",
            payment_provider="sandbox",
            payment_status="Paid",
        )
    )
    db_session.flush()
    authenticate(client, setup_records["admin"])

    response = client.patch(
        f"/api/v1/admin/reservations/{reservation.id}/status",
        json={
            "reservation_status": "Confirmed",
            "change_reason": "Payment verified.",
        },
    )

    assert response.status_code == 200
    assert response.json()["reservation_status"] == "Confirmed"
    history = db_session.scalar(
        select(ReservationStatusHistory).where(
            ReservationStatusHistory.reservation_id == reservation.id,
            ReservationStatusHistory.new_status == "Confirmed",
        )
    )
    assert history is not None
    assert history.old_status == "Pending"
    assert history.changed_by_user_id == setup_records["admin"].id
    assert history.change_reason == "Payment verified."



def test_admin_cannot_confirm_reservation_without_full_paid_payment(
    client, db_session, setup_records
):
    reservation = make_reservation(db_session, setup_records)
    authenticate(client, setup_records["admin"])

    response = client.patch(
        f"/api/v1/admin/reservations/{reservation.id}/status",
        json={"reservation_status": "Confirmed"},
    )

    assert response.status_code == 409
    assert "full payment" in response.json()["detail"].lower()
    assert reservation.reservation_status == "Pending"


def test_admin_cannot_confirm_reservation_with_partial_payment(
    client, db_session, setup_records
):
    reservation = make_reservation(db_session, setup_records)
    db_session.add(
        Payment(
            reservation_id=reservation.id,
            amount=Decimal("250.00"),
            currency=reservation.currency,
            payment_method="Card",
            payment_provider="sandbox",
            payment_status="Paid",
        )
    )
    db_session.flush()
    authenticate(client, setup_records["admin"])

    response = client.patch(
        f"/api/v1/admin/reservations/{reservation.id}/status",
        json={"reservation_status": "Confirmed"},
    )

    assert response.status_code == 409
    assert reservation.reservation_status == "Pending"

def test_admin_can_complete_confirmed_reservation(
    client, db_session, setup_records
):
    reservation = make_reservation(db_session, setup_records, "Confirmed")
    authenticate(client, setup_records["admin"])

    response = client.patch(
        f"/api/v1/admin/reservations/{reservation.id}/status",
        json={"reservation_status": "Completed"},
    )

    assert response.status_code == 200
    assert response.json()["reservation_status"] == "Completed"


def test_admin_cannot_reopen_cancelled_reservation(
    client, db_session, setup_records
):
    reservation = make_reservation(db_session, setup_records, "Cancelled")
    authenticate(client, setup_records["admin"])

    response = client.patch(
        f"/api/v1/admin/reservations/{reservation.id}/status",
        json={"reservation_status": "Confirmed"},
    )

    assert response.status_code == 409
    assert reservation.reservation_status == "Cancelled"


def test_admin_cannot_skip_pending_to_completed(
    client, db_session, setup_records
):
    reservation = make_reservation(db_session, setup_records)
    authenticate(client, setup_records["admin"])

    response = client.patch(
        f"/api/v1/admin/reservations/{reservation.id}/status",
        json={"reservation_status": "Completed"},
    )

    assert response.status_code == 409
    assert reservation.reservation_status == "Pending"


def test_admin_cannot_update_missing_reservation(client, setup_records):
    authenticate(client, setup_records["admin"])

    response = client.patch(
        f"/api/v1/admin/reservations/{uuid.uuid4()}/status",
        json={"reservation_status": "Confirmed"},
    )

    assert response.status_code == 404


def test_customer_can_view_only_their_reservation_status_history(
    client, db_session, setup_records
):
    reservation = make_reservation(db_session, setup_records)
    db_session.add(
        ReservationStatusHistory(
            reservation_id=reservation.id,
            old_status=None,
            new_status="Pending",
            changed_by_user_id=setup_records["customer_user"].id,
            change_reason="Reservation created.",
        )
    )
    db_session.flush()
    authenticate(client, setup_records["customer_user"])

    response = client.get(
        f"/api/v1/reservations/{reservation.id}/status-history"
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["new_status"] == "Pending"


def test_customer_cannot_view_another_customers_status_history(
    client, db_session, setup_records
):
    other_customer = Customer(
        first_name="Other",
        last_name="Customer",
        email=f"other-{uuid.uuid4().hex}@example.com",
        phone="+212600000002",
    )
    db_session.add(other_customer)
    db_session.flush()
    reservation = make_reservation(db_session, setup_records)
    reservation.customer_id = other_customer.id
    db_session.flush()
    authenticate(client, setup_records["customer_user"])

    response = client.get(
        f"/api/v1/reservations/{reservation.id}/status-history"
    )

    assert response.status_code == 404


def test_customer_cannot_change_reservation_status_directly(
    client, db_session, setup_records
):
    reservation = make_reservation(db_session, setup_records)
    authenticate(client, setup_records["customer_user"])

    response = client.patch(
        f"/api/v1/admin/reservations/{reservation.id}/status",
        json={"reservation_status": "Confirmed"},
    )

    assert response.status_code == 403
