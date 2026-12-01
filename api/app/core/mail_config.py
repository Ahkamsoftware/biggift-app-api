from typing import Optional
from pydantic import Field, EmailStr, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from fastapi_mail import ConnectionConfig


class MailConfig(BaseSettings):
    """SMTP Configuration for FastAPI-Mail"""

    MAIL_USERNAME: str = Field(description="SMTP username", default="")
    MAIL_PASSWORD: SecretStr = Field(description="SMTP password", default=SecretStr(""))
    MAIL_FROM: EmailStr = Field(
        description="Sender email address", default="noreply@biggift.com"
    )
    MAIL_PORT: int = Field(default=587, description="SMTP port")
    MAIL_SERVER: str = Field(description="SMTP server host", default="")
    MAIL_FROM_NAME: str = Field(default="BigGift", description="Sender display name")
    MAIL_STARTTLS: bool = Field(default=True, description="Enable STARTTLS")
    MAIL_SSL_TLS: bool = Field(default=False, description="Enable SSL/TLS")
    USE_CREDENTIALS: bool = Field(default=True, description="Use SMTP credentials")
    VALIDATE_CERTS: bool = Field(default=True, description="Validate SMTP certificates")

    model_config = SettingsConfigDict(
        env_file=".env", env_file_encoding="utf-8", extra="ignore", case_sensitive=True
    )

    def get_fastapi_mail_config(self) -> ConnectionConfig:
        """Returns FastAPI-Mail ConnectionConfig object"""
        return ConnectionConfig(
            MAIL_USERNAME=self.MAIL_USERNAME,
            MAIL_PASSWORD=self.MAIL_PASSWORD,
            MAIL_FROM=self.MAIL_FROM,
            MAIL_PORT=self.MAIL_PORT,
            MAIL_SERVER=self.MAIL_SERVER,
            MAIL_FROM_NAME=self.MAIL_FROM_NAME,
            MAIL_STARTTLS=self.MAIL_STARTTLS,
            MAIL_SSL_TLS=self.MAIL_SSL_TLS,
            USE_CREDENTIALS=self.USE_CREDENTIALS,
            VALIDATE_CERTS=self.VALIDATE_CERTS,
        )


# Singleton instance
mail_settings = MailConfig()
