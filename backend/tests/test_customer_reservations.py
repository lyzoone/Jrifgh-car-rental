import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token
from app.db.session import engine, get_db
from app.main import app
from app.models import (
    Customer,
    Location,
    PricingRule,
    Reservation,
    ReservationPricingRule,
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
def customer_account(db_session):
    customer = Customer(
        first_name="Reservation",
        last_name="Customer",
        email=f"reservation-{uuid.uuid4().hex}@example.test",
        phone="+212600000001",
    )
    user = User(
        customer=customer,
        email=customer.email,
        password_hash="test-password-hash",
        role="Customer",
    )
    db_session.add_all([customer, user])
    db_session.flush()
    return user


@pytest.fixture
def customer_client(client, customer_account):
    token = create_access_token(subject=str(customer_account.id))
    client.cookies.set("access_token", token)
    return client


@pytest.fixture
def booking_setup(db_session):
    vehicle = Vehicle(
        name="Reservation Test Car",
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
        name="Casablanca Test Office",
        location_type="Office",
        address="Test address",
        city="Casablanca",
        country="Morocco",
        pickup_available=True,
        return_available=True,
        is_active=True,
    )
    db_session.add_all([vehicle, location])
    db_session.flush()
    return {"vehicle": vehicle, "location": location}


def reservation_payload(booking_setup, *, pickup=None, returned=None):
    pickup = pickup or datetime(2030, 5, 10, 10, tzinfo=timezone.utc)
    returned = returned or datetime(2030, 5, 11, 11, tzinfo=timezone.utc)
    return {
        "vehicle_id": str(booking_setup["vehicle"].id),
        "pickup_location_id": str(booking_setup["location"].id),
        "return_location_id": str(booking_setup["location"].id),
        "pickup_datetime": pickup.isoformat(),
        "return_datetime": returned.isoformat(),
        "special_requests": "Child seat requested",
    }


def make_confirmed_reservation(customer, booking_setup, pickup, returned):
    vehicle = booking_setup["vehicle"]
    location = booking_setup["location"]
    return Reservation(
        reservation_number=f"JR-{uuid.uuid4().hex[:12].upper()}",
        customer_id=customer.id,
        vehicle_id=vehicle.id,
        pickup_location_id=location.id,
        return_location_id=location.id,
        pickup_datetime=pickup,
        return_datetime=returned,
        rental_days=2,
        daily_rate=vehicle.daily_rate,
        currency="MAD",
        base_amount=Decimal("500.00"),
        discount_amount=Decimal("0.00"),
        additional_charges=Decimal("0.00"),
        tax_amount=Decimal("0.00"),
        total_price=Decimal("500.00"),
        reservation_status="Confirmed",
    )


def test_customer_can_create_reservation_with_calculated_price(
    customer_client, customer_account, booking_setup, db_session
):
    pickup = datetime(2030, 5, 10, 10, tzinfo=timezone.utc)
    returned = pickup + timedelta(hours=25)

    response = customer_client.post(
        "/api/v1/reservations",
        json=reservation_payload(booking_setup, pickup=pickup, returned=returned),
    )

    assert response.status_code == 201
    data = response.json()
    assert data["customer_id"] == str(customer_account.customer.id)
    assert data["vehicle_id"] == str(booking_setup["vehicle"].id)
    assert data["rental_days"] == 2
    assert data["daily_rate"] == "250.00"
    assert data["currency"] == "MAD"
    assert data["base_amount"] == "500.00"
    assert data["total_price"] == "500.00"
    assert data["reservation_status"] == "Pending"
    assert data["special_requests"] == "Child seat requested"

    history = db_session.scalar(
        select(ReservationStatusHistory).where(
            ReservationStatusHistory.reservation_id == data["id"]
        )
    )
    assert history is not None
    assert history.old_status is None
    assert history.new_status == "Pending"
    assert history.changed_by_user_id == customer_account.id


def test_customer_can_list_only_their_own_reservations(
    customer_client, customer_account, booking_setup, db_session
):
    own = make_confirmed_reservation(
        customer_account.customer,
        booking_setup,
        datetime(2030, 5, 10, 10, tzinfo=timezone.utc),
        datetime(2030, 5, 12, 10, tzinfo=timezone.utc),
    )
    other_customer = Customer(
        first_name="Other",
        last_name="Customer",
        email=f"other-{uuid.uuid4().hex}@example.test",
        phone="+212600000002",
    )
    db_session.add(other_customer)
    db_session.flush()

    other = make_confirmed_reservation(
        other_customer,
        booking_setup,
        datetime(2030, 6, 10, 10, tzinfo=timezone.utc),
        datetime(2030, 6, 12, 10, tzinfo=timezone.utc),
    )
    db_session.add_all([own, other])
    db_session.flush()

    response = customer_client.get("/api/v1/reservations/me")

    assert response.status_code == 200
    returned_ids = {item["id"] for item in response.json()}
    assert str(own.id) in returned_ids
    assert str(other.id) not in returned_ids


def test_customer_cannot_view_another_customers_reservation(
    customer_client, db_session, booking_setup
):
    other_customer = Customer(
        first_name="Another",
        last_name="Customer",
        email=f"another-{uuid.uuid4().hex}@example.test",
        phone="+212600000003",
    )
    db_session.add(other_customer)
    db_session.flush()
    other_reservation = make_confirmed_reservation(
        other_customer,
        booking_setup,
        datetime(2030, 7, 10, 10, tzinfo=timezone.utc),
        datetime(2030, 7, 12, 10, tzinfo=timezone.utc),
    )
    db_session.add(other_reservation)
    db_session.flush()

    response = customer_client.get(
        f"/api/v1/reservations/{other_reservation.id}"
    )

    assert response.status_code == 404


def test_customer_can_view_their_reservation(
    customer_client, customer_account, booking_setup, db_session
):
    reservation = make_confirmed_reservation(
        customer_account.customer,
        booking_setup,
        datetime(2030, 8, 10, 10, tzinfo=timezone.utc),
        datetime(2030, 8, 12, 10, tzinfo=timezone.utc),
    )
    db_session.add(reservation)
    db_session.flush()

    response = customer_client.get(
        f"/api/v1/reservations/{reservation.id}"
    )

    assert response.status_code == 200
    assert response.json()["id"] == str(reservation.id)


def test_customer_can_cancel_pending_reservation(
    customer_client, customer_account, booking_setup, db_session
):
    reservation = Reservation(
        reservation_number=f"JR-{uuid.uuid4().hex[:12].upper()}",
        customer_id=customer_account.customer.id,
        vehicle_id=booking_setup["vehicle"].id,
        pickup_location_id=booking_setup["location"].id,
        return_location_id=booking_setup["location"].id,
        pickup_datetime=datetime(2030, 9, 10, 10, tzinfo=timezone.utc),
        return_datetime=datetime(2030, 9, 12, 10, tzinfo=timezone.utc),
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

    response = customer_client.post(
        f"/api/v1/reservations/{reservation.id}/cancel"
    )

    assert response.status_code == 200
    assert response.json()["reservation_status"] == "Cancelled"
    history = db_session.scalar(
        select(ReservationStatusHistory).where(
            ReservationStatusHistory.reservation_id == reservation.id,
            ReservationStatusHistory.new_status == "Cancelled",
        )
    )
    assert history is not None
    assert history.changed_by_user_id == customer_account.id


def test_customer_cannot_cancel_confirmed_reservation(
    customer_client, customer_account, booking_setup, db_session
):
    reservation = make_confirmed_reservation(
        customer_account.customer,
        booking_setup,
        datetime(2030, 10, 10, 10, tzinfo=timezone.utc),
        datetime(2030, 10, 12, 10, tzinfo=timezone.utc),
    )
    db_session.add(reservation)
    db_session.flush()

    response = customer_client.post(
        f"/api/v1/reservations/{reservation.id}/cancel"
    )

    assert response.status_code == 409


def test_reservation_rejects_vehicle_with_confirmed_overlap(
    customer_client, customer_account, booking_setup, db_session
):
    existing = make_confirmed_reservation(
        customer_account.customer,
        booking_setup,
        datetime(2030, 5, 10, 9, tzinfo=timezone.utc),
        datetime(2030, 5, 12, 11, tzinfo=timezone.utc),
    )
    db_session.add(existing)
    db_session.flush()

    response = customer_client.post(
        "/api/v1/reservations",
        json=reservation_payload(booking_setup),
    )

    assert response.status_code == 409


def test_reservation_rejects_location_without_pickup_permission(
    customer_client, booking_setup
):
    booking_setup["location"].pickup_available = False

    response = customer_client.post(
        "/api/v1/reservations",
        json=reservation_payload(booking_setup),
    )

    assert response.status_code == 422


def test_reservation_creation_requires_customer_authentication(client):
    response = client.post(
        "/api/v1/reservations",
        json={
            "vehicle_id": str(uuid.uuid4()),
            "pickup_location_id": str(uuid.uuid4()),
            "return_location_id": str(uuid.uuid4()),
            "pickup_datetime": "2030-05-10T10:00:00+00:00",
            "return_datetime": "2030-05-11T10:00:00+00:00",
        },
    )

    assert response.status_code == 401


def test_customer_cannot_cancel_another_customers_reservation(
    customer_client, booking_setup, db_session
):
    other_customer = Customer(
        first_name="Different",
        last_name="Owner",
        email=f"different-{uuid.uuid4().hex}@example.test",
        phone="+212600000004",
    )
    db_session.add(other_customer)
    db_session.flush()
    reservation = Reservation(
        reservation_number=f"JR-{uuid.uuid4().hex[:12].upper()}",
        customer_id=other_customer.id,
        vehicle_id=booking_setup["vehicle"].id,
        pickup_location_id=booking_setup["location"].id,
        return_location_id=booking_setup["location"].id,
        pickup_datetime=datetime(2030, 11, 10, 10, tzinfo=timezone.utc),
        return_datetime=datetime(2030, 11, 12, 10, tzinfo=timezone.utc),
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

    response = customer_client.post(
        f"/api/v1/reservations/{reservation.id}/cancel"
    )

    assert response.status_code == 404



def _add_pricing_rule(
    db_session,
    *,
    name,
    rule_type,
    adjustment_type,
    adjustment_value,
    start_date=None,
    end_date=None,
    minimum_rental_days=None,
    maximum_rental_days=None,
    is_active=True,
):
    rule = PricingRule(
        name=name,
        rule_type=rule_type,
        adjustment_type=adjustment_type,
        adjustment_value=Decimal(adjustment_value),
        start_date=start_date,
        end_date=end_date,
        minimum_rental_days=minimum_rental_days,
        maximum_rental_days=maximum_rental_days,
        is_active=is_active,
    )
    db_session.add(rule)
    db_session.flush()
    return rule


def test_seasonal_percentage_rule_adds_to_reservation_price(
    customer_client, booking_setup, db_session
):
    rule = _add_pricing_rule(
        db_session,
        name="Peak Season",
        rule_type="Seasonal",
        adjustment_type="Percentage",
        adjustment_value="10.00",
        start_date=datetime(2030, 5, 10).date(),
        end_date=datetime(2030, 5, 10).date(),
    )

    response = customer_client.post(
        "/api/v1/reservations",
        json=reservation_payload(booking_setup),
    )

    assert response.status_code == 201
    data = response.json()
    assert data["base_amount"] == "250.00"
    assert data["additional_charges"] == "25.00"
    assert data["discount_amount"] == "0.00"
    assert data["total_price"] == "275.00"

    applied = db_session.scalar(
        select(ReservationPricingRule).where(
            ReservationPricingRule.pricing_rule_id == rule.id
        )
    )
    assert applied is not None
    assert applied.applied_value == Decimal("25.00")
    assert applied.rule_name_snapshot == "Peak Season"


def test_duration_discount_fixed_amount_reduces_reservation_price(
    customer_client, booking_setup, db_session
):
    _add_pricing_rule(
        db_session,
        name="Long Rental Discount",
        rule_type="Duration Discount",
        adjustment_type="Fixed Amount",
        adjustment_value="30.00",
        minimum_rental_days=1,
    )

    response = customer_client.post(
        "/api/v1/reservations",
        json=reservation_payload(booking_setup),
    )

    assert response.status_code == 201
    data = response.json()
    assert data["discount_amount"] == "30.00"
    assert data["additional_charges"] == "0.00"
    assert data["total_price"] == "220.00"


def test_duration_discount_cannot_exceed_base_price(
    customer_client, booking_setup, db_session
):
    _add_pricing_rule(
        db_session,
        name="Large Fixed Discount",
        rule_type="Duration Discount",
        adjustment_type="Fixed Amount",
        adjustment_value="500.00",
    )
    _add_pricing_rule(
        db_session,
        name="Second Discount",
        rule_type="Duration Discount",
        adjustment_type="Fixed Amount",
        adjustment_value="100.00",
    )

    response = customer_client.post(
        "/api/v1/reservations",
        json=reservation_payload(booking_setup),
    )

    assert response.status_code == 201
    data = response.json()
    assert data["discount_amount"] == data["base_amount"]
    assert data["total_price"] == "0.00"


def test_inactive_or_nonmatching_pricing_rules_are_ignored(
    customer_client, booking_setup, db_session
):
    _add_pricing_rule(
        db_session,
        name="Inactive Charge",
        rule_type="Additional Charge",
        adjustment_type="Fixed Amount",
        adjustment_value="50.00",
        is_active=False,
    )
    _add_pricing_rule(
        db_session,
        name="Future Charge",
        rule_type="Additional Charge",
        adjustment_type="Fixed Amount",
        adjustment_value="75.00",
        start_date=datetime(2031, 1, 1).date(),
    )
    _add_pricing_rule(
        db_session,
        name="Minimum Rental Not Met",
        rule_type="Duration Discount",
        adjustment_type="Fixed Amount",
        adjustment_value="20.00",
        minimum_rental_days=3,
    )

    response = customer_client.post(
        "/api/v1/reservations",
        json=reservation_payload(booking_setup),
    )

    assert response.status_code == 201
    data = response.json()
    assert data["discount_amount"] == "0.00"
    assert data["additional_charges"] == "0.00"
    assert data["total_price"] == data["base_amount"]


def test_additional_charge_fixed_amount_is_applied_once(
    customer_client, booking_setup, db_session
):
    _add_pricing_rule(
        db_session,
        name="Airport Delivery",
        rule_type="Additional Charge",
        adjustment_type="Fixed Amount",
        adjustment_value="40.00",
    )

    response = customer_client.post(
        "/api/v1/reservations",
        json=reservation_payload(booking_setup),
    )

    assert response.status_code == 201
    data = response.json()
    assert data["additional_charges"] == "40.00"
    assert data["total_price"] == "290.00"
