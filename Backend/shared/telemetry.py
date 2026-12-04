import logging
from typing import Any

from fastapi import FastAPI
from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
from opentelemetry.instrumentation.httpx import HTTPXClientInstrumentor
from opentelemetry.instrumentation.sqlalchemy import SQLAlchemyInstrumentor
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor, ConsoleSpanExporter, SimpleSpanProcessor
from sqlalchemy.ext.asyncio import AsyncEngine

from shared.config import get_settings

logger = logging.getLogger("shopsphere.telemetry")

_httpx_instrumented = False
_instrumented_engines: set[int] = set()


def _create_provider(service_name: str) -> TracerProvider:
    settings = get_settings()
    resource = Resource.create(
        {
            "service.name": service_name,
            "service.namespace": "shopsphere",
            "deployment.environment": settings.APP_ENV,
        }
    )
    provider = TracerProvider(resource=resource)

    if settings.OTEL_EXPORTER_OTLP_ENDPOINT:
        otlp_exporter = OTLPSpanExporter(endpoint=settings.OTEL_EXPORTER_OTLP_ENDPOINT)
        provider.add_span_processor(BatchSpanProcessor(otlp_exporter))
        logger.info("[%s] OTLP trace exporter enabled -> %s", service_name, settings.OTEL_EXPORTER_OTLP_ENDPOINT)

    if settings.OTEL_CONSOLE_EXPORT:
        provider.add_span_processor(SimpleSpanProcessor(ConsoleSpanExporter()))

    return provider


def setup_telemetry(
    app: FastAPI,
    service_name: str,
    engine: AsyncEngine | None = None,
) -> TracerProvider | None:
    """
    Configure OpenTelemetry tracing for a FastAPI microservice.

    - Sets up a service-scoped TracerProvider
    - Instruments FastAPI inbound HTTP requests (extracting W3C traceparent)
    - Instruments outbound httpx calls (propagating W3C traceparent across services)
    - Instruments async SQLAlchemy queries (db.statement child spans)
    """
    global _httpx_instrumented
    settings = get_settings()
    if not settings.OTEL_ENABLED:
        return None

    provider = _create_provider(service_name)

    # Set global TracerProvider once per process
    if not isinstance(trace.get_tracer_provider(), TracerProvider):
        trace.set_tracer_provider(provider)

    FastAPIInstrumentor.instrument_app(
        app,
        tracer_provider=provider,
        excluded_urls="health",
    )

    if not _httpx_instrumented:
        HTTPXClientInstrumentor().instrument()
        _httpx_instrumented = True

    if engine is not None and id(engine) not in _instrumented_engines:
        SQLAlchemyInstrumentor().instrument(
            engine=engine.sync_engine,
            tracer_provider=provider,
        )
        _instrumented_engines.add(id(engine))

    return provider


def get_tracer(name: str) -> trace.Tracer:
    """Return an OpenTelemetry tracer for manual business-logic spans."""
    return trace.get_tracer(name)


def get_current_trace_ids() -> tuple[str | None, str | None]:
    """Return (trace_id_hex, span_id_hex) for the active OpenTelemetry span, if valid."""
    span = trace.get_current_span()
    ctx = span.get_span_context()
    if ctx and ctx.is_valid:
        return f"{ctx.trace_id:032x}", f"{ctx.span_id:016x}"
    return None, None


def set_span_attributes(attributes: dict[str, Any]) -> None:
    """Safely attach domain attributes to the current active span."""
    span = trace.get_current_span()
    if span and span.is_recording():
        for key, value in attributes.items():
            if value is not None:
                span.set_attribute(key, value)
