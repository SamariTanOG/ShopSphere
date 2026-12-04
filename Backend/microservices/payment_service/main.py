from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI

from microservices.payment_service.controllers import router as payment_router
from microservices.payment_service.database import engine, init_db
from microservices.payment_service.middleware import RequestContextMiddleware, configure_cors
from shared.events import get_event_bus
from shared.telemetry import setup_telemetry

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await init_db()
    yield
    await get_event_bus().close()


app = FastAPI(
    title="ShopSphere Payment Gateway Microservice",
    version="0.1.0",
    description="Manages payment intents, captures, refunds, and webhooks (Stripe / Razorpay UPI / PayPal).",
    lifespan=lifespan,
)

app.add_middleware(RequestContextMiddleware)
configure_cors(app)
app.include_router(payment_router)
setup_telemetry(app, service_name="payment_service", engine=engine)


@app.get("/health", tags=["Health"])
async def health_check() -> dict[str, str]:
    return {"status": "healthy", "service": "payment_service"}
