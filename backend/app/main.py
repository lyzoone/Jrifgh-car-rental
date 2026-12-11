from urllib.parse import urlsplit

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware
from app.core.config import get_settings
from app.api.routes.admin import router as admin_router
from app.api.routes.auth import router as auth_router
from app.api.routes.reservations import router as reservations_router
from app.api.routes.customers import router as customers_router
from app.api.routes.payments import router as payments_router
from app.api.routes.vehicles import router as vehicles_router
from app.api.routes.locations import router as locations_router

from app.api.routes.reviews import (
    router as reviews_router,
    admin_reviews_router,
)
settings = get_settings()


def _trusted_hosts() -> list[str]:
    """Allow only the configured public hostname in production."""
    if settings.environment != "production":
        return ["*"]

    hostname = urlsplit(settings.public_app_url or "").hostname
    return [hostname.lower().rstrip(".")] if hostname else []


app = FastAPI(
    title="JRIFGH API",
    docs_url=None if settings.environment == "production" else "/docs",
    redoc_url=None if settings.environment == "production" else "/redoc",
    openapi_url=None if settings.environment == "production" else "/openapi.json",
)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=_trusted_hosts())


def _request_origin(value: str | None) -> str | None:
    """Return a normalized web origin, rejecting malformed or non-origin URLs."""
    if not value:
        return None

    try:
        parsed = urlsplit(value)
    except ValueError:
        return None

    if (
        parsed.scheme.lower() not in {"http", "https"}
        or not parsed.netloc
        or parsed.path not in {"", "/"}
        or parsed.query
        or parsed.fragment
        or parsed.username is not None
        or parsed.password is not None
    ):
        return None

    return f"{parsed.scheme.lower()}://{parsed.netloc.lower()}"


@app.middleware("http")
async def enforce_csrf_origin(request: Request, call_next):
    """Require the configured site origin for cookie-authenticated mutations."""
    unsafe_methods = {"POST", "PUT", "PATCH", "DELETE"}
    is_payment_webhook = request.url.path.startswith(
        "/api/v1/payments/webhooks/"
    )

    if (
        settings.environment == "production"
        and request.method in unsafe_methods
        and request.cookies.get("access_token")
        and not is_payment_webhook
    ):
        trusted_origin = _request_origin(settings.public_app_url)
        request_origin = _request_origin(request.headers.get("origin"))

        if trusted_origin is None or request_origin != trusted_origin:
            return JSONResponse(
                status_code=403,
                content={"detail": "Request origin is not allowed."},
            )

    return await call_next(request)


@app.get("/")
def home():
    return {"message": "JRIFGH API is running"}


app.include_router(
    vehicles_router,
    prefix="/api/v1",
)

app.include_router(
    locations_router,
    prefix="/api/v1",
)

app.include_router(
    auth_router,
    prefix="/api/v1",
)

app.include_router(
    customers_router,
    prefix="/api/v1",
)

app.include_router(
    reservations_router,
    prefix="/api/v1",
)

app.include_router(
    payments_router,
    prefix="/api/v1",
)

app.include_router(
    admin_router,
    prefix="/api/v1",
)
app.include_router(
    reviews_router,
    prefix="/api/v1",
)
app.include_router(
    admin_reviews_router,
    prefix="/api/v1",
)
