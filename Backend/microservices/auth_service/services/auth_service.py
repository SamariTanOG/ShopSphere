import secrets
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from microservices.auth_service.models.user import UserModel
from microservices.auth_service.schemas.auth import (
    AuthTokenResponse,
    ForgotPasswordResponse,
    SignInRequest,
    SignUpRequest,
    SocialAuthRequest,
    UserResponse,
)
from shared.events import UserRegisteredEvent, get_event_bus
from shared.security import create_access_token, hash_password, verify_password


class AuthService:
    """Business logic for user registration, authentication, and RBAC."""

    @staticmethod
    def _build_token_response(user: UserModel) -> AuthTokenResponse:
        token = create_access_token(
            {"sub": user.id, "email": user.email, "name": user.name, "role": user.role}
        )
        return AuthTokenResponse(
            access_token=token,
            user=UserResponse.model_validate(user),
        )

    @staticmethod
    async def seed_default_users(db: AsyncSession) -> None:
        """Seed demo customer & admin accounts matching frontend quick-demo credentials."""
        defaults = [
            {
                "id": "user-default-1",
                "name": "Alex Morgan",
                "email": "alex.morgan@shopsphere.io",
                "hashed_password": hash_password("ShopSphere2026!"),
                "role": "customer",
            },
            {
                "id": "admin-1",
                "name": "SuperAdmin",
                "email": "admin@shopsphere.io",
                "hashed_password": hash_password("AdminSphere2026!"),
                "role": "admin",
            },
        ]
        for account in defaults:
            existing = await db.scalar(select(UserModel).where(UserModel.email == account["email"]))
            if existing is None:
                db.add(UserModel(**account))
        await db.commit()

    @classmethod
    async def register(cls, db: AsyncSession, payload: SignUpRequest) -> AuthTokenResponse:
        normalized_email = payload.email.lower()
        existing = await db.scalar(select(UserModel).where(UserModel.email == normalized_email))
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists",
            )

        user = UserModel(
            name=payload.name.strip(),
            email=normalized_email,
            hashed_password=hash_password(payload.password),
            role="customer",
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)

        # Future RabbitMQ scope: emits `user.registered` event for notification/welcome workflows
        await get_event_bus().publish(
            "user.registered",
            UserRegisteredEvent(
                user_id=user.id,
                email=user.email,
                name=user.name,
                role=user.role,
            ),
        )
        return cls._build_token_response(user)

    @classmethod
    async def authenticate(cls, db: AsyncSession, payload: SignInRequest) -> AuthTokenResponse:
        normalized_email = payload.email.lower()
        user = await db.scalar(select(UserModel).where(UserModel.email == normalized_email))
        if user is None or not verify_password(payload.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is deactivated",
            )
        return cls._build_token_response(user)

    @classmethod
    async def social_authenticate(cls, db: AsyncSession, payload: SocialAuthRequest) -> AuthTokenResponse:
        email = (payload.email or f"shopper@{payload.provider.lower()}.com").lower()
        name = payload.name or f"{payload.provider} Shopper"
        user = await db.scalar(select(UserModel).where(UserModel.email == email))
        if user is None:
            user = UserModel(
                name=name,
                email=email,
                hashed_password=hash_password(secrets.token_urlsafe(24)),
                role="customer",
            )
            db.add(user)
            await db.commit()
            await db.refresh(user)

            await get_event_bus().publish(
                "user.registered",
                UserRegisteredEvent(
                    user_id=user.id,
                    email=user.email,
                    name=user.name,
                    role=user.role,
                ),
            )
        return cls._build_token_response(user)

    @staticmethod
    async def get_profile(db: AsyncSession, user_id: str) -> UserResponse:
        user = await db.scalar(select(UserModel).where(UserModel.id == user_id))
        if user is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        return UserResponse.model_validate(user)

    @staticmethod
    async def list_users(db: AsyncSession) -> list[UserResponse]:
        result = await db.scalars(select(UserModel).order_by(UserModel.created_at.desc()))
        return [UserResponse.model_validate(u) for u in result.all()]

    @staticmethod
    async def request_password_reset(email: str) -> ForgotPasswordResponse:
        return ForgotPasswordResponse(
            message="If an account exists for this email, a password reset link has been dispatched.",
            email=email,
        )
