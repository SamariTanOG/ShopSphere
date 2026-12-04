import httpx
from fastapi import HTTPException, Request, Response, status

from shared.config import get_settings
from shared.telemetry import set_span_attributes


class ProxyService:
    """Routes incoming API Gateway requests to target downstream microservices."""

    @staticmethod
    def resolve_target_url(path: str) -> str:
        settings = get_settings()
        if path.startswith("/api/auth"):
            return settings.AUTH_SERVICE_URL
        if path.startswith("/api/products") or path.startswith("/api/wishlist"):
            return settings.CATALOG_SERVICE_URL
        if path.startswith("/api/payments") or path.startswith("/api/admin/payments"):
            return settings.PAYMENT_SERVICE_URL
        if path.startswith("/api/notifications") or path.startswith("/api/admin/notifications"):
            return settings.NOTIFICATION_SERVICE_URL
        if (
            path.startswith("/api/cart")
            or path.startswith("/api/orders")
            or path.startswith("/api/admin")
        ):
            return settings.ORDER_SERVICE_URL
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No microservice registered for route '{path}'",
        )

    @classmethod
    async def forward(cls, request: Request, client: httpx.AsyncClient) -> Response:
        base_url = cls.resolve_target_url(request.url.path)
        target_url = f"{base_url}{request.url.path}"
        if request.url.query:
            target_url = f"{target_url}?{request.url.query}"

        set_span_attributes({"gateway.target_base_url": base_url, "gateway.target_url": target_url})

        headers = {
            k: v
            for k, v in request.headers.items()
            if k.lower() not in {"host", "content-length"}
        }
        if hasattr(request.state, "request_id"):
            headers["X-Request-ID"] = request.state.request_id

        body = await request.body()
        try:
            upstream = await client.request(
                method=request.method,
                url=target_url,
                headers=headers,
                content=body,
            )
        except httpx.RequestError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Downstream service unavailable: {exc}",
            ) from exc

        excluded_headers = {"content-encoding", "transfer-encoding", "connection", "content-length"}
        resp_headers = {
            k: v for k, v in upstream.headers.items() if k.lower() not in excluded_headers
        }
        return Response(
            content=upstream.content,
            status_code=upstream.status_code,
            headers=resp_headers,
            media_type=upstream.headers.get("content-type"),
        )

    @staticmethod
    async def check_downstream_health(client: httpx.AsyncClient) -> dict[str, str]:
        settings = get_settings()
        targets = {
            "auth_service": f"{settings.AUTH_SERVICE_URL}/health",
            "catalog_service": f"{settings.CATALOG_SERVICE_URL}/health",
            "order_service": f"{settings.ORDER_SERVICE_URL}/health",
            "payment_service": f"{settings.PAYMENT_SERVICE_URL}/health",
            "notification_service": f"{settings.NOTIFICATION_SERVICE_URL}/health",
        }
        results: dict[str, str] = {}
        for name, url in targets.items():
            try:
                resp = await client.get(url, timeout=2.0)
                results[name] = "healthy" if resp.status_code == 200 else f"unhealthy ({resp.status_code})"
            except httpx.RequestError:
                results[name] = "unreachable"
        return results
