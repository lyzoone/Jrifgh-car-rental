import uuid
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import create_access_token
from app.db.session import engine
from app.main import app
from app.models import User, Vehicle, VehiclePhoto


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
    client.cookies.set("access_token", create_access_token(subject=str(admin.id)))
    return client


@pytest.fixture
def vehicle(db_session):
    record = Vehicle(
        name="Dacia Logan",
        brand="Dacia",
        model="Logan",
        category="Economy",
        year=2024,
        daily_rate=Decimal("250.00"),
        transmission="Manual",
        fuel_type="Petrol",
        seats=5,
        luggage_capacity=3,
        availability_status="Available",
    )
    db_session.add(record)
    db_session.flush()
    return record


def photo_payload(vehicle_id, **overrides):
    payload = {
        "vehicle_id": str(vehicle_id),
        "image_url": "https://images.example.com/dacia-logan-front.jpg",
        "alt_text": "Dacia Logan front view",
        "display_order": 0,
        "is_primary": True,
    }
    payload.update(overrides)
    return payload


def test_admin_can_add_vehicle_photo(admin_client, vehicle):
    response = admin_client.post(
        f"/api/v1/admin/vehicles/{vehicle.id}/photos",
        json=photo_payload(vehicle.id),
    )
    assert response.status_code == 201
    assert response.json()["vehicle_id"] == str(vehicle.id)
    assert response.json()["is_primary"] is True


def test_admin_can_list_vehicle_photos_in_display_order(admin_client, db_session, vehicle):
    second = VehiclePhoto(
        vehicle_id=vehicle.id,
        image_url="https://images.example.com/rear.jpg",
        display_order=2,
        is_primary=False,
    )
    first = VehiclePhoto(
        vehicle_id=vehicle.id,
        image_url="https://images.example.com/front.jpg",
        display_order=1,
        is_primary=True,
    )
    db_session.add_all([second, first])
    db_session.flush()

    response = admin_client.get(f"/api/v1/admin/vehicles/{vehicle.id}/photos")
    assert response.status_code == 200
    assert [item["display_order"] for item in response.json()] == [1, 2]


def test_setting_new_primary_photo_clears_previous_primary(admin_client, db_session, vehicle):
    old = VehiclePhoto(
        vehicle_id=vehicle.id,
        image_url="https://images.example.com/old.jpg",
        is_primary=True,
    )
    db_session.add(old)
    db_session.flush()

    response = admin_client.post(
        f"/api/v1/admin/vehicles/{vehicle.id}/photos",
        json=photo_payload(vehicle.id, image_url="https://images.example.com/new.jpg"),
    )
    assert response.status_code == 201
    assert response.json()["is_primary"] is True
    db_session.refresh(old)
    assert old.is_primary is False


def test_admin_can_update_vehicle_photo(admin_client, db_session, vehicle):
    photo = VehiclePhoto(
        vehicle_id=vehicle.id,
        image_url="https://images.example.com/old.jpg",
        is_primary=True,
    )
    db_session.add(photo)
    db_session.flush()

    response = admin_client.patch(
        f"/api/v1/admin/vehicle-photos/{photo.id}",
        json={"alt_text": "Updated side view", "display_order": 3},
    )
    assert response.status_code == 200
    assert response.json()["alt_text"] == "Updated side view"
    assert response.json()["display_order"] == 3


def test_admin_can_change_primary_photo(admin_client, db_session, vehicle):
    old = VehiclePhoto(
        vehicle_id=vehicle.id,
        image_url="https://images.example.com/old.jpg",
        is_primary=True,
    )
    new = VehiclePhoto(
        vehicle_id=vehicle.id,
        image_url="https://images.example.com/new.jpg",
        is_primary=False,
    )
    db_session.add_all([old, new])
    db_session.flush()

    response = admin_client.patch(
        f"/api/v1/admin/vehicle-photos/{new.id}",
        json={"is_primary": True},
    )
    assert response.status_code == 200
    assert response.json()["is_primary"] is True
    db_session.refresh(old)
    assert old.is_primary is False


def test_admin_can_delete_vehicle_photo(admin_client, db_session, vehicle):
    photo = VehiclePhoto(
        vehicle_id=vehicle.id,
        image_url="https://images.example.com/remove.jpg",
    )
    db_session.add(photo)
    db_session.flush()

    response = admin_client.delete(f"/api/v1/admin/vehicle-photos/{photo.id}")
    assert response.status_code == 200
    assert db_session.get(VehiclePhoto, photo.id) is None


