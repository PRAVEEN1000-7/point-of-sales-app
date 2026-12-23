"""Application configuration, loaded from environment variables / .env file."""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # Database
    database_url: str = (
        "postgresql+psycopg2://mecandria_pos:CHANGE_ME@localhost:5432/mecandria_pos"
    )

    # Auth / JWT
    secret_key: str = "CHANGE_ME_TO_A_LONG_RANDOM_STRING"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 720

    # CORS
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Uploads
    upload_dir: str = "static/uploads"
    public_base_url: str = "http://localhost:8000"

    # Seed data
    default_admin_name: str = "Super Admin"
    default_admin_email: str = "admin@mecandria.com"
    default_admin_password: str = "Admin@123"

    seed_sample_cashier: bool = True
    default_cashier_name: str = "Demo Cashier"
    default_cashier_email: str = "cashier@mecandria.com"
    default_cashier_password: str = "Cashier@123"

    seed_sample_products: bool = True
    auto_seed: bool = True

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
