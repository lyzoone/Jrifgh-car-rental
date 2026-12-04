import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import create_access_token
from app.db.session import engine
from app.main import app
from app.models import Customer, Location, Payment, Refund, Reservation, User, Vehicle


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
def dashboard_records(db_session):
    customer = Customer(
        first_name="Test",
        last_name="Customer",
        email=f"customer-{uuid.uuid4().hex}@example.com",
        phone="+212600000000",
    )
    vehicle = Vehicle(
        name="Dacia Logan",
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
        name="Casablanca Office",
        location_type="Office",
        address="Test address",
        city="Casablanca",
        country="Morocco",
    )
    db_session.add_all([customer, vehicle, location])
    db_session.flush()

    now = datetime.now(timezone.utc)
    reservation = Reservation(
        reservation_number=f"JR-{uuid.uuid4().hex[:12].upper()}",
        customer_id=customer.id,
        vehicle_id=vehicle.id,
        pickup_location_id=location.id,
        return_location_id=location.id,
        pickup_datetime=now + timedelta(days=2),
        return_datetime=now + timedelta(days=4),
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

    paid_payment = Payment(
        reservation_id=reservation.id,
        amount=Decimal("500.00"),
        currency="MAD",
        payment_method="Card",
        payment_provider="Test",
        payment_status="Paid",
        paid_at=now,
    )
    pending_payment = Payment(
        reservation_id=reservation.id,
        amount=Decimal("100.00"),
        currency="MAD",
        payment_method="Card",
        payment_provider="Test",
        payment_status="Pending",
    )
    db_session.add_all([paid_payment, pending_payment])
    db_session.flush()

    refund = Refund(
        payment_id=paid_payment.id,
        amount=Decimal("125.00"),
        currency="MAD",
        refund_status="Succeeded",
    )
    db_session.add(refund)
    db_session.flush()

    return reservation


def test_admin_can_view_dashboard_summary(admin_client, dashboard_records, db_session):
    response = admin_client.get("/api/v1/admin/dashboard/summary")

    assert response.status_code == 200
    data = response.json()
    assert data["total_vehicles"] >= 1
    assert data["total_customers"] >= 1
    assert data["total_reservations"] >= 1
    assert data["total_payments"] >= 2
    assert data["pending_reservations"] >= 1
    assert data["reservation_status_counts"]["Pending"] >= 1
    assert data["vehicle_status_counts"]["Available"] >= 1
    mad_revenue = next(
        item["amount"] for item in data["revenue_by_currency"]
        if item["currency"] == "MAD"
    )
    collected_mad = db_session.scalar(
        select(func.sum(Payment.amount)).where(
            Payment.currency == "MAD",
            Payment.payment_status.in_(
                ["Paid", "Partially Paid", "Partially Refunded", "Refunded"]
            ),
        )
    ) or Decimal("0.00")
    refunded_mad = db_session.scalar(
        select(func.sum(Refund.amount)).where(
            Refund.currency == "MAD",
            Refund.refund_status == "Succeeded",
        )
    ) or Decimal("0.00")
    assert Decimal(mad_revenue) == collected_mad - refunded_mad
    assert 1 <= len(data["recent_reservations"]) <= 5


def test_dashboard_summary_matches_existing_database_totals(admin_client, db_session):
    response = admin_client.get("/api/v1/admin/dashboard/summary")

    assert response.status_code == 200
    data = response.json()
    assert data["total_vehicles"] == db_session.scalar(
        select(func.count()).select_from(Vehicle)
    )
    assert data["total_customers"] == db_session.scalar(
        select(func.count()).select_from(Customer)
    )
    assert data["total_reservations"] == db_session.scalar(
        select(func.count()).select_from(Reservation)
    )
    assert data["total_payments"] == db_session.scalar(
        select(func.count()).select_from(Payment)
    )


def test_customer_role_cannot_view_dashboard_summary(client, db_session):
    customer_user = User(
        email=f"customer-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Customer",
    )
    db_session.add(customer_user)
    db_session.flush()
    token = create_access_token(subject=str(customer_user.id))
    client.cookies.set("access_token", token)

    response = client.get("/api/v1/admin/dashboard/summary")

    assert response.status_code == 403


def test_unauthenticated_user_cannot_view_dashboard_summary(client):
    response = client.get("/api/v1/admin/dashboard/summary")

    assert response.status_code == 401
