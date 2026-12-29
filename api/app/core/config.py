from enum import Enum
import json
from typing import Optional, List, Any, Annotated
from pydantic import PostgresDsn, Field, SecretStr, AliasChoices, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict, NoDecode


class Environment(str, Enum):
    LOCAL = "local"
    STAGING = "staging"
    PRODUCTION = "production"


class StorageProvider(str, Enum):
    CLOUDINARY = "cloudinary"
    S3 = "s3"


class AppConfig(BaseSettings):
    """Application-level configuration."""

    PROJECT_NAME: str = Field(
        default="BigGift", validation_alias=AliasChoices("APP_PROJECT_NAME", "PROJECT_NAME")
    )
    API_V1_STR: str = Field(
        default="/api/v1", validation_alias=AliasChoices("APP_API_V1_STR", "API_V1_STR")
    )
    ENV: Environment = Field(
        default=Environment.LOCAL, validation_alias=AliasChoices("APP_ENV", "ENV")
    )
    ALLOWED_HOSTS: Annotated[List[str], NoDecode] = Field(
        default=["*"] , validation_alias=AliasChoices("APP_ALLOWED_HOSTS", "ALLOWED_HOSTS")
    )
    CURRENCY_SYMBOL: str = Field(
        default="₹", validation_alias=AliasChoices("APP_CURRENCY_SYMBOL", "CURRENCY_SYMBOL")
    )
    REFUND_APPROVAL_THRESHOLD: float = Field(
        default=50000.0,
        validation_alias=AliasChoices("APP_REFUND_APPROVAL_THRESHOLD", "REFUND_APPROVAL_THRESHOLD"),
    )
    LOYALTY_POINTS_PER_100_CURRENCY: int = Field(
        default=1,
        validation_alias=AliasChoices("APP_LOYALTY_POINTS_PER_100_CURRENCY", "LOYALTY_POINTS_PER_100_CURRENCY"),
    )
    LOG_RETENTION_DAYS: int = Field(
        default=90, validation_alias=AliasChoices("APP_LOG_RETENTION_DAYS", "LOG_RETENTION_DAYS")
    )
    MEDIA_CLEANUP_BATCH_SIZE: int = Field(
        default=100,
        validation_alias=AliasChoices("APP_MEDIA_CLEANUP_BATCH_SIZE", "MEDIA_CLEANUP_BATCH_SIZE"),
    )
    STORAGE_PROVIDER: StorageProvider = Field(
        default=StorageProvider.S3,
        validation_alias=AliasChoices("APP_STORAGE_PROVIDER", "STORAGE_PROVIDER"),
    )

    # Shipping Configuration
    SHIPPING_BASE_COST: float = Field(
        default=100.0, validation_alias=AliasChoices("APP_SHIPPING_BASE_COST", "SHIPPING_BASE_COST")
    )
    SHIPPING_PER_ITEM_COST: float = Field(
        default=20.0, validation_alias=AliasChoices("APP_SHIPPING_PER_ITEM_COST", "SHIPPING_PER_ITEM_COST")
    )
    SHIPPING_FREE_THRESHOLD: float = Field(
        default=5000.0,
        validation_alias=AliasChoices("APP_SHIPPING_FREE_THRESHOLD", "SHIPPING_FREE_THRESHOLD"),
    )

    @field_validator("ALLOWED_HOSTS", mode="before")
    @classmethod
    def parse_allowed_hosts(cls, v: Any) -> Any:
        if isinstance(v, str):
            raw = v.strip()
            if raw.startswith("["):
                return json.loads(raw)
            return [h.strip() for h in raw.split(",") if h.strip()]
        return v

    model_config = SettingsConfigDict(env_prefix="APP_")


class DatabaseConfig(BaseSettings):
    """Database connection and pool settings."""

    # PostgreSQL configuration (using asyncpg)
    # Example: postgresql+asyncpg://user:password@localhost:5432/dbname
    DATABASE_URL: str = Field(
        default="postgresql+asyncpg://postgres:postgres@localhost:5432/biggift_db",
        description="Primary PostgreSQL connection string",
        validation_alias=AliasChoices("DATABASE_URL", "DB_DATABASE_URL"),
    )
    DATABASE_URL_READ_REPLICA: Optional[str] = Field(
        default=None,
        description="Optional read-replica PostgreSQL connection string",
        validation_alias=AliasChoices(
            "DATABASE_URL_READ_REPLICA", "DB_DATABASE_URL_READ_REPLICA"
        ),
    )
    RUNTIME_DATABASE_URL: Optional[str] = Field(
        default=None,
        description="Restricted role used by the running app; migrations keep DATABASE_URL",
        validation_alias=AliasChoices("APP_DATABASE_URL"),
    )
    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10
    DB_TIMEOUT: int = 5  # Seconds

    model_config = SettingsConfigDict(env_prefix="DB_")

    @field_validator("DATABASE_URL", mode="after")
    @classmethod
    def assemble_db_url(cls, v: str) -> str:
        """Ensure the database URL uses the asyncpg driver for PostgreSQL."""
        if v and v.startswith("postgresql://"):
            return v.replace("postgresql://", "postgresql+asyncpg://", 1)
        if v and v.startswith("postgres://"):
            return v.replace("postgres://", "postgresql+asyncpg://", 1)
        return v


