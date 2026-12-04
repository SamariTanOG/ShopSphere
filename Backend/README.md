# ShopSphere Backend (FastAPI Microservices)

A modular, async FastAPI microservices backend built with **uv**, **SQLAlchemy 2 (async)**, **Pydantic v2**, **JWT RBAC**, **OpenTelemetry**, and **RabbitMQ (`aio-pika`)**, structured with clean `controllers/`, `middleware/`, `services/`, `database/`, `models/`, and `schemas/` layers per service.

## Architecture Overview

| Service | Port | Responsibility | Database |
| :--- | :--- | :--- | :--- |
| **api_gateway** | `8000` | Unified HTTP entry point, CORS, W3C trace propagation, reverse proxy | Stateless |
| **auth_service** | `8001` | Signup, Signin, Social login, JWT issuance, RBAC, User profiles | `auth.db` |
| **catalog_service** | `8002` | Products, Categories, Filtering/Sorting, Stock management, Wishlists + `order.created` consumer | `catalog.db` |
| **order_service** | `8003` | Cart, Promo codes, Checkout, Order History, Tracking, Admin Fulfillment + `payment.processed` consumer | `orders.db` |
| **payment_service** | `8004` | Payment Gateway intents, captures, refunds, webhooks (Stripe / Razorpay UPI / PayPal) | `payments.db` |
| **notification_service** | `8005` | RabbitMQ domain event consumer, user notifications, admin event audit log | `notifications.db` |

## Setup & Running (with `uv`)

```powershell
cd Backend

# 1. Start RabbitMQ & Jaeger (optional, via Docker)
docker compose up -d

# 2. Create and activate the uv virtual environment
uv venv .venv
.\.venv\Scripts\Activate.ps1

# 3. Install dependencies
uv pip install fastapi "uvicorn[standard]" "sqlalchemy[asyncio]" aiosqlite greenlet pydantic pydantic-settings email-validator pyjwt httpx python-dotenv opentelemetry-sdk opentelemetry-instrumentation-fastapi opentelemetry-instrumentation-httpx opentelemetry-instrumentation-sqlalchemy opentelemetry-exporter-otlp-proto-http aio-pika pytest pytest-asyncio

# 4. Run all microservices + API Gateway
python run_all.py
```

- **API Gateway Swagger Docs**: `http://127.0.0.1:8000/docs`
- **RabbitMQ Management UI**: `http://127.0.0.1:15672` (`guest` / `guest`)
- **Jaeger Tracing UI**: `http://127.0.0.1:16686` (uncomment `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318/v1/traces` in `.env`)

## Seeded Demo Credentials

- **Customer**: `alex.morgan@shopsphere.io` / `ShopSphere2026!`
- **Admin**: `admin@shopsphere.io` / `AdminSphere2026!`

## RabbitMQ Inter-Service Event Flows

1. **`order.created`** (published by `order_service` ➔ consumed by `catalog_service` & `notification_service`):
   - `catalog_service` automatically decrements `stock_count` and publishes `catalog.stock_changed`.
   - `notification_service` creates an order confirmation notification for the customer.
2. **`payment.processed`** (published by `payment_service` ➔ consumed by `order_service` & `notification_service`):
   - `order_service` syncs `payment_status` (and marks orders `cancelled` upon refund).
   - `notification_service` logs the payment/refund receipt.
3. **`user.registered`**, **`order.status_updated`**, **`catalog.stock_changed`** ➔ consumed by `notification_service` with full OpenTelemetry W3C `traceparent` context propagation across AMQP message headers.
