from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI

from microservices.notification_service.controllers import router as notification_router
from microservices.notification_service.database import engine, init_db
from microservices.notification_service.middleware import RequestContextMiddleware, configure_cors
from microservices.notification_service.services import NotificationService
from shared.events import get_event_bus
from shared.telemetry import setup_telemetry

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await init_db()
    await get_event_bus().subscribe(
        queue_name="notification_service.all_events",
        routing_keys=[
            "user.registered",
            "order.created",
            "order.status_updated",
            "payment.processed",
            "catalog.stock_changed",
        ],
        handler=NotificationService.handle_domain_event,
    )
    yield
    await get_event_bus().close()


app = FastAPI(
    title="ShopSphere Notification & Event Audit Microservice",
    version="0.1.0",
    description="Consumes domain events over RabbitMQ and persists user notifications and audit logs.",
    lifespan=lifespan,
)

app.add_middleware(RequestContextMiddleware)
configure_cors(app)
app.include_router(notification_router)
setup_telemetry(app, service_name="notification_service", engine=engine)


@app.get("/health", tags=["Health"])
async def health_check() -> dict[str, str]:
    return {"status": "healthy", "service": "notification_service"}
