from datetime import datetime
from typing import Any
from pydantic import BaseModel, ConfigDict


class NotificationResponse(BaseModel):
    id: str
    event_id: str
    event_type: str
    user_id: str | None = None
    title: str
    message: str
    payload: dict[str, Any]
    is_read: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
