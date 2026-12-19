import uuid

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import create_access_token
from app.db.session import engine
from app.main import app
from app.models import HeroImage, User


def test_admin_can_upload_and_serve_hero_image_from_database():
    connection = engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection)

    def override_get_db():
        yield session

    admin = User(
        email=f"hero-admin-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Admin",
    )
    session.add(admin)
    session.flush()
    app.dependency_overrides[get_db] = override_get_db
    client = TestClient(app)
    client.cookies.set("access_token", create_access_token(subject=str(admin.id)))
    image_bytes = bytes([0xFF, 0xD8, 0xFF]) + b"hero-image-test-bytes"

    try:
        response = client.post(
            "/api/v1/admin/hero-images/upload-db",
            data={"alt_text": "JRIFGH hero image"},
            files={"file": ("hero.jpg", image_bytes, "image/jpeg")},
        )
        assert response.status_code == 201, response.text
        saved = response.json()
        assert saved["image_url"].startswith("/api/v1/vehicles/hero-images/")
        assert saved["is_active"] is True

        record = session.get(HeroImage, uuid.UUID(saved["id"]))
        assert record is not None
        assert record.image_data == image_bytes
        assert record.content_type == "image/jpeg"
        assert record.image_key is None

        public_response = client.get(saved["image_url"])
        assert public_response.status_code == 200
        assert public_response.content == image_bytes
        assert public_response.headers["content-type"].startswith("image/jpeg")
    finally:
        app.dependency_overrides.clear()
        client.close()
        session.close()
        if transaction.is_active:
            transaction.rollback()
        connection.close()


def test_customer_cannot_upload_homepage_hero_image():
    connection = engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection)
    customer = User(
        email=f"hero-customer-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Customer",
    )
    session.add(customer)
    session.flush()

    def override_get_db():
        yield session

    app.dependency_overrides[get_db] = override_get_db
    client = TestClient(app)
    client.cookies.set("access_token", create_access_token(subject=str(customer.id)))
    try:
        response = client.post(
            "/api/v1/admin/hero-images/upload-db",
            files={"file": ("hero.jpg", bytes([0xFF, 0xD8, 0xFF]) + b"test", "image/jpeg")},
        )
        assert response.status_code == 403
    finally:
        app.dependency_overrides.clear()
        client.close()
        session.close()
        if transaction.is_active:
            transaction.rollback()
        connection.close()
