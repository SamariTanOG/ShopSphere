from fastapi import APIRouter, Request, Response

from microservices.gateway.schemas import GatewayHealthResponse
from microservices.gateway.services import ProxyService

router = APIRouter()


@router.get("/health", response_model=GatewayHealthResponse, tags=["Health"])
async def gateway_health(request: Request) -> GatewayHealthResponse:
    """Aggregate health status across the API Gateway and all downstream microservices."""
    downstream = await ProxyService.check_downstream_health(request.app.state.http_client)
    overall = "healthy" if all(v == "healthy" for v in downstream.values()) else "degraded"
    return GatewayHealthResponse(
        status=overall,
        gateway="shopsphere-api-gateway",
        downstream_services=downstream,
    )


@router.api_route(
    "/api/{full_path:path}",
    methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    tags=["Gateway Proxy"],
    include_in_schema=False,
)
async def proxy_api_requests(full_path: str, request: Request) -> Response:  # noqa: ARG001
    """Forward `/api/*` requests to the owning ShopSphere microservice."""
    return await ProxyService.forward(request, request.app.state.http_client)
