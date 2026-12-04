# Build context: Backend/
# Example: docker build -f microservices/gateway/Dockerfile -t shopsphere/api-gateway:latest Backend/
FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/app/.venv/bin:$PATH"

COPY pyproject.toml ./
RUN uv venv .venv && \
    uv pip install --python .venv/bin/python \
      fastapi "uvicorn[standard]" "sqlalchemy[asyncio]" aiosqlite greenlet \
      pydantic pydantic-settings email-validator pyjwt httpx python-dotenv \
      opentelemetry-api opentelemetry-sdk opentelemetry-instrumentation-fastapi \
      opentelemetry-instrumentation-httpx opentelemetry-instrumentation-sqlalchemy \
      opentelemetry-exporter-otlp-proto-http aio-pika

# Gateway aggregates downstream OpenAPI schemas for unified /docs Swagger UI
COPY shared ./shared
COPY microservices ./microservices

EXPOSE 8000

CMD ["uvicorn", "microservices.gateway.main:app", "--host", "0.0.0.0", "--port", "8000"]
