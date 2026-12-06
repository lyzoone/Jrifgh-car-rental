import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import hash_password, verify_password
from app.db.session import engine
from app.main import app
from app.models import Customer, User


@pytest.fixture
def db_session():
    """Provide a database session inside a rollback-safe transaction."""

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
    """Use the test database session for authentication requests."""

    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.clear()


def registration_payload(email=None):
    return {
        "first_name": "Test",
        "last_name": "Customer",
        "email": email or f"customer-{uuid.uuid4().hex}@example.com",
        "phone": "+212600000001",
        "password": "StrongTestPassword123!",
    }


def create_user(db_session, *, email=None, password="StrongTestPassword123!", is_active=True):
    user = User(
        email=email or f"user-{uuid.uuid4().hex}@example.com",
        password_hash=hash_password(password),
        role="Customer",
        is_active=is_active,
    )
    db_session.add(user)
    db_session.flush()
    return user


def test_customer_can_register_and_password_is_hashed(client, db_session):
    payload = registration_payload()

    response = client.post("/api/v1/auth/register", json=payload)

    assert response.status_code == 201
    body = response.json()
    assert body["message"] == "Customer registered successfully."
    assert body["customer"]["email"] == payload["email"].lower()

    user = db_session.scalar(select(User).where(User.email == payload["email"].lower()))
    customer = db_session.scalar(select(Customer).where(Customer.email == payload["email"].lower()))

    assert user is not None
    assert customer is not None
    assert user.customer_id == customer.id
    assert user.role == "Customer"
    assert user.password_hash != payload["password"]
    assert verify_password(payload["password"], user.password_hash)
    assert "password" not in body
    assert "password_hash" not in body


def test_registration_normalizes_email(client, db_session):
    email = f"MixedCase-{uuid.uuid4().hex}@example.com"
    payload = registration_payload(email=email.upper())

    response = client.post("/api/v1/auth/register", json=payload)

    assert response.status_code == 201
    assert response.json()["customer"]["email"] == email.lower()
    assert db_session.scalar(select(User).where(User.email == email.lower())) is not None


def test_registration_rejects_duplicate_email(client):
    payload = registration_payload()

    first_response = client.post("/api/v1/auth/register", json=payload)
    second_response = client.post("/api/v1/auth/register", json=payload)

    assert first_response.status_code == 201
    assert second_response.status_code == 409


def test_registration_rejects_password_shorter_than_twelve_characters(client):
    payload = registration_payload()
    payload["password"] = "TooShort1!"

    response = client.post("/api/v1/auth/register", json=payload)

    assert response.status_code == 422


def test_registration_rejects_unexpected_fields(client):
    payload = registration_payload()
    payload["role"] = "Admin"

    response = client.post("/api/v1/auth/register", json=payload)

    assert response.status_code == 422


def test_customer_can_login_and_receives_http_only_cookie(client, db_session):
    password = "StrongTestPassword123!"
    user = create_user(db_session, password=password)

    response = client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": password},
    )

    assert response.status_code == 200
    assert response.json()["user_id"] == str(user.id)
    assert response.json()["role"] == "Customer"
    assert response.json()["email"] == user.email
    assert "access_token" in response.cookies

    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie
    assert "samesite=lax" in cookie
    assert "max-age=" in cookie
    assert user.last_login_at is not None


def test_login_accepts_email_with_different_letter_case(client, db_session):
    password = "StrongTestPassword123!"
    user = create_user(db_session, password=password)

    response = client.post(
        "/api/v1/auth/login",
        json={"email": user.email.upper(), "password": password},
    )

    assert response.status_code == 200
    assert response.json()["user_id"] == str(user.id)


def test_login_rejects_incorrect_password(client, db_session):
    user = create_user(db_session)

    response = client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": "WrongPassword123!"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Incorrect email or password."


def test_login_rejects_unknown_email(client):
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": f"missing-{uuid.uuid4().hex}@example.com",
            "password": "StrongTestPassword123!",
        },
    )

    assert response.status_code == 401


def test_login_rejects_inactive_account(client, db_session):
    password = "StrongTestPassword123!"
    user = create_user(db_session, password=password, is_active=False)

    response = client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": password},
    )

    assert response.status_code == 401
    assert "access_token" not in response.cookies


def test_login_rejects_extra_request_fields(client):
    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "customer@example.com",
            "password": "StrongTestPassword123!",
            "role": "Admin",
        },
    )

    assert response.status_code == 422


def test_logout_clears_authentication_cookie(client):
    response = client.post("/api/v1/auth/logout")

    assert response.status_code == 200
    assert response.json()["message"] == "Logout successful."
    cookie = response.headers["set-cookie"].lower()
    assert "access_token=" in cookie
    assert "max-age=0" in cookie or "expires=" in cookie
    assert "httponly" in cookie
    assert "samesite=lax" in cookie



def test_current_account_returns_authenticated_user(client, db_session):
    user = create_user(db_session)

    login_response = client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": "StrongTestPassword123!"},
    )
    assert login_response.status_code == 200

    response = client.get("/api/v1/auth/me")

    assert response.status_code == 200
    assert response.json()["user_id"] == str(user.id)
    assert response.json()["email"] == user.email
    assert response.json()["role"] == "Customer"
    assert "password" not in response.json()
    assert "password_hash" not in response.json()


def test_current_account_rejects_unauthenticated_request(client):
    response = client.get("/api/v1/auth/me")

    assert response.status_code == 401
