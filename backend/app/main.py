from urllib.parse import urlsplit

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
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


def _public_domain_root() -> str | None:
    """Return the shared production domain for the JRIFGH website and API."""
    if settings.environment == "production":
        return "jrifghcar.com"

    hostname = urlsplit(settings.public_app_url or "").hostname
    if not hostname:
        return None

    hostname = hostname.lower().rstrip(".")
    if hostname.startswith("www."):
        hostname = hostname[4:]
    if hostname.startswith("api."):
        hostname = hostname[4:]
    return hostname or None


def _public_host_aliases() -> set[str]:
    """Return the apex, www, and API hostnames for the configured domain."""
    domain_root = _public_domain_root()
    if not domain_root:
        return set()
    return {domain_root, f"www.{domain_root}", f"api.{domain_root}"}


def _trusted_hosts() -> list[str]:
    """Allow the website and API hosts without trusting unrelated hosts."""
    if settings.environment != "production":
        return ["*"]
    return sorted(_public_host_aliases())


def _trusted_origins() -> set[str]:
    """Allow browser mutations only from the apex/www website origins."""
    configured_origin = _request_origin(settings.public_app_url)
    domain_root = _public_domain_root()
    if configured_origin is None or not domain_root:
        return set()

    parsed = urlsplit(configured_origin)
    port = f":{parsed.port}" if parsed.port is not None else ""
    scheme = parsed.scheme
    return {
        f"{scheme}://{domain_root}{port}",
        f"{scheme}://www.{domain_root}{port}",
    }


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
        and (request.cookies.get("access_token") or request.cookies.get("api_access_token"))
        and not is_payment_webhook
    ):
        trusted_origins = _trusted_origins()
        request_origin = _request_origin(request.headers.get("origin"))

        if request_origin is None or request_origin not in trusted_origins:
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

# Keep CORS as the outermost ASGI middleware so browser preflight OPTIONS
# requests are answered before routing, trusted-host checks, or CSRF handling.
_CORS_ORIGINS = sorted(
    _trusted_origins()
    | {
        # These are the only browser frontends permitted to call the API.
        # Keep them explicit in every environment so a mis-set ENVIRONMENT
        # value cannot silently remove the live site's CORS permission.
        "https://jrifghcar.com",
        "https://www.jrifghcar.com",
        "https://jrifgh-car-rental.amplify.app",
    }
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=_CORS_ORIGINS,
    allow_origin_regex=r"^https://(www\\.)?jrifghcar\\.com$",
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=[
        "server", "via", "x-cache", "content-type",
        "x-amzn-errortype", "x-amz-cf-id", "x-amzn-requestid",
    ],
)
