"""Create the first JRIFGH administrator from a private terminal prompt.

Run inside the API container:
    python scripts/create_admin.py

This intentionally refuses to run if an administrator already exists.
"""
from getpass import getpass
from pathlib import Path
import sys

# Make the backend package importable when this file is run as a script.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import func, select

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models import User


def main() -> None:
    email = input("Administrator email: ").strip().lower()
    if not email or "@" not in email:
        raise SystemExit("Enter a valid email address.")

    password = getpass("New admin password (minimum 12 characters): ")
    confirmation = getpass("Confirm admin password: ")

    if len(password) < 12:
        raise SystemExit("Password must contain at least 12 characters.")
    if password != confirmation:
        raise SystemExit("Passwords do not match.")

    with SessionLocal() as db:
        existing_admin = db.scalar(
            select(User.id).where(User.role == "Admin").limit(1)
        )
        if existing_admin is not None:
            raise SystemExit(
                "An administrator already exists. No account was changed."
            )

        existing_user = db.scalar(
            select(User.id).where(func.lower(User.email) == email)
        )
        if existing_user is not None:
            raise SystemExit(
                "That email already belongs to an account. No account was changed."
            )

        admin = User(
            email=email,
            password_hash=hash_password(password),
            role="Admin",
            is_active=True,
            email_verified=True,
        )
        db.add(admin)
        db.commit()

    print(f"Administrator account created for {email}.")
    print("You can now sign in through the JRIFGH website.")


if __name__ == "__main__":
    main()
