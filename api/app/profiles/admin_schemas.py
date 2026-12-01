from pydantic import BaseModel, EmailStr, Field, field_validator, computed_field
from typing import Optional
import re
from zoneinfo import available_timezones


class LocationSchema(BaseModel):
    city: Optional[str] = None
    country: Optional[str] = None


class ProfileImageSchema(BaseModel):
    url: Optional[str] = None


class AdminProfileResponse(BaseModel):
    id: int
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: EmailStr
    phone: Optional[str] = None
    bio: Optional[str] = None
    timezone: str = "UTC"

    # Hidden source fields for computed properties
    profile_image_url: Optional[str] = Field(None, exclude=True)
    city: Optional[str] = Field(None, exclude=True)
    country: Optional[str] = Field(None, exclude=True)

    @computed_field
    @property
    def full_name(self) -> str:
        if self.first_name and self.last_name:
            return f"{self.first_name} {self.last_name}"
        return self.first_name or self.last_name or "Admin User"

    @computed_field
    @property
    def location(self) -> LocationSchema:
        return LocationSchema(
            city=self.city,
            country=self.country
        )

    @computed_field
    @property
    def profile_image(self) -> ProfileImageSchema:
        return ProfileImageSchema(
            url=self.profile_image_url
        )

    class Config:
        from_attributes = True


class AdminProfileUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    bio: Optional[str] = None
    city: Optional[str] = Field(None, max_length=100)
    country: Optional[str] = Field(None, max_length=100)
    timezone: Optional[str] = Field(None, max_length=100)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        # Basic E.164-ish validation
        if not re.match(r"^\+?[1-9]\d{1,14}$", v):
            raise ValueError("Invalid phone format. Use E.164 format (e.g. +1234567890)")
        return v

    @field_validator("timezone")
    @classmethod
    def validate_timezone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        if v not in available_timezones():
            raise ValueError("Invalid timezone string")
        return v
