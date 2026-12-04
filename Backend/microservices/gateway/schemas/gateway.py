from pydantic import BaseModel


class GatewayHealthResponse(BaseModel):
    status: str
    gateway: str
    downstream_services: dict[str, str]
