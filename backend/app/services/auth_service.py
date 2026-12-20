from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.repositories.user_repo import UserRepository
from app.schemas.auth import TokenResponse, UserLoginRequest, UserRegisterRequest, UserResponse


class AuthService:
    def __init__(self) -> None:
        self.user_repo = UserRepository()

    def register(self, db: Session, payload: UserRegisterRequest) -> TokenResponse:
        existing = self.user_repo.get_by_email(db, payload.email)
        if existing:
            raise AppException(
                message="An account with this email address already exists.",
                status_code=409,
                code="EMAIL_ALREADY_EXISTS",
            )

        hashed = hash_password(payload.password)
        user = self.user_repo.create(
            db=db,
            full_name=payload.full_name,
            email=payload.email,
            hashed_password=hashed,
        )
        token = create_access_token(subject=user.id, extra_claims={"email": user.email})
        return TokenResponse(access_token=token, user=UserResponse.model_validate(user))

    def login(self, db: Session, payload: UserLoginRequest) -> TokenResponse:
        user = self.user_repo.get_by_email(db, payload.email)
        if not user or not verify_password(payload.password, user.hashed_password):
            raise AppException(
                message="Invalid email or password. Please check your credentials and try again.",
                status_code=401,
                code="INVALID_CREDENTIALS",
            )

        token = create_access_token(subject=user.id, extra_claims={"email": user.email})
        return TokenResponse(access_token=token, user=UserResponse.model_validate(user))

    def get_profile(self, user: User) -> UserResponse:
        return UserResponse.model_validate(user)
