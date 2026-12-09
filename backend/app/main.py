from fastapi import FastAPI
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
app = FastAPI(title="JRIFGH API")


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
