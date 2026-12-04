import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.deps import get_db
from app.core.security import create_access_token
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
    """Use the test database session for API requests."""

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
    """Create a customer profile linked to a customer login."""

    email = f"customer-{uuid.uuid4().hex}@example.com"
    customer = Customer(
        first_name="Test",
        last_name="Customer",
        email=email,
        phone="+212600000001",
    )
    user = User(
        customer=customer,
        email=email,
        password_hash="test-password-hash",
        role="Customer",
    )
    db_session.add_all([customer, user])
    db_session.flush()
    return customer, user


def authenticate(client, user):
    token = create_access_token(subject=str(user.id))
    client.cookies.set("access_token", token)


def test_customer_can_view_their_own_profile(client, customer_account):
    customer, user = customer_account
    authenticate(client, user)

    response = client.get("/api/v1/customers/me")

    assert response.status_code == 200
    assert response.json()["id"] == str(customer.id)
    assert response.json()["email"] == customer.email


def test_customer_can_update_their_own_profile(client, customer_account):
    customer, user = customer_account
    authenticate(client, user)

    response = client.patch(
        "/api/v1/customers/me",
        json={
            "first_name": "Updated",
            "phone": "+212600000099",
            "city": "Marrakech",
        },
    )

    assert response.status_code == 200
    assert response.json()["first_name"] == "Updated"
    assert response.json()["last_name"] == "Customer"
    assert response.json()["phone"] == "+212600000099"
    assert response.json()["city"] == "Marrakech"


def test_customer_email_update_also_updates_login_email(
    client,
    customer_account,
):
    customer, user = customer_account
    authenticate(client, user)
    new_email = f"updated-{uuid.uuid4().hex}@example.com"

    response = client.patch(
        "/api/v1/customers/me",
        json={"email": new_email.upper()},
    )

    assert response.status_code == 200
    assert response.json()["email"] == new_email
    assert customer.email == new_email
    assert user.email == new_email


def test_customer_cannot_use_an_email_already_owned_by_another_customer(
    client,
    db_session,
    customer_account,
):
    _, user = customer_account
    other_customer = Customer(
        first_name="Other",
        last_name="Customer",
        email=f"other-{uuid.uuid4().hex}@example.com",
        phone="+212600000002",
    )
    db_session.add(other_customer)
    db_session.flush()
    authenticate(client, user)

    response = client.patch(
        "/api/v1/customers/me",
        json={"email": other_customer.email},
    )

    assert response.status_code == 409


def test_customer_cannot_set_required_profile_field_to_null(
    client,
    customer_account,
):
    _, user = customer_account
    authenticate(client, user)

    response = client.patch(
        "/api/v1/customers/me",
        json={"first_name": None},
    )

    assert response.status_code == 422


def test_customer_account_without_profile_receives_404(client, db_session):
    user = User(
        email=f"orphan-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Customer",
    )
    db_session.add(user)
    db_session.flush()
    authenticate(client, user)

    response = client.patch(
        "/api/v1/customers/me",
        json={"first_name": "Updated"},
    )

    assert response.status_code == 404


def test_admin_cannot_use_customer_self_service_profile_endpoint(
    client,
    db_session,
):
    admin = User(
        email=f"admin-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Admin",
    )
    db_session.add(admin)
    db_session.flush()
    authenticate(client, admin)

    response = client.patch(
        "/api/v1/customers/me",
        json={"first_name": "Not Allowed"},
    )

    assert response.status_code == 403


def test_unauthenticated_user_cannot_update_customer_profile(client):
    response = client.patch(
        "/api/v1/customers/me",
        json={"first_name": "Not Allowed"},
    )

    assert response.status_code == 401
