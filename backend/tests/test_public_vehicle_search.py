import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.db.session import get_db, engine
from app.main import app
from app.models import Customer, Location, Reservation, Vehicle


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


def make_vehicle(
    name: str,
    *,
    category: str = "Economy",
    brand: str = "Dacia",
    daily_rate: str = "250.00",
    transmission: str = "Manual",
    fuel_type: str = "Petrol",
    seats: int = 5,
    availability_status: str = "Available",
) -> Vehicle:
    return Vehicle(
        name=name,
        brand=brand,
        model=name,
        category=category,
        daily_rate=Decimal(daily_rate),
        transmission=transmission,
        fuel_type=fuel_type,
        seats=seats,
        luggage_capacity=3,
        availability_status=availability_status,
    )


def make_confirmed_reservation(
    customer: Customer,
    vehicle: Vehicle,
    location: Location,
    pickup: datetime,
    returned: datetime,
) -> Reservation:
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
        base_amount=vehicle.daily_rate * 2,
        discount_amount=Decimal("0.00"),
        additional_charges=Decimal("0.00"),
        tax_amount=Decimal("0.00"),
        total_price=vehicle.daily_rate * 2,
        reservation_status="Confirmed",
    )


def test_public_search_filters_vehicles_by_attributes_and_price(client, db_session):
    matching = make_vehicle("Dacia Logan", daily_rate="250.00")
    expensive = make_vehicle("Dacia Duster", category="SUV", daily_rate="450.00")
    automatic = make_vehicle(
        "Peugeot 208",
        brand="Peugeot",
        daily_rate="300.00",
        transmission="Automatic",
    )
    maintenance = make_vehicle(
        "Renault Clio",
        availability_status="Maintenance",
    )
    db_session.add_all([matching, expensive, automatic, maintenance])
    db_session.flush()

    response = client.get(
        "/api/v1/vehicles/search",
        params={
            "category": "economy",
            "brand": "dacia",
            "transmission": "manual",
            "fuel_type": "petrol",
            "seats": 5,
            "min_daily_rate": "200",
            "max_daily_rate": "300",
        },
    )

    assert response.status_code == 200
    results = response.json()
    assert [item["id"] for item in results] == [str(matching.id)]


def test_date_search_excludes_confirmed_overlaps_and_maintenance_but_allows_back_to_back(
    client, db_session
):
    customer = Customer(
        first_name="Search",
        last_name="Test",
        email=f"{uuid.uuid4().hex}@example.test",
        phone="+212600000000",
    )
    location = Location(
        name="Test Office",
        location_type="Office",
        address="Test address",
        city="Casablanca",
        country="Morocco",
    )
    overlapping = make_vehicle("Overlapping Vehicle")
    back_to_back = make_vehicle("Back-to-back Vehicle")
    available = make_vehicle("Available Vehicle")
    maintenance = make_vehicle(
        "Maintenance Vehicle",
        availability_status="Maintenance",
    )
    db_session.add_all(
        [customer, location, overlapping, back_to_back, available, maintenance]
    )
    db_session.flush()

    requested_pickup = datetime(2030, 5, 10, 10, tzinfo=timezone.utc)
    requested_return = datetime(2030, 5, 12, 10, tzinfo=timezone.utc)
    db_session.add_all(
        [
            make_confirmed_reservation(
                customer,
                overlapping,
                location,
                requested_pickup - timedelta(hours=1),
                requested_return + timedelta(hours=1),
            ),
            make_confirmed_reservation(
                customer,
                back_to_back,
                location,
                requested_pickup - timedelta(days=2),
                requested_pickup,
            ),
        ]
    )
    db_session.flush()

    response = client.get(
        "/api/v1/vehicles/search",
        params={
            "pickup_datetime": requested_pickup.isoformat(),
            "return_datetime": requested_return.isoformat(),
        },
    )

    assert response.status_code == 200
    returned_ids = {item["id"] for item in response.json()}
    assert str(overlapping.id) not in returned_ids
    assert str(maintenance.id) not in returned_ids
    assert str(back_to_back.id) in returned_ids
    assert str(available.id) in returned_ids


def test_date_search_requires_both_pickup_and_return_datetimes(client):
    response = client.get(
        "/api/v1/vehicles/search",
        params={"pickup_datetime": "2030-05-10T10:00:00+00:00"},
    )

    assert response.status_code == 422


def test_date_search_rejects_return_before_pickup(client):
    response = client.get(
        "/api/v1/vehicles/search",
        params={
            "pickup_datetime": "2030-05-12T10:00:00+00:00",
            "return_datetime": "2030-05-10T10:00:00+00:00",
        },
    )

    assert response.status_code == 422


def test_date_search_requires_timezone_aware_datetimes(client):
    response = client.get(
        "/api/v1/vehicles/search",
        params={
            "pickup_datetime": "2030-05-10T10:00:00",
            "return_datetime": "2030-05-12T10:00:00",
        },
    )

    assert response.status_code == 422


def test_search_rejects_maximum_daily_rate_below_minimum(client):
    response = client.get(
        "/api/v1/vehicles/search",
        params={"min_daily_rate": "300", "max_daily_rate": "200"},
    )

    assert response.status_code == 422
