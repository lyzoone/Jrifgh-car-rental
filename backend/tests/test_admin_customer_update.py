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
    """Use the test database session for requests made through TestClient."""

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
def customer(db_session):
    record = Customer(
        first_name="Test",
        last_name="Customer",
        email=f"customer-{uuid.uuid4().hex}@example.com",
        phone="+212600000001",
    )
    db_session.add(record)
    db_session.flush()
    return record


def test_admin_can_update_customer_profile(admin_client, customer):
    response = admin_client.patch(
        f"/api/v1/admin/customers/{customer.id}",
        json={
            "first_name": "Updated",
            "phone": "+212600000002",
        },
    )

    assert response.status_code == 200
    assert response.json()["first_name"] == "Updated"
    assert response.json()["phone"] == "+212600000002"
    assert response.json()["last_name"] == "Customer"


def test_updating_customer_email_also_updates_linked_user(
    admin_client,
    db_session,
):
    original_email = f"linked-{uuid.uuid4().hex}@example.com"
    customer_record = Customer(
        first_name="Linked",
        last_name="Customer",
        email=original_email,
        phone="+212600000003",
    )
    user = User(
        customer=customer_record,
        email=original_email,
        password_hash="test-password-hash",
        role="Customer",
    )
    db_session.add(customer_record)
    db_session.add(user)
    db_session.flush()

    new_email = f"updated-{uuid.uuid4().hex}@example.com"
    response = admin_client.patch(
        f"/api/v1/admin/customers/{customer_record.id}",
        json={"email": new_email},
    )

    assert response.status_code == 200
    assert response.json()["email"] == new_email
    assert user.email == new_email


def test_duplicate_customer_email_is_rejected(
    admin_client,
    db_session,
    customer,
):
    duplicate = Customer(
        first_name="Another",
        last_name="Customer",
        email=f"duplicate-{uuid.uuid4().hex}@example.com",
        phone="+212600000004",
    )
    db_session.add(duplicate)
    db_session.flush()

    response = admin_client.patch(
        f"/api/v1/admin/customers/{customer.id}",
        json={"email": duplicate.email},
    )

    assert response.status_code == 409


def test_updating_missing_customer_returns_404(admin_client):
    response = admin_client.patch(
        f"/api/v1/admin/customers/{uuid.uuid4()}",
        json={"first_name": "Updated"},
    )

    assert response.status_code == 404


def test_customer_role_cannot_update_customer_profile(
    client,
    db_session,
    customer,
):
    user = User(
        email=f"regular-{uuid.uuid4().hex}@example.com",
        password_hash="test-password-hash",
        role="Customer",
    )
    db_session.add(user)
    db_session.flush()

    token = create_access_token(subject=str(user.id))
    client.cookies.set("access_token", token)

    response = client.patch(
        f"/api/v1/admin/customers/{customer.id}",
        json={"first_name": "Not Allowed"},
    )

    assert response.status_code == 403


def test_unauthenticated_request_cannot_update_customer(client, customer):
    response = client.patch(
        f"/api/v1/admin/customers/{customer.id}",
        json={"first_name": "Not Allowed"},
    )

    assert response.status_code == 401


def test_required_customer_field_cannot_be_set_to_null(
    admin_client,
    customer,
):
    response = admin_client.patch(
        f"/api/v1/admin/customers/{customer.id}",
        json={"first_name": None},
    )

    assert response.status_code == 422
