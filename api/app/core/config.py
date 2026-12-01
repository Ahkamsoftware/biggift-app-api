from enum import Enum
from typing import Optional, List
from pydantic import PostgresDsn, Field, SecretStr, AliasChoices, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Environment(str, Enum):
    LOCAL = "local"
    STAGING = "staging"
    PRODUCTION = "production"


class StorageProvider(str, Enum):
    CLOUDINARY = "cloudinary"
    S3 = "s3"


class AppConfig(BaseSettings):
    """Application-level configuration."""

    PROJECT_NAME: str = "BigGift"
    API_V1_STR: str = "/api/v1"
    ENV: Environment = Environment.LOCAL
    ALLOWED_HOSTS: List[str] = Field(default=["*"])  # Update in production
    CURRENCY_SYMBOL: str = "₹"
    REFUND_APPROVAL_THRESHOLD: float = 50000.0
    LOYALTY_POINTS_PER_100_CURRENCY: int = 1
    LOG_RETENTION_DAYS: int = 90
    MEDIA_CLEANUP_BATCH_SIZE: int = 100
    STORAGE_PROVIDER: StorageProvider = Field(default=StorageProvider.S3)
    
    # Shipping Configuration
    SHIPPING_BASE_COST: float = 100.0
    SHIPPING_PER_ITEM_COST: float = 20.0
    SHIPPING_FREE_THRESHOLD: float = 5000.0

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

    SECRET_KEY: str = Field(default="changeme_in_production")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 1 day
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    BACKEND_CORS_ORIGINS: List[str] = Field(default=["*"])  # Update in production
    RATELIMIT_DEFAULT: str = "100/minute"
    RATELIMIT_AUTH: str = "5/minute"

    SUPERADMIN_EMAIL: str = Field(default="superadmin@biggift.com")
    SUPERADMIN_PASSWORD: str = Field(default="admin123")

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

    EMAILS_FROM_EMAIL: Optional[str] = Field(default="noreply@biggift.com")
    EMAILS_FROM_NAME: Optional[str] = Field(default="BigGift")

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


class CeleryConfig(BaseSettings):
    """Celery configuration."""

    BROKER_URL: str = Field(default="redis://localhost:6379/0")
    RESULT_BACKEND: str = Field(default="redis://localhost:6379/0")

    model_config = SettingsConfigDict(env_prefix="CELERY_")


class Settings(
    AppConfig,
    DatabaseConfig,
    SecurityConfig,
    AWSConfig,
    EmailConfig,
    RazorpayConfig,
    CloudinaryConfig,
    CeleryConfig,
):
    """
    Main Settings class combining all layers.
    """

    @property
    def is_local(self) -> bool:
        return self.ENV == Environment.LOCAL

    model_config = SettingsConfigDict(
        case_sensitive=True, env_file=".env", env_file_encoding="utf-8", extra="ignore"
    )


settings = Settings()

# Diagnostic logging for Razorpay config
import logging
logger = logging.getLogger(__name__)
if not settings.KEY_ID:
    logger.warning("RAZORPAY_KEY_ID not found in environment or .env file")
else:
    logger.info(f"RAZORPAY_KEY_ID loaded: {settings.KEY_ID[:8]}***")