class SecurityConfig(BaseSettings):
    """Security sensitive configuration."""

    SECRET_KEY: str = Field(
        default="changeme_in_production",
        validation_alias=AliasChoices("SECURITY_SECRET_KEY", "SECRET_KEY"),
    )
    ALGORITHM: str = Field(
        default="HS256", validation_alias=AliasChoices("SECURITY_ALGORITHM", "ALGORITHM")
    )
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(
        default=60 * 24,
        validation_alias=AliasChoices(
            "SECURITY_ACCESS_TOKEN_EXPIRE_MINUTES", "ACCESS_TOKEN_EXPIRE_MINUTES"
        ),
    )
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(
        default=7,
        validation_alias=AliasChoices("SECURITY_REFRESH_TOKEN_EXPIRE_DAYS", "REFRESH_TOKEN_EXPIRE_DAYS"),
    )
    BACKEND_CORS_ORIGINS: Annotated[List[str], NoDecode] = Field(
        default=["*"],
        validation_alias=AliasChoices("SECURITY_BACKEND_CORS_ORIGINS", "BACKEND_CORS_ORIGINS"),
    )
    RATELIMIT_DEFAULT: str = Field(
        default="100/minute",
        validation_alias=AliasChoices("SECURITY_RATELIMIT_DEFAULT", "RATELIMIT_DEFAULT"),
    )
    RATELIMIT_AUTH: str = Field(
        default="5/minute",
        validation_alias=AliasChoices("SECURITY_RATELIMIT_AUTH", "RATELIMIT_AUTH"),
    )

    SUPERADMIN_EMAIL: str = Field(
        default="superadmin@biggift.com",
        validation_alias=AliasChoices("SECURITY_SUPERADMIN_EMAIL", "SUPERADMIN_EMAIL"),
    )
    SUPERADMIN_PASSWORD: str = Field(
        default="admin123",
        validation_alias=AliasChoices("SECURITY_SUPERADMIN_PASSWORD", "SUPERADMIN_PASSWORD"),
    )

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, v: Any) -> Any:
        """Accept either a JSON array string or comma-separated origins."""
        if isinstance(v, str):
            raw = v.strip()
            if raw.startswith("["):
                return json.loads(raw)
            return [origin.strip() for origin in raw.split(",") if origin.strip()]
        return v

    model_config = SettingsConfigDict(env_prefix="SECURITY_")


class AWSConfig(BaseSettings):
    """AWS S3 configuration."""

    AWS_ACCESS_KEY_ID: Optional[str] = Field(default=None, validation_alias=AliasChoices("AWS_ACCESS_KEY_ID"))
    AWS_SECRET_ACCESS_KEY: Optional[str] = Field(default=None, validation_alias=AliasChoices("AWS_SECRET_ACCESS_KEY"))
    AWS_REGION: str = Field(default="us-east-1", validation_alias=AliasChoices("AWS_REGION"))
    AWS_S3_BUCKET: str = Field(default="biggift-055394703628-us-east-1-an", validation_alias=AliasChoices("AWS_S3_BUCKET"))
    AWS_S3_ENDPOINT_URL: Optional[str] = Field(default=None, validation_alias=AliasChoices("AWS_S3_ENDPOINT_URL"))  # For localstack/minio

    model_config = SettingsConfigDict()


class EmailConfig(BaseSettings):
    """Email configuration."""

    EMAILS_FROM_EMAIL: Optional[str] = Field(
        default="noreply@biggift.com",
        validation_alias=AliasChoices("EMAIL_EMAILS_FROM_EMAIL", "EMAILS_FROM_EMAIL"),
    )
    EMAILS_FROM_NAME: Optional[str] = Field(
        default="BigGift",
        validation_alias=AliasChoices("EMAIL_EMAILS_FROM_NAME", "EMAILS_FROM_NAME"),
    )

    model_config = SettingsConfigDict(env_prefix="EMAIL_")


