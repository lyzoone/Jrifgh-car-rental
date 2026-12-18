import hashlib
import uuid
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from urllib.parse import parse_qs, urlparse

import pytest
from fastapi.testclient import TestClient
from starlette.middleware.trustedhost import TrustedHostMiddleware
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import main as main_module
from app.api.deps import get_db
from app.api.routes import auth as auth_routes
from app.core.security import (
    create_access_token,
    hash_password,
    verify_password,
)
from app.db.session import engine
from app.main import app
from app.models import Customer, PasswordResetToken, User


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


def test_production_login_sets_shared_api_cookie(client, db_session, monkeypatch):
    password = "StrongTestPassword123!"
    user = create_user(db_session, password=password)
    monkeypatch.setattr(main_module.settings, "environment", "production")
    monkeypatch.setattr(
        main_module.settings, "public_app_url", "https://www.jrifghcar.com"
    )

    response = client.post(
        "/api/v1/auth/login",
        json={"email": user.email, "password": password},
    )

    assert response.status_code == 200
    cookies = response.headers.get_list("set-cookie")
    api_cookie = next(cookie.lower() for cookie in cookies if "api_access_token=" in cookie)
    assert "domain=.jrifghcar.com" in api_cookie
    assert "httponly" in api_cookie
    assert "secure" in api_cookie
    assert "samesite=lax" in api_cookie


def test_current_account_accepts_shared_api_cookie(client, db_session):
    user = create_user(db_session)
    client.cookies.set(
        "api_access_token",
        create_access_token(subject=str(user.id), token_version=user.token_version),
    )

    response = client.get("/api/v1/auth/me")

    assert response.status_code == 200
    assert response.json()["user_id"] == str(user.id)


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


def test_current_account_rejects_expired_access_token(client, db_session):
    user = create_user(db_session)
    expired_token = create_access_token(
        subject=str(user.id),
        expires_delta=timedelta(seconds=-1),
        token_version=user.token_version,
    )
    client.cookies.set("access_token", expired_token)

    response = client.get("/api/v1/auth/me")

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid or expired authentication token."


@pytest.mark.parametrize("origin", [None, "https://attacker.example"])
def test_production_rejects_cookie_mutations_from_untrusted_origin(
    client, monkeypatch, origin
):
    monkeypatch.setattr(main_module.settings, "environment", "production")
    monkeypatch.setattr(
        main_module.settings, "public_app_url", "https://jrifghcar.com"
    )
    client.cookies.set("access_token", "present-cookie")
    headers = {} if origin is None else {"Origin": origin}

    response = client.post("/api/v1/auth/logout", headers=headers)

    assert response.status_code == 403
    assert response.json()["detail"] == "Request origin is not allowed."


def test_production_allows_shared_api_cookie_mutation_from_configured_origin(
    client, monkeypatch
):
    monkeypatch.setattr(main_module.settings, "environment", "production")
    monkeypatch.setattr(
        main_module.settings, "public_app_url", "https://jrifghcar.com"
    )
    client.cookies.set("api_access_token", "present-cookie")

    response = client.post(
        "/api/v1/auth/logout",
        headers={"Origin": "https://www.jrifghcar.com"},
    )

    assert response.status_code == 200
    cookies = response.headers.get_list("set-cookie")
    assert any(
        "api_access_token=" in cookie.lower()
        and "domain=.jrifghcar.com" in cookie.lower()
        for cookie in cookies
    )


def test_production_allows_cookie_mutation_from_configured_origin(
    client, monkeypatch
):
    monkeypatch.setattr(main_module.settings, "environment", "production")
    monkeypatch.setattr(
        main_module.settings, "public_app_url", "https://jrifghcar.com/"
    )
    client.cookies.set("access_token", "present-cookie")

    response = client.post(
        "/api/v1/auth/logout",
        headers={"Origin": "https://jrifghcar.com"},
    )

    assert response.status_code == 200


def test_production_does_not_apply_csrf_check_to_payment_webhooks(
    client, monkeypatch
):
    monkeypatch.setattr(main_module.settings, "environment", "production")
    monkeypatch.setattr(
        main_module.settings, "public_app_url", "https://jrifghcar.com"
    )
    client.cookies.set("access_token", "present-cookie")

    response = client.post("/api/v1/payments/webhooks/charipay")

    assert response.status_code != 403


def test_production_does_not_apply_csrf_check_to_safe_requests(
    client, monkeypatch
):
    monkeypatch.setattr(main_module.settings, "environment", "production")
    monkeypatch.setattr(
        main_module.settings, "public_app_url", "https://jrifghcar.com"
    )
    client.cookies.set("access_token", "present-cookie")

    response = client.get("/")

    assert response.status_code == 200



def test_password_reset_request_sends_hashed_one_time_token(
    client, db_session, monkeypatch
):
    user = create_user(db_session)
    sent_emails = []

    monkeypatch.setattr(
        auth_routes,
        "get_settings",
        lambda: SimpleNamespace(public_app_url="https://example.com"),
    )
    monkeypatch.setattr(
        auth_routes,
        "send_password_reset_email",
        lambda **kwargs: sent_emails.append(kwargs) or True,
    )

    response = client.post(
        "/api/v1/auth/password-reset/request",
        json={"email": user.email},
    )

    assert response.status_code == 200
    assert response.json()["message"] == (
        "If an active account exists for that email, "
        "a password-reset link will be sent."
    )
    assert len(sent_emails) == 1

    reset_url = sent_emails[0]["reset_url"]
    raw_token = parse_qs(urlparse(reset_url).query)["token"][0]
    stored_token = db_session.scalar(
        select(PasswordResetToken).where(
            PasswordResetToken.user_id == user.id
        )
    )

    assert stored_token is not None
    assert stored_token.token_hash == hashlib.sha256(
        raw_token.encode()
    ).hexdigest()
    assert stored_token.token_hash != raw_token
    assert sent_emails[0]["expires_in_minutes"] == 30


