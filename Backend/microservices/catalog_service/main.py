from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI

from microservices.catalog_service.controllers import router as catalog_router
from microservices.catalog_service.database import init_db
from microservices.catalog_service.middleware import RequestContextMiddleware, configure_cors
from shared.events import get_event_bus

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await init_db()
    yield
    await get_event_bus().close()


app = FastAPI(
    title="ShopSphere Catalog & Wishlist Microservice",
    version="0.1.0",
    description="Manages products, categories, inventory stock levels, and user wishlists.",
    lifespan=lifespan,
)

app.add_middleware(RequestContextMiddleware)
configure_cors(app)
app.include_router(catalog_router)


@app.get("/health", tags=["Health"])
async def health_check() -> dict[str, str]:
    return {"status": "healthy", "service": "catalog_service"}
