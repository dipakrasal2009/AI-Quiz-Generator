from typing import Any, Optional
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class AppException(Exception):
    def __init__(
        self,
        message: str,
        status_code: int = 400,
        code: str = "APP_ERROR",
        details: Optional[Any] = None,
    ) -> None:
        self.message = message
        self.status_code = status_code
        self.code = code
        self.details = details
        super().__init__(message)


class AIConfigurationError(AppException):
    def __init__(self, message: str = "Groq API key is not configured.") -> None:
        super().__init__(message=message, status_code=503, code="AI_NOT_CONFIGURED")


class AIServiceError(AppException):
    def __init__(self, message: str = "Failed to communicate with Groq AI service.", status_code: int = 502) -> None:
        super().__init__(message=message, status_code=status_code, code="AI_SERVICE_ERROR")


class AIRateLimitError(AppException):
    def __init__(self, message: str = "Groq API rate limit exceeded. Please wait and retry.") -> None:
        super().__init__(message=message, status_code=429, code="AI_RATE_LIMIT")


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppException)
    async def handle_app_exception(_: Request, exc: AppException) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "detail": exc.message,
                "code": exc.code,
                "details": exc.details,
            },
        )

    @app.exception_handler(HTTPException)
    async def handle_http_exception(_: Request, exc: HTTPException) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": exc.detail, "code": "HTTP_ERROR"},
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_exception(_: Request, exc: RequestValidationError) -> JSONResponse:
        errors = []
        for err in exc.errors():
            loc = ".".join(str(part) for part in err.get("loc", []) if part != "body")
            errors.append({"field": loc, "message": err.get("msg", "Invalid input")})
        return JSONResponse(
            status_code=422,
            content={
                "detail": errors[0]["message"] if errors else "Validation failed",
                "code": "VALIDATION_ERROR",
                "errors": errors,
            },
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_exception(_: Request, exc: Exception) -> JSONResponse:
        return JSONResponse(
            status_code=500,
            content={
                "detail": "An unexpected internal server error occurred.",
                "code": "INTERNAL_SERVER_ERROR",
            },
        )
