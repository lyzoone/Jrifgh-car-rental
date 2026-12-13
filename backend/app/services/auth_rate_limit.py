import hashlib
import hmac
from datetime import datetime, timedelta, timezone

from sqlalchemy import case, delete
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import AuthRateLimit


def make_rate_limit_key(namespace: str, identifier: str) -> str:
    secret = get_settings().jwt_secret_key.get_secret_value()
    message = f"{namespace}:{identifier}".encode("utf-8")

    return hmac.new(
        secret.encode("utf-8"),
        message,
        hashlib.sha256,
    ).hexdigest()


def consume_rate_limits(
    db: Session,
    identifiers: list[tuple[str, str]],
    *,
    limit: int,
    window_seconds: int,
) -> tuple[bool, list[str]]:
    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(seconds=window_seconds)
    keys = []
    allowed = True

    for namespace, identifier in identifiers:
        key = make_rate_limit_key(namespace, identifier)
        keys.append(key)

        statement = insert(AuthRateLimit).values(
            key=key,
            count=1,
            window_started_at=now,
        )

        statement = statement.on_conflict_do_update(
            index_elements=[AuthRateLimit.key],
            set_={
                "count": case(
                    (AuthRateLimit.window_started_at <= cutoff, 1),
                    else_=AuthRateLimit.count + 1,
                ),
                "window_started_at": case(
                    (AuthRateLimit.window_started_at <= cutoff, now),
                    else_=AuthRateLimit.window_started_at,
                ),
            },
        ).returning(AuthRateLimit.count)

        count = db.scalar(statement)

        if count > limit:
            allowed = False

    db.commit()
    return allowed, keys


def clear_rate_limits(db: Session, keys: list[str]) -> None:
    if keys:
        db.execute(
            delete(AuthRateLimit).where(AuthRateLimit.key.in_(keys))
        )
        db.commit()
