# Build context: Backend/
# Example: docker build -f microservices/catalog_service/Dockerfile -t shopsphere/catalog-service:latest Backend/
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

COPY shared ./shared
COPY microservices/__init__.py ./microservices/__init__.py
COPY microservices/catalog_service ./microservices/catalog_service

RUN mkdir -p /data

EXPOSE 8002

CMD ["uvicorn", "microservices.catalog_service.main:app", "--host", "0.0.0.0", "--port", "8002"]
