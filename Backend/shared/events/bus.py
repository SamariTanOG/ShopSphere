import logging
from abc import ABC, abstractmethod
from functools import lru_cache

from shared.config import get_settings
from shared.events.schemas import BaseDomainEvent

logger = logging.getLogger("shopsphere.events")


class EventBus(ABC):
    """
    Abstract inter-service event bus interface.

    Services depend only on this abstraction so RabbitMQ (`aio-pika`) can be
    plugged in later without changing controller or business service code.
    """

    @abstractmethod
    async def publish(self, routing_key: str, event: BaseDomainEvent) -> None:
        """Publish a domain event to the broker under the given routing key."""

    async def close(self) -> None:
        """Release underlying broker connections on service shutdown."""


class NoOpEventBus(EventBus):
    """
    Active development / pre-broker event bus.
    Logs domain events cleanly while keeping synchronous microservice boundaries decoupled.
    """

    async def publish(self, routing_key: str, event: BaseDomainEvent) -> None:
        logger.info(
            "[EventBus:NoOp] routing_key=%s event_id=%s payload=%s",
            routing_key,
            event.event_id,
            event.model_dump_json(),
        )


class RabbitMQEventBusStub(EventBus):
    """
    Placeholder for future RabbitMQ integration (e.g., via `aio-pika` topic exchange).

    Future implementation plan:
    1. Connect via `aio_pika.connect_robust(settings.RABBITMQ_URL)` in `startup`.
    2. Declare a durable topic exchange (`settings.RABBITMQ_EXCHANGE`).
    3. Publish JSON-serialized `BaseDomainEvent` with `delivery_mode=PERSISTENT`.
    4. Consumers in `catalog_service` (`order.created` -> decrement stock) and
       `notification_service` (`order.status_updated`, `user.registered`) bind queues.
    """

    def __init__(self, amqp_url: str, exchange_name: str) -> None:
        self.amqp_url = amqp_url
        self.exchange_name = exchange_name

    async def publish(self, routing_key: str, event: BaseDomainEvent) -> None:
        raise NotImplementedError(
            "RabbitMQ integration is scheduled for future scope. Set ENABLE_RABBITMQ=false."
        )


@lru_cache
def get_event_bus() -> EventBus:
    settings = get_settings()
    if settings.ENABLE_RABBITMQ:
        return RabbitMQEventBusStub(
            amqp_url=settings.RABBITMQ_URL,
            exchange_name=settings.RABBITMQ_EXCHANGE,
        )
    return NoOpEventBus()
