"""
Hero section storage: one row holding the draft and published documents, plus a
snapshot per publish so an earlier one can be restored.
"""

from datetime import datetime

from sqlalchemy import JSON, DateTime, ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func

from app.core.db import Base

CONFIG_ID = 1


class HeroConfig(Base):
    __tablename__ = "hero_config"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    draft: Mapped[dict] = mapped_column(JSON, nullable=False)
    published: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    # bumped on every change; writers must send the one they read
    revision: Mapped[int] = mapped_column(Integer, nullable=False, default=1, server_default="1")
    published_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now(), nullable=False)
    updated_by_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)


class HeroConfigRevision(Base):
    __tablename__ = "hero_config_revisions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    document: Mapped[dict] = mapped_column(JSON, nullable=False)
    published_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
    published_by_id: Mapped[int | None] = mapped_column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