def test_public_vehicle_response_includes_photos_in_display_order(client, db_session, vehicle):
    db_session.add_all([
        VehiclePhoto(
            vehicle_id=vehicle.id,
            image_url="https://images.example.com/rear.jpg",
            display_order=2,
        ),
        VehiclePhoto(
            vehicle_id=vehicle.id,
            image_url="https://images.example.com/front.jpg",
            display_order=1,
            is_primary=True,
        ),
    ])
    db_session.flush()

    response = client.get(f"/api/v1/vehicles/{vehicle.id}")
    assert response.status_code == 200
    assert [item["display_order"] for item in response.json()["photos"]] == [1, 2]
    assert response.json()["photos"][0]["is_primary"] is True


def test_customer_cannot_add_vehicle_photo(client, db_session, vehicle):
    customer = User(
        email=f"customer-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Customer",
    )
    db_session.add(customer)
    db_session.flush()
    client.cookies.set("access_token", create_access_token(subject=str(customer.id)))

    response = client.post(
        f"/api/v1/admin/vehicles/{vehicle.id}/photos",
        json=photo_payload(vehicle.id),
    )
    assert response.status_code == 403


def test_unauthenticated_user_cannot_add_vehicle_photo(client, vehicle):
    response = client.post(
        f"/api/v1/admin/vehicles/{vehicle.id}/photos",
        json=photo_payload(vehicle.id),
    )
    assert response.status_code == 401


def test_photo_cannot_be_added_to_different_vehicle_than_url(admin_client, vehicle):
    response = admin_client.post(
        f"/api/v1/admin/vehicles/{vehicle.id}/photos",
        json=photo_payload(uuid.uuid4()),
    )
    assert response.status_code == 422


def test_adding_photo_to_missing_vehicle_returns_404(admin_client):
    missing_id = uuid.uuid4()
    response = admin_client.post(
        f"/api/v1/admin/vehicles/{missing_id}/photos",
        json=photo_payload(missing_id),
    )
    assert response.status_code == 404

def test_admin_can_create_vehicle_and_primary_photo_in_one_request(
    admin_client, db_session, monkeypatch
):
    from app.api.routes import admin as admin_routes
    import json

    monkeypatch.setattr(admin_routes, "upload_image", lambda key, content, content_type: None)
    payload = {
        "name": "Dacia Duster",
        "brand": "Dacia",
        "model": "Duster",
        "category": "SUV",
        "year": 2024,
        "doors": 5,
        "daily_rate": 400,
        "transmission": "Manual",
        "fuel_type": "Diesel",
        "seats": 5,
        "luggage_capacity": 3,
        "description": None,
        "availability_status": "Available",
    }

    response = admin_client.post(
        "/api/v1/admin/vehicles/with-photo",
        data={"data_json": json.dumps(payload), "alt_text": "Duster front"},
        files={"file": ("duster.jpg", bytes([0xFF, 0xD8, 0xFF]) + b"photo-bytes", "image/jpeg")},
    )

    assert response.status_code == 201, response.text
    saved = response.json()
    assert saved["name"] == "Dacia Duster"
    assert len(saved["photos"]) == 1
    assert saved["photos"][0]["is_primary"] is True
    assert saved["photos"][0]["image_url"].startswith("s3://vehicles/")
    assert db_session.query(Vehicle).filter_by(name="Dacia Duster").count() == 1
    assert db_session.query(VehiclePhoto).filter_by(vehicle_id=saved["id"]).count() == 1

def test_admin_can_upload_vehicle_photo_to_database_without_s3(admin_client, db_session):
    import json

    payload = {
        "name": "Uploaded Dacia Duster",
        "brand": "Dacia",
        "model": "Duster",
        "category": "SUV",
        "year": 2025,
        "doors": 5,
        "daily_rate": 450,
        "transmission": "Manual",
        "fuel_type": "Diesel",
        "seats": 5,
        "luggage_capacity": 4,
        "description": "Uploaded directly from the admin dashboard.",
        "availability_status": "Available",
    }
    image_bytes = bytes([0xFF, 0xD8, 0xFF]) + b"database-photo-bytes"

    response = admin_client.post(
        "/api/v1/admin/vehicles/with-photo-db",
        data={"data_json": json.dumps(payload), "alt_text": "Duster front view"},
        files={"file": ("duster.jpg", image_bytes, "image/jpeg")},
    )

    assert response.status_code == 201, response.text
    saved = response.json()
    assert saved["name"] == "Uploaded Dacia Duster"
    assert len(saved["photos"]) == 1
    photo = saved["photos"][0]
    assert photo["is_primary"] is True
    assert photo["image_url"].startswith("/api/v1/vehicles/photos/")

    stored = db_session.query(VehiclePhoto).filter_by(vehicle_id=saved["id"]).one()
    assert stored.image_data == image_bytes
    assert stored.content_type == "image/jpeg"

    image_response = admin_client.get(photo["image_url"])
    assert image_response.status_code == 200
    assert image_response.content == image_bytes
    assert image_response.headers["content-type"].startswith("image/jpeg")
