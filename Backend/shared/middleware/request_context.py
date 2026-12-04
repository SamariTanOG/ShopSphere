import logging
import time
import uuid

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware

from shared.config import get_settings
from shared.telemetry import get_current_trace_ids

logger = logging.getLogger("shopsphere.middleware")


class RequestContextMiddleware(BaseHTTPMiddleware):
    """Attach correlation IDs, OpenTelemetry Trace IDs, and measure execution time."""

    async def dispatch(self, request: Request, call_next):
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        request.state.request_id = request_id
        start = time.perf_counter()

        response = await call_next(request)

        elapsed_ms = (time.perf_counter() - start) * 1000
        trace_id, span_id = get_current_trace_ids()

        response.headers["X-Request-ID"] = request_id
        response.headers["X-Process-Time-Ms"] = f"{elapsed_ms:.2f}"
        if trace_id:
            response.headers["X-Trace-ID"] = trace_id
        if span_id:
            response.headers["X-Span-ID"] = span_id

        logger.info(
            "%s %s -> %s (%.2fms) [req=%s trace=%s]",
            request.method,
            request.url.path,
            response.status_code,
            elapsed_ms,
            request_id,
            trace_id or "none",
        )
        return response


def configure_cors(app: FastAPI) -> None:
    """Configure CORS middleware from centralized settings."""
    settings = get_settings()
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Request-ID", "X-Trace-ID", "X-Span-ID", "X-Process-Time-Ms"],
    )
