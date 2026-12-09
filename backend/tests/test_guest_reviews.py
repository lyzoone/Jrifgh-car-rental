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
    Customer, GuestReviewAccess, Location, Reservation, Review, Vehicle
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
def completed_guest(db_session):
    customer = Customer(
        first_name="Guest",
        last_name="Reviewer",
        email=f"guest-{uuid.uuid4().hex}@example.test",
        phone="+212600000010",
    )
    vehicle = Vehicle(
        name="Guest Review Test Car",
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
        name="Review Test Airport",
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
        reservation_status="Completed",
    )
    db_session.add(reservation)
    db_session.flush()
    return reservation


def add_review_token(db_session, reservation, *, expired=False):
    token = "review-" + uuid.uuid4().hex + uuid.uuid4().hex
    expires = datetime.now(timezone.utc) + timedelta(days=90)
    if expired:
        expires = datetime.now(timezone.utc) - timedelta(days=1)

    db_session.add(GuestReviewAccess(
        reservation_id=reservation.id,
        token_hash=hashlib.sha256(token.encode()).hexdigest(),
        expires_at=expires,
    ))
    db_session.flush()
    return token


def test_guest_can_submit_one_pending_review(client, db_session, completed_guest):
    token = add_review_token(db_session, completed_guest)

    response = client.post("/api/v1/reviews/guest", json={
        "token": token,
        "rating": 5,
        "comment": "Excellent service and a very comfortable car.",
    })

    assert response.status_code == 201
    assert response.json()["review_status"] == "Pending"
    assert response.json()["rating"] == 5

    review = db_session.query(Review).filter_by(
        reservation_id=completed_guest.id
    ).one()
    assert review.review_status == "Pending"

    retry = client.post("/api/v1/reviews/guest", json={
        "token": token,
        "rating": 4,
        "comment": "Trying to submit a second review.",
    })
    assert retry.status_code == 400


def test_guest_review_rejects_expired_token(client, db_session, completed_guest):
    token = add_review_token(db_session, completed_guest, expired=True)

    response = client.post("/api/v1/reviews/guest", json={
        "token": token,
        "rating": 5,
        "comment": "This link should no longer be accepted.",
    })

    assert response.status_code == 400


def test_guest_review_rejects_invalid_token(client, completed_guest):
    response = client.post("/api/v1/reviews/guest", json={
        "token": "invalid-" + uuid.uuid4().hex,
        "rating": 5,
        "comment": "This token does not belong to a reservation.",
    })

    assert response.status_code == 400


def test_guest_review_requires_completed_reservation(
    client, db_session, completed_guest
):
    completed_guest.reservation_status = "Pending"
    token = add_review_token(db_session, completed_guest)

    response = client.post("/api/v1/reviews/guest", json={
        "token": token,
        "rating": 5,
        "comment": "This reservation is not completed yet.",
    })

    assert response.status_code == 400