class RazorpayConfig(BaseSettings):
    """Razorpay payment gateway configuration."""

    KEY_ID: Optional[str] = Field(
        default=None, validation_alias=AliasChoices("RAZORPAY_KEY_ID", "KEY_ID")
    )
    KEY_SECRET: Optional[SecretStr] = Field(
        default=None, validation_alias=AliasChoices("RAZORPAY_KEY_SECRET", "KEY_SECRET")
    )
    WEBHOOK_SECRET: Optional[SecretStr] = Field(
        default=None,
        validation_alias=AliasChoices("RAZORPAY_WEBHOOK_SECRET", "WEBHOOK_SECRET"),
    )
    # Official Razorpay Webhook IP ranges
    ALLOWED_WEBHOOK_IPS: List[str] = Field(
        default=["52.66.253.111", "52.66.158.219", "52.66.241.252"]
    )

    model_config = SettingsConfigDict(env_prefix="RAZORPAY_")


class CloudinaryConfig(BaseSettings):
    """Cloudinary configuration."""

    CLOUD_NAME: Optional[str] = Field(
        default=None, validation_alias=AliasChoices("CLOUD_NAME", "CLOUDINARY_CLOUD_NAME")
    )
    API_KEY: Optional[str] = Field(
        default=None, validation_alias=AliasChoices("API_KEY", "CLOUDINARY_API_KEY")
    )
    API_SECRET: Optional[str] = Field(
        default=None, validation_alias=AliasChoices("API_SECRET", "CLOUDINARY_API_SECRET")
    )

    model_config = SettingsConfigDict(env_prefix="CLOUDINARY_")


class GoogleConfig(BaseSettings):
    """Google Places API (New) — live Google Maps reviews for the home page."""

    # Server-side key with "Places API (New)" enabled. Never sent to the browser.
    GOOGLE_PLACES_API_KEY: Optional[str] = Field(default=None)
    # Place ID of the BigGift Google Maps listing (ChIJ...).
    GOOGLE_PLACE_ID: Optional[str] = Field(default=None)
    # Seconds to cache Google's response (each call is billed).
    GOOGLE_REVIEWS_CACHE_TTL: int = Field(default=3600)

    model_config = SettingsConfigDict()


class CeleryConfig(BaseSettings):
    """Celery configuration."""

    BROKER_URL: str = Field(
        default="redis://localhost:6379/0",
        validation_alias=AliasChoices("CELERY_BROKER_URL", "REDIS_URL"),
    )
    RESULT_BACKEND: str = Field(
        default="redis://localhost:6379/0",
        validation_alias=AliasChoices("CELERY_RESULT_BACKEND", "REDIS_URL"),
    )

    model_config = SettingsConfigDict(env_prefix="CELERY_")


class InstagramConfig(BaseSettings):
    """Live Instagram posts on the home page."""

    # Long-lived token of the brand's Business/Creator account. Never sent to the browser.
    INSTAGRAM_ACCESS_TOKEN: Optional[str] = Field(default=None)
    # Seconds to cache the post list.
    INSTAGRAM_CACHE_TTL: int = Field(default=900)

    model_config = SettingsConfigDict()


class Settings(
    AppConfig,
    DatabaseConfig,
    SecurityConfig,
    AWSConfig,
    EmailConfig,
    RazorpayConfig,
    CloudinaryConfig,
    GoogleConfig,
    InstagramConfig,
    CeleryConfig,
):
    """
    Main Settings class combining all layers.
    """

    @property
    def is_local(self) -> bool:
        return self.ENV == Environment.LOCAL

    @model_validator(mode="after")
    def _refuse_default_secrets_in_production(self):
        """Never boot production with the well-known development secrets."""
        if self.ENV == Environment.PRODUCTION:
            weak = []
            if self.SECRET_KEY in ("changeme_in_production", "") or len(self.SECRET_KEY) < 32:
                weak.append("SECURITY_SECRET_KEY (set a random value of 32+ characters)")
            if self.SUPERADMIN_PASSWORD in ("admin123", ""):
                weak.append("SECURITY_SUPERADMIN_PASSWORD")
            if weak:
                raise ValueError("Refusing to start in production with default secrets: " + ", ".join(weak))
            if "*" in self.BACKEND_CORS_ORIGINS:
                raise ValueError(
                    "Refusing to start in production with wildcard CORS origin (*). "
                    "Set SECURITY_BACKEND_CORS_ORIGINS to the exact frontend origin(s)."
                )
        return self

    model_config = SettingsConfigDict(
        case_sensitive=True,
        env_prefix="",
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()

# Diagnostic logging for Razorpay config
import logging
logger = logging.getLogger(__name__)
if not settings.KEY_ID:
    logger.warning("RAZORPAY_KEY_ID not found in environment or .env file")
else:
    logger.info(f"RAZORPAY_KEY_ID loaded: {settings.KEY_ID[:8]}***")
