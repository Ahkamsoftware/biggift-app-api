"""The refreshed Instagram token. A long-lived token dies after 60 days unless renewed."""

from datetime import datetime

from sqlalchemy import DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class InstagramToken(Base):
    __tablename__ = "instagram_token"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    token: Mapped[str] = mapped_column(Text, nullable=False)
    # which INSTAGRAM_ACCESS_TOKEN this was renewed from; a new one in the env wins
    source_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    refreshed_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
