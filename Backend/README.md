# ShopSphere Backend (FastAPI Microservices)

A modular, async FastAPI microservices backend built with **uv**, **SQLAlchemy 2 (async)**, **Pydantic v2**, and **JWT RBAC**, structured with clean `controllers/`, `middleware/`, `services/`, `database/`, `models/`, and `schemas/` layers per service.

## Architecture Overview

| Service | Port | Responsibility | Database |
| :--- | :--- | :--- | :--- |
| **api_gateway** | `8000` | Unified HTTP entry point, CORS, request tracing, reverse proxy | Stateless |
| **auth_service** | `8001` | Signup, Signin, Social login, JWT issuance, RBAC, User profiles | `auth.db` |
| **catalog_service** | `8002` | Products, Categories, Filtering/Sorting, Stock management, Wishlists | `catalog.db` |
| **order_service** | `8003` | Cart, Promo codes, Checkout, Order History, Tracking, Admin Fulfillment | `orders.db` |

## Directory Structure

```text
Backend/
├── .venv/                         # uv virtual environment
├── pyproject.toml                 # Dependencies managed via uv
├── run_all.py                     # Concurrent launcher for all services + gateway
├── shared/
│   ├── config.py                  # Centralized Pydantic Settings
│   ├── security.py                # PBKDF2 password hashing & JWT helpers
│   ├── middleware/                # RequestContextMiddleware, CORS, JWT & Admin guards
│   └── events/                    # Future RabbitMQ EventBus interface & domain events
└── microservices/
    ├── gateway/                   # API Gateway (controllers, middleware, services, schemas)
    ├── auth_service/              # Auth Service (controllers, middleware, services, database, models, schemas)
    ├── catalog_service/           # Catalog & Wishlist (controllers, middleware, services, database, models, schemas)
    └── order_service/             # Cart & Orders (controllers, middleware, services, database, models, schemas)
```

## Setup & Running (with `uv`)

```powershell
cd Backend

# 1. Create and activate the uv virtual environment
uv venv .venv
.\.venv\Scripts\Activate.ps1

# 2. Install dependencies
uv pip install fastapi "uvicorn[standard]" "sqlalchemy[asyncio]" aiosqlite pydantic pydantic-settings email-validator pyjwt httpx python-dotenv pytest pytest-asyncio

# 3. Run all microservices + API Gateway
python run_all.py
```

- **API Gateway Swagger Docs**: `http://127.0.0.1:8000/docs`
- **Service Health Check**: `http://127.0.0.1:8000/health`

## Seeded Demo Credentials

- **Customer**: `alex.morgan@shopsphere.io` / `ShopSphere2026!`
- **Admin**: `admin@shopsphere.io` / `AdminSphere2026!`

## Future Scope: RabbitMQ Inter-Service Communication

Services currently publish domain events (`user.registered`, `order.created`, `order.status_updated`, `catalog.stock_changed`) through `shared.events.EventBus` (`NoOpEventBus` active by default).  
When RabbitMQ is introduced later:
1. Add `aio-pika` to `pyproject.toml`.
2. Implement `RabbitMQEventBus` inside `shared/events/bus.py` using a durable topic exchange (`shopsphere.events`).
3. Set `ENABLE_RABBITMQ=true` and `RABBITMQ_URL=amqp://guest:guest@localhost:5672/` in `.env`.
4. Attach async consumers in `catalog_service` (for automatic stock deduction on `order.created`) and a future `notification_service` without changing any controller or service logic.
