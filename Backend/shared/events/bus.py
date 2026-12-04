from abc import ABC, abstractmethod
import asyncio
from collections.abc import Awaitable, Callable
from functools import lru_cache
import json
import logging
from typing import Any

import aio_pika
from aio_pika.abc import AbstractChannel, AbstractExchange, AbstractIncomingMessage, AbstractRobustConnection
from opentelemetry import trace
from opentelemetry.trace import SpanKind
from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator

from shared.config import get_settings
from shared.events.schemas import BaseDomainEvent

logger = logging.getLogger("shopsphere.events")
tracer = trace.get_tracer("shopsphere.events.rabbitmq")
propagator = TraceContextTextMapPropagator()

EventHandler = Callable[[dict[str, Any]], Awaitable[None]]


class EventBus(ABC):
    """Abstract inter-service event bus interface for domain event publishing and subscription."""

    @abstractmethod
    async def publish(self, routing_key: str, event: BaseDomainEvent) -> None:
        """Publish a domain event to the broker under the given routing key."""

    async def subscribe(
        self,
        queue_name: str,
        routing_keys: list[str],
        handler: EventHandler,
    ) -> None:
        """Register an async consumer for the given routing keys."""

    async def close(self) -> None:
        """Release underlying broker connections on service shutdown."""


class NoOpEventBus(EventBus):
    """In-process fallback event bus when ENABLE_RABBITMQ=false."""

    async def publish(self, routing_key: str, event: BaseDomainEvent) -> None:
        logger.info(
            "[EventBus:NoOp] routing_key=%s event_id=%s payload=%s",
            routing_key,
            event.event_id,
            event.model_dump_json(),
        )


class RabbitMQEventBus(EventBus):
    """
    Production async RabbitMQ event bus built on `aio-pika`.

    Features:
    - Durable topic exchange (`shopsphere.events`)
    - Persistent JSON messages (`DeliveryMode.PERSISTENT`)
    - Automatic OpenTelemetry W3C `traceparent` injection on publish and extraction on consume
    - Graceful fail-open fallback when `RABBITMQ_FAIL_OPEN=true` and broker is offline
    """

    def __init__(
        self,
        amqp_url: str,
        exchange_name: str,
        fail_open: bool = True,
    ) -> None:
        self.amqp_url = amqp_url
        self.exchange_name = exchange_name
        self.fail_open = fail_open
        self._connection: AbstractRobustConnection | None = None
        self._channel: AbstractChannel | None = None
        self._exchange: AbstractExchange | None = None
        self._consumer_tags: list[tuple[aio_pika.abc.AbstractQueue, str]] = []
        self._lock = asyncio.Lock()

    async def connect(self) -> bool:
        """Establish a robust AMQP connection and declare the durable topic exchange."""
        async with self._lock:
            if self._connection and not self._connection.is_closed and self._exchange is not None:
                return True

            try:
                self._connection = await aio_pika.connect_robust(self.amqp_url, timeout=3.0)
                self._channel = await self._connection.channel()
                await self._channel.set_qos(prefetch_count=20)
                self._exchange = await self._channel.declare_exchange(
                    self.exchange_name,
                    aio_pika.ExchangeType.TOPIC,
                    durable=True,
                )
                logger.info(
                    "[RabbitMQ] Connected to %s (exchange=%s)",
                    self.amqp_url,
                    self.exchange_name,
                )
                return True
            except Exception as exc:
                if self.fail_open:
                    logger.warning(
                        "[RabbitMQ] Broker unavailable (%s). Continuing in fail-open mode.",
                        exc,
                    )
                    return False
                raise

    async def publish(self, routing_key: str, event: BaseDomainEvent) -> None:
        with tracer.start_as_current_span(
            f"rabbitmq.publish.{routing_key}",
            kind=SpanKind.PRODUCER,
        ) as span:
            span.set_attribute("messaging.system", "rabbitmq")
            span.set_attribute("messaging.destination.name", self.exchange_name)
            span.set_attribute("messaging.rabbitmq.destination.routing_key", routing_key)
            span.set_attribute("messaging.message.id", event.event_id)

            connected = await self.connect()
            if not connected or self._exchange is None:
                logger.info(
                    "[RabbitMQ:FailOpen] Skipped broker publish routing_key=%s event_id=%s",
                    routing_key,
                    event.event_id,
                )
                return

            headers: dict[str, Any] = {
                "x-event-type": event.event_type,
                "x-source-service": event.source_service,
            }
            propagator.inject(headers)

            message = aio_pika.Message(
                body=event.model_dump_json().encode("utf-8"),
                content_type="application/json",
                delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
                message_id=event.event_id,
                headers=headers,
            )
            await self._exchange.publish(message, routing_key=routing_key)
            logger.info(
                "[RabbitMQ] Published event=%s routing_key=%s",
                event.event_id,
                routing_key,
            )

    async def subscribe(
        self,
        queue_name: str,
        routing_keys: list[str],
        handler: EventHandler,
    ) -> None:
        connected = await self.connect()
        if not connected or self._channel is None or self._exchange is None:
            logger.warning(
                "[RabbitMQ] Could not bind consumer queue=%s (broker unreachable).",
                queue_name,
            )
            return

        queue = await self._channel.declare_queue(queue_name, durable=True)
        for key in routing_keys:
            await queue.bind(self._exchange, routing_key=key)

        async def _on_message(message: AbstractIncomingMessage) -> None:
            async with message.process(requeue=False):
                raw_headers = {
                    str(k): str(v) for k, v in (message.headers or {}).items() if v is not None
                }
                parent_ctx = propagator.extract(carrier=raw_headers)
                with tracer.start_as_current_span(
                    f"rabbitmq.consume.{queue_name}",
                    context=parent_ctx,
                    kind=SpanKind.CONSUMER,
                ) as span:
                    span.set_attribute("messaging.system", "rabbitmq")
                    span.set_attribute("messaging.destination.name", queue_name)
                    span.set_attribute(
                        "messaging.rabbitmq.destination.routing_key",
                        message.routing_key or "",
                    )
                    payload = json.loads(message.body.decode("utf-8"))
                    await handler(payload)

        tag = await queue.consume(_on_message)
        self._consumer_tags.append((queue, tag))
        logger.info(
            "[RabbitMQ] Subscribed queue=%s bindings=%s",
            queue_name,
            routing_keys,
        )

    async def close(self) -> None:
        for queue, tag in self._consumer_tags:
            try:
                await queue.cancel(tag)
            except Exception:
                pass
        self._consumer_tags.clear()

        if self._channel and not self._channel.is_closed:
            await self._channel.close()
        if self._connection and not self._connection.is_closed:
            await self._connection.close()
        self._channel = None
        self._connection = None
        self._exchange = None


@lru_cache
def get_event_bus() -> EventBus:
    settings = get_settings()
    if settings.ENABLE_RABBITMQ:
        return RabbitMQEventBus(
            amqp_url=settings.RABBITMQ_URL,
            exchange_name=settings.RABBITMQ_EXCHANGE,
            fail_open=settings.RABBITMQ_FAIL_OPEN,
        )
    return NoOpEventBus()
