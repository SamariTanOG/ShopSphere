from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from microservices.auth_service.database import get_db
from microservices.auth_service.middleware import CurrentUser, get_current_user, require_admin
from microservices.auth_service.schemas import (
    AuthTokenResponse,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    SignInRequest,
    SignUpRequest,
    SocialAuthRequest,
    UserResponse,
)
from microservices.auth_service.services import AuthService

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/signup", response_model=AuthTokenResponse, status_code=status.HTTP_201_CREATED)
async def signup(
    payload: SignUpRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthTokenResponse:
    """Register a new customer account and issue a JWT token."""
    return await AuthService.register(db, payload)


@router.post("/signin", response_model=AuthTokenResponse)
async def signin(
    payload: SignInRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthTokenResponse:
    """Authenticate with email and password."""
    return await AuthService.authenticate(db, payload)


@router.post("/social", response_model=AuthTokenResponse)
async def social_auth(
    payload: SocialAuthRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthTokenResponse:
    """Sign in or register via Google, Apple, or GitHub provider flow."""
    return await AuthService.social_authenticate(db, payload)


@router.post("/forgot-password", response_model=ForgotPasswordResponse)
async def forgot_password(payload: ForgotPasswordRequest) -> ForgotPasswordResponse:
    """Trigger a password reset workflow."""
    return await AuthService.request_password_reset(payload.email)


@router.get("/me", response_model=UserResponse)
async def get_me(
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> UserResponse:
    """Protected route: return the currently authenticated user's profile."""
    return await AuthService.get_profile(db, current_user.id)


@router.get("/users", response_model=list[UserResponse])
async def list_all_users(
    _admin: Annotated[CurrentUser, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[UserResponse]:
    """Admin-only protected route: list all registered user accounts."""
    return await AuthService.list_users(db)
