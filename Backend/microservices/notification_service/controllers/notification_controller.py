from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from microservices.notification_service.database import get_db
from microservices.notification_service.middleware import CurrentUser, get_current_user, require_admin
from microservices.notification_service.schemas import NotificationResponse
from microservices.notification_service.services import NotificationService

router = APIRouter(tags=["Notifications & Event Audit"])


@router.get("/api/notifications/my", response_model=list[NotificationResponse])
async def list_my_notifications(
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[NotificationResponse]:
    """Protected route: return RabbitMQ-delivered notifications for the current user."""
    return await NotificationService.list_user_notifications(db, current_user.id)


@router.patch("/api/notifications/{notification_id}/read", response_model=NotificationResponse)
async def mark_notification_read(
    notification_id: str,
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> NotificationResponse:
    """Protected route: mark a notification as read."""
    return await NotificationService.mark_as_read(db, notification_id, current_user.id, current_user.role)


@router.get("/api/admin/notifications", response_model=list[NotificationResponse])
async def admin_list_all_notifications(
    _admin: Annotated[CurrentUser, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[NotificationResponse]:
    """Admin-only protected route: audit all domain events consumed via RabbitMQ."""
    return await NotificationService.list_all_notifications(db)
