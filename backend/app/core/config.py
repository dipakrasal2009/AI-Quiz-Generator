from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "AI Quiz Generator & Intelligent Performance Analyzer"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    API_V1_PREFIX: str = "/api"

    SECRET_KEY: str = "dev-insecure-change-me-in-production-use-env-file"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    DATABASE_URL: str = "sqlite:///./ai_quiz_generator.db"
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = "llama-3.3-70b-versatile"
    GROQ_TIMEOUT_SECONDS: int = 45
    GROQ_MAX_RETRIES: int = 2

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def is_groq_configured(self) -> bool:
        key = (self.GROQ_API_KEY or "").strip()
        return bool(key) and key != "your_groq_api_key_here"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
