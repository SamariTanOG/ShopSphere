from contextlib import asynccontextmanager
import logging

import httpx
from fastapi import FastAPI
from fastapi.openapi.utils import get_openapi

from microservices.auth_service.main import app as auth_app
from microservices.catalog_service.main import app as catalog_app
from microservices.gateway.controllers import router as gateway_router
from microservices.gateway.middleware import RequestContextMiddleware, configure_cors
from microservices.notification_service.main import app as notification_app
from microservices.order_service.main import app as order_app
from microservices.payment_service.main import app as payment_app
from shared.telemetry import setup_telemetry

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http_client = httpx.AsyncClient(timeout=15.0)
    yield
    await app.state.http_client.aclose()


app = FastAPI(
    title="ShopSphere API Gateway",
    version="0.1.0",
    description=(
        "Unified entry point routing frontend requests to Auth, Catalog, and Order microservices. "
        "Use POST /api/auth/signin to obtain a JWT token, then click 'Authorize' and paste the token."
    ),
    lifespan=lifespan,
)

# Register RequestContextMiddleware before CORS so CORSMiddleware is outermost
app.add_middleware(RequestContextMiddleware)
configure_cors(app)
app.include_router(gateway_router)
setup_telemetry(app, service_name="api_gateway")


def custom_openapi():
    """Aggregate downstream microservice OpenAPI paths and HTTPBearer security for Swagger UI."""
    if app.openapi_schema:
        return app.openapi_schema

    schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
    )
    # Remove the catch-all proxy entry from Swagger UI so explicit service routes are shown cleanly
    schema["paths"].pop("/api/{full_path}", None)

    components = schema.setdefault("components", {})
    schemas = components.setdefault("schemas", {})
    security_schemes = components.setdefault("securitySchemes", {})

    for sub_app in (auth_app, catalog_app, order_app, payment_app, notification_app):
        sub_schema = sub_app.openapi()
        for path, path_item in sub_schema.get("paths", {}).items():
            if path == "/health":
                continue
            schema["paths"][path] = path_item
        schemas.update(sub_schema.get("components", {}).get("schemas", {}))
        security_schemes.update(sub_schema.get("components", {}).get("securitySchemes", {}))

    app.openapi_schema = schema
    return app.openapi_schema


app.openapi = custom_openapi  # type: ignore[method-assign]
