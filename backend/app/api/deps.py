from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.exceptions import AppException
from app.core.security import decode_access_token
from app.database.session import get_db
from app.models.user import User
from app.repositories.user_repo import UserRepository

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not credentials or credentials.scheme.lower() != "bearer":
        raise AppException(
            message="Authentication credentials were not provided.",
            status_code=401,
            code="NOT_AUTHENTICATED",
        )

    payload = decode_access_token(credentials.credentials)
    if not payload or "sub" not in payload:
        raise AppException(
            message="Invalid or expired authentication token.",
            status_code=401,
            code="INVALID_TOKEN",
        )

    try:
        user_id = int(payload["sub"])
    except (TypeError, ValueError):
        raise AppException(
            message="Invalid authentication token payload.",
            status_code=401,
            code="INVALID_TOKEN",
        )

    user = UserRepository().get_by_id(db, user_id)
    if not user:
        raise AppException(
            message="User account no longer exists.",
            status_code=401,
            code="USER_NOT_FOUND",
        )

    return user
