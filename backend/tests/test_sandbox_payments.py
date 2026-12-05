import uuid
from datetime import datetime, timezone
from decimal import Decimal
from types import SimpleNamespace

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
def payment_setup(db_session):
    customer = Customer(
        first_name="Sandbox",
        last_name="Customer",
        email=f"sandbox-{uuid.uuid4().hex}@example.test",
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
        email=f"other-sandbox-{uuid.uuid4().hex}@example.test",
        phone="+212600000002",
    )
    other_user = User(
        customer=other_customer,
        email=other_customer.email,
        password_hash="test-password-hash",
        role="Customer",
    )
    admin = User(
        email=f"sandbox-admin-{uuid.uuid4().hex}@example.test",
        password_hash="test-password-hash",
        role="Admin",
    )
    vehicle = Vehicle(
        name="Sandbox Test Car",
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
        name="Sandbox Test Office",
        location_type="Office",
        address="Test address",
        city="Casablanca",
        country="Morocco",
        pickup_available=True,
        return_available=True,
        is_active=True,
    )
    db_session.add_all([
        customer, user, other_customer, other_user, admin, vehicle, location
    ])
    db_session.flush()

    def make_reservation(owner):
        reservation = Reservation(
            reservation_number=f"JR-{uuid.uuid4().hex[:12].upper()}",
            customer_id=owner.id,
            vehicle_id=vehicle.id,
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

    own_reservation = make_reservation(customer)
    other_reservation = make_reservation(other_customer)
    return {
        "user": user,
        "other_user": other_user,
        "admin": admin,
        "reservation": own_reservation,
        "other_reservation": other_reservation,
    }


def authenticate(client, user):
    client.cookies.set(
        "access_token",
        create_access_token(subject=str(user.id)),
    )


def start_checkout(client, reservation):
    return client.post(
        "/api/v1/payments/checkout",
        json={"reservation_id": str(reservation.id)},
    )


def test_customer_can_start_sandbox_checkout_with_server_amount(
    client, payment_setup, db_session
):
    authenticate(client, payment_setup["user"])

    response = start_checkout(client, payment_setup["reservation"])

    assert response.status_code == 201
    data = response.json()
    assert data["amount"] == "500.00"
    assert data["currency"] == "MAD"
    assert data["payment_provider"] == "Sandbox"
    assert data["payment_status"] == "Pending"
    assert data["mode"] == "sandbox"
    assert data["sandbox_completion_path"].endswith("/sandbox/complete")

    payment = db_session.get(Payment, data["payment_id"])
    assert payment is not None
    assert payment.amount == Decimal("500.00")
    assert payment.payment_status == "Pending"


def test_checkout_reuses_existing_pending_sandbox_payment(
    client, payment_setup, db_session
):
    authenticate(client, payment_setup["user"])

    first = start_checkout(client, payment_setup["reservation"])
    second = start_checkout(client, payment_setup["reservation"])

    assert first.status_code == 201
    assert second.status_code == 201
    assert first.json()["payment_id"] == second.json()["payment_id"]
    payments = db_session.scalars(
        select(Payment).where(
            Payment.reservation_id == payment_setup["reservation"].id
        )
    ).all()
    assert len(payments) == 1


def test_customer_cannot_start_checkout_for_another_customer(
    client, payment_setup
):
    authenticate(client, payment_setup["user"])

    response = start_checkout(client, payment_setup["other_reservation"])

    assert response.status_code == 404


def test_checkout_rejects_client_supplied_amount(
    client, payment_setup
):
    authenticate(client, payment_setup["user"])

    response = client.post(
        "/api/v1/payments/checkout",
        json={
            "reservation_id": str(payment_setup["reservation"].id),
            "amount": "1.00",
        },
    )

    assert response.status_code == 422


def test_sandbox_success_marks_payment_paid_and_confirms_reservation(
    client, payment_setup, db_session
):
    authenticate(client, payment_setup["user"])
    checkout = start_checkout(client, payment_setup["reservation"])
    payment_id = checkout.json()["payment_id"]

    response = client.post(
        f"/api/v1/payments/{payment_id}/sandbox/complete",
        json={"outcome": "success"},
    )

    assert response.status_code == 200
    assert response.json()["payment_status"] == "Paid"
    assert response.json()["transaction_reference"].startswith("sandbox_")
    assert response.json()["paid_at"] is not None
    db_session.refresh(payment_setup["reservation"])
    assert payment_setup["reservation"].reservation_status == "Confirmed"

    history = db_session.scalar(
        select(ReservationStatusHistory).where(
            ReservationStatusHistory.reservation_id
            == payment_setup["reservation"].id,
            ReservationStatusHistory.new_status == "Confirmed",
        )
    )
    assert history is not None
    assert history.change_reason == "Sandbox payment simulated successfully."


def test_sandbox_success_rejects_vehicle_already_confirmed_for_overlap(
    client, payment_setup, db_session
):
    authenticate(client, payment_setup["user"])
    checkout = start_checkout(client, payment_setup["reservation"])
    payment_id = checkout.json()["payment_id"]

    # Simulate another customer confirming the same vehicle and time first.
    payment_setup["other_reservation"].reservation_status = "Confirmed"
    db_session.flush()

    response = client.post(
        f"/api/v1/payments/{payment_id}/sandbox/complete",
        json={"outcome": "success"},
    )

    assert response.status_code == 409
    assert "overlapping reservation" in response.json()["detail"]
    db_session.refresh(payment_setup["reservation"])
    assert payment_setup["reservation"].reservation_status == "Pending"
    payment = db_session.get(Payment, payment_id)
    assert payment.payment_status == "Pending"


def test_sandbox_failure_does_not_confirm_reservation(
    client, payment_setup, db_session
):
    authenticate(client, payment_setup["user"])
    checkout = start_checkout(client, payment_setup["reservation"])
    payment_id = checkout.json()["payment_id"]

    response = client.post(
        f"/api/v1/payments/{payment_id}/sandbox/complete",
        json={"outcome": "failure"},
    )

    assert response.status_code == 200
    assert response.json()["payment_status"] == "Failed"
    db_session.refresh(payment_setup["reservation"])
    assert payment_setup["reservation"].reservation_status == "Pending"


def test_customer_cannot_complete_another_customers_payment(
    client, payment_setup, db_session
):
    payment = Payment(
        reservation_id=payment_setup["reservation"].id,
        amount=Decimal("500.00"),
        currency="MAD",
        payment_method="Card",
        payment_provider="Sandbox",
        payment_status="Pending",
    )
    db_session.add(payment)
    db_session.flush()
    authenticate(client, payment_setup["other_user"])

    response = client.post(
        f"/api/v1/payments/{payment.id}/sandbox/complete",
        json={"outcome": "success"},
    )

    assert response.status_code == 404


def test_sandbox_completion_is_idempotent(
    client, payment_setup, db_session
):
    authenticate(client, payment_setup["user"])
    checkout = start_checkout(client, payment_setup["reservation"])
    payment_id = checkout.json()["payment_id"]
    path = f"/api/v1/payments/{payment_id}/sandbox/complete"

    first = client.post(path, json={"outcome": "success"})
    second = client.post(path, json={"outcome": "success"})

    assert first.status_code == 200
    assert second.status_code == 200
    assert second.json()["payment_status"] == "Paid"
    histories = db_session.scalars(
        select(ReservationStatusHistory).where(
            ReservationStatusHistory.reservation_id
            == payment_setup["reservation"].id,
            ReservationStatusHistory.new_status == "Confirmed",
        )
    ).all()
    assert len(histories) == 1


def test_sandbox_routes_are_disabled_in_production(
    client, payment_setup, monkeypatch
):
    from app.api.routes import payments as payments_route

    monkeypatch.setattr(
        payments_route,
        "get_settings",
        lambda: SimpleNamespace(environment="production"),
    )
    authenticate(client, payment_setup["user"])

    response = start_checkout(client, payment_setup["reservation"])

    assert response.status_code == 404


def test_checkout_requires_authentication(client, payment_setup):
    response = start_checkout(client, payment_setup["reservation"])
    assert response.status_code == 401


def test_admin_cannot_start_customer_checkout(
    client, payment_setup
):
    authenticate(client, payment_setup["admin"])

    response = start_checkout(client, payment_setup["reservation"])

    assert response.status_code == 403



def test_customer_can_retry_checkout_after_failed_sandbox_payment(
    client, payment_setup, db_session
):
    authenticate(client, payment_setup["user"])
    first_checkout = start_checkout(client, payment_setup["reservation"])
    first_payment_id = first_checkout.json()["payment_id"]

    failed = client.post(
        f"/api/v1/payments/{first_payment_id}/sandbox/complete",
        json={"outcome": "failure"},
    )
    retry_checkout = start_checkout(client, payment_setup["reservation"])

    assert failed.status_code == 200
    assert failed.json()["payment_status"] == "Failed"
    assert retry_checkout.status_code == 201
    assert retry_checkout.json()["payment_id"] != first_payment_id
    assert retry_checkout.json()["payment_status"] == "Pending"

    first_payment = db_session.get(Payment, first_payment_id)
    retry_payment = db_session.get(Payment, retry_checkout.json()["payment_id"])
    payments = db_session.scalars(
        select(Payment).where(
            Payment.reservation_id == payment_setup["reservation"].id
        )
    ).all()

    assert len(payments) == 2
    assert first_payment.payment_status == "Failed"
    assert retry_payment.payment_status == "Pending"


def test_customer_cannot_create_another_checkout_after_successful_payment(
    client, payment_setup, db_session
):
    authenticate(client, payment_setup["user"])
    checkout = start_checkout(client, payment_setup["reservation"])
    payment_id = checkout.json()["payment_id"]

    completed = client.post(
        f"/api/v1/payments/{payment_id}/sandbox/complete",
        json={"outcome": "success"},
    )
    second_checkout = start_checkout(client, payment_setup["reservation"])

    assert completed.status_code == 200
    assert completed.json()["payment_status"] == "Paid"
    assert second_checkout.status_code == 409

    payments = db_session.scalars(
        select(Payment).where(
            Payment.reservation_id == payment_setup["reservation"].id
        )
    ).all()
    assert len(payments) == 1


def test_checkout_fails_closed_when_live_mode_has_no_provider(
    client, payment_setup, monkeypatch
):
    from app.api.routes import payments as payments_route

    monkeypatch.setattr(
        payments_route,
        "get_settings",
        lambda: SimpleNamespace(
            environment="development",
            payment_mode="live",
        ),
    )
    authenticate(client, payment_setup["user"])

    response = start_checkout(client, payment_setup["reservation"])

    assert response.status_code == 503
    assert "Live payment processing is not configured" in response.json()["detail"]


def test_sandbox_completion_is_disabled_when_live_mode_is_selected(
    client, payment_setup, db_session, monkeypatch
):
    from app.api.routes import payments as payments_route

    payment = Payment(
        reservation_id=payment_setup["reservation"].id,
        amount=Decimal("500.00"),
        currency="MAD",
        payment_method="Card",
        payment_provider="Sandbox",
        payment_status="Pending",
    )
    db_session.add(payment)
    db_session.flush()
    monkeypatch.setattr(
        payments_route,
        "get_settings",
        lambda: SimpleNamespace(
            environment="development",
            payment_mode="live",
        ),
    )
    authenticate(client, payment_setup["user"])

    response = client.post(
        f"/api/v1/payments/{payment.id}/sandbox/complete",
        json={"outcome": "success"},
    )

    assert response.status_code == 404