def test_password_reset_request_does_not_reveal_unknown_email(
    client, monkeypatch
):
    sent_emails = []
    monkeypatch.setattr(
        auth_routes,
        "send_password_reset_email",
        lambda **kwargs: sent_emails.append(kwargs) or True,
    )

    response = client.post(
        "/api/v1/auth/password-reset/request",
        json={"email": "unknown@example.com"},
    )

    assert response.status_code == 200
    assert response.json()["message"] == (
        "If an active account exists for that email, "
        "a password-reset link will be sent."
    )
    assert sent_emails == []


def test_password_reset_rejects_expired_token(client, db_session):
    user = create_user(db_session)
    raw_token = "expired-test-token-" + uuid.uuid4().hex
    reset_token = PasswordResetToken(
        user_id=user.id,
        token_hash=hashlib.sha256(raw_token.encode()).hexdigest(),
        expires_at=datetime.now(timezone.utc) - timedelta(minutes=1),
    )
    db_session.add(reset_token)
    db_session.flush()

    response = client.post(
        "/api/v1/auth/password-reset/confirm",
        json={
            "token": raw_token,
            "new_password": "NewStrongPassword123!",
        },
    )

    assert response.status_code == 400
    assert response.json()["detail"] == (
        "This password-reset link is invalid or expired."
    )
    assert not verify_password(
        "NewStrongPassword123!",
        user.password_hash,
    )


def test_password_reset_changes_password_invalidates_sessions_and_token(
    client, db_session
):
    user = create_user(db_session)
    old_password = "StrongTestPassword123!"
    old_token = create_access_token(
        subject=str(user.id),
        token_version=user.token_version,
    )
    raw_token = "valid-test-token-" + uuid.uuid4().hex

    reset_token = PasswordResetToken(
        user_id=user.id,
        token_hash=hashlib.sha256(raw_token.encode()).hexdigest(),
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=30),
    )
    db_session.add(reset_token)
    db_session.flush()

    client.cookies.set("access_token", old_token)

    response = client.post(
        "/api/v1/auth/password-reset/confirm",
        json={
            "token": raw_token,
            "new_password": "NewStrongPassword123!",
        },
    )

    assert response.status_code == 200
    assert verify_password("NewStrongPassword123!", user.password_hash)
    assert not verify_password(old_password, user.password_hash)
    assert user.token_version == 1
    assert reset_token.used_at is not None

    old_session_response = client.get("/api/v1/auth/me")
    assert old_session_response.status_code == 401

    reused_token_response = client.post(
        "/api/v1/auth/password-reset/confirm",
        json={
            "token": raw_token,
            "new_password": "AnotherStrongPassword123!",
        },
    )
    assert reused_token_response.status_code == 400


def test_registration_rate_limit_blocks_sixth_attempt(client):
    for _ in range(5):
        response = client.post("/api/v1/auth/register", json=registration_payload())
        assert response.status_code == 201

    response = client.post("/api/v1/auth/register", json=registration_payload())
    assert response.status_code == 429


def test_login_rate_limit_blocks_sixth_attempt(client):
    email = f"limited-{uuid.uuid4().hex}@example.com"
    for _ in range(5):
        response = client.post("/api/v1/auth/login", json={"email": email, "password": "WrongPassword123!"})
        assert response.status_code == 401

    response = client.post("/api/v1/auth/login", json={"email": email, "password": "WrongPassword123!"})
    assert response.status_code == 429


def test_password_reset_rate_limit_blocks_fourth_request(client):
    email = f"limited-{uuid.uuid4().hex}@example.com"
    for _ in range(3):
        response = client.post("/api/v1/auth/password-reset/request", json={"email": email})
        assert response.status_code == 200

    response = client.post("/api/v1/auth/password-reset/request", json={"email": email})
    assert response.status_code == 429


def test_successful_login_resets_rate_limits(client, db_session):
    email = f"reset-{uuid.uuid4().hex}@example.com"
    password = "StrongTestPassword123!"
    create_user(db_session, email=email, password=password)

    for _ in range(4):
        response = client.post("/api/v1/auth/login", json={"email": email, "password": "WrongPassword123!"})
        assert response.status_code == 401

    response = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200

    for _ in range(5):
        response = client.post("/api/v1/auth/login", json={"email": email, "password": "WrongPassword123!"})
        assert response.status_code == 401



def test_production_trusted_host_allows_only_configured_hostname(monkeypatch):
    monkeypatch.setattr(main_module.settings, "environment", "production")
    monkeypatch.setattr(
        main_module.settings, "public_app_url", "https://jrifghcar.com"
    )
    protected_app = TrustedHostMiddleware(
        app, allowed_hosts=main_module._trusted_hosts()
    )

    with TestClient(protected_app) as test_client:
        trusted_response = test_client.get("/", headers={"Host": "jrifghcar.com"})
        untrusted_response = test_client.get(
            "/", headers={"Host": "attacker.example"}
        )

    assert trusted_response.status_code == 200
    assert untrusted_response.status_code == 400


def test_development_trusted_hosts_remain_unrestricted(monkeypatch):
    monkeypatch.setattr(main_module.settings, "environment", "development")

    assert main_module._trusted_hosts() == ["*"]
