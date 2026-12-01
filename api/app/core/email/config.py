"""
Email Service Configuration

Configuration settings for email delivery, SMTP integration,
and test mode behavior.
"""

from typing import Optional
from pydantic import EmailStr, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class EmailServiceConfig(BaseSettings):
    """Email service configuration from environment"""
    
    # Email Sender Configuration
    EMAIL_FROM_ADDRESS: EmailStr = Field(
        default="noreply@biggift.com",
        description="Default sender email address"
    )
    EMAIL_FROM_NAME: str = Field(
        default="BigGift",
        description="Default sender name"
    )
    
    # Test Mode Configuration
    EMAIL_TEST_MODE_ENABLED: bool = Field(
        default=False,
        description="Global test mode toggle (overrides per-request flag)"
    )
    EMAIL_TEST_RECIPIENT: Optional[EmailStr] = Field(
        default=None,
        description="Default test recipient email (fallback if not provided in request)"
    )
    
    # Frontend Configuration
    FRONTEND_BASE_URL: str = Field(
        default="https://biggift.com",
        description="Frontend base URL for generating links"
    )
    
    # Retry Configuration
    EMAIL_MAX_RETRIES: int = Field(
        default=3,
        description="Maximum retry attempts for failed emails"
    )
    EMAIL_RETRY_DELAY_SECONDS: int = Field(
        default=5,
        description="Delay between retry attempts"
    )
    
    # Logging
    EMAIL_LOG_LEVEL: str = Field(
        default="INFO",
        description="Log level for email operations"
    )
    EMAIL_LOG_FULL_BODY: bool = Field(
        default=False,
        description="Whether to log full email body (disable in production)"
    )
    
    # Platform Configuration
    PLATFORM_NAME: str = Field(
        default="BigGift",
        description="Platform display name"
    )
    SUPPORT_EMAIL: EmailStr = Field(
        default="support@biggift.com",
        description="Support contact email"
    )
    COMPANY_LOGO_URL: str = Field(
        default="https://biggift.com/logo.png",
        description="Company logo URL for emails"
    )
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


# Singleton instance
email_config = EmailServiceConfig()
