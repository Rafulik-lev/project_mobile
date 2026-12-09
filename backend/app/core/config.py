from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

# Вычисляем абсолютный путь до корня проекта (где лежит .env)
# __file__ -> app/core/config.py
# .parent -> app/core/
# .parent.parent -> app/
# .parent.parent.parent -> корень проекта (project/)
BASE_DIR = Path(__file__).resolve().parent.parent.parent
ENV_FILE = BASE_DIR / ".env"

class Settings(BaseSettings):
    TIMEZONE_OFFSET: int = 3
    DATABASE_URL: str
    REDIS_URL: str = "redis://redis:6379/0"
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 120
    OPENAI_API_KEY: str = ""
    AI_MODEL: str = "gpt-4o-mini"
    AI_PROVIDER: str = "openai"

    # Явно указываем путь к файлу
    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore"  # Игнорировать лишние переменные, если они есть
    )

settings = Settings()