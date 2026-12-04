from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI

from microservices.auth_service.controllers import router as auth_router
from microservices.auth_service.database import engine, init_db
from microservices.auth_service.middleware import RequestContextMiddleware, configure_cors
from shared.events import get_event_bus
from shared.telemetry import setup_telemetry

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await init_db()
    yield
    await get_event_bus().close()


app = FastAPI(
    title="ShopSphere Auth Microservice",
    version="0.1.0",
    description="Handles user authentication, JWT issuance, RBAC, and profile lookups.",
    lifespan=lifespan,
)

app.add_middleware(RequestContextMiddleware)
configure_cors(app)
app.include_router(auth_router)
setup_telemetry(app, service_name="auth_service", engine=engine)


@app.get("/health", tags=["Health"])
async def health_check() -> dict[str, str]:
    return {"status": "healthy", "service": "auth_service"}
