from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI

from microservices.order_service.controllers import router as order_router
from microservices.order_service.database import engine, init_db
from microservices.order_service.middleware import RequestContextMiddleware, configure_cors
from microservices.order_service.services.event_handlers import handle_payment_processed
from shared.events import get_event_bus
from shared.telemetry import setup_telemetry

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await init_db()
    await get_event_bus().subscribe(
        queue_name="order_service.payment_processed",
        routing_keys=["payment.processed"],
        handler=handle_payment_processed,
    )
    yield
    await get_event_bus().close()


app = FastAPI(
    title="ShopSphere Order & Checkout Microservice",
    version="0.1.0",
    description="Handles shopping cart, promo codes, checkout/payments, order history, and admin fulfillment.",
    lifespan=lifespan,
)

app.add_middleware(RequestContextMiddleware)
configure_cors(app)
app.include_router(order_router)
setup_telemetry(app, service_name="order_service", engine=engine)


@app.get("/health", tags=["Health"])
async def health_check() -> dict[str, str]:
    return {"status": "healthy", "service": "order_service"}
