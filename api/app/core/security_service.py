"""
Security Service

Handles security alerts, audit logging of sensitive actions,
and potential threat notifications.
"""

import logging
from typing import Dict, Any, Optional
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.db import Base
from sqlalchemy import Integer, String, DateTime, JSON
from sqlalchemy.orm import Mapped, mapped_column

logger = logging.getLogger(__name__)


class SecurityAlert(Base):
    """
    Audit log for security-critical events (tampering, quota bypass attempts, etc.)
    """

    __tablename__ = "security_alerts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    alert_type: Mapped[str] = mapped_column(
        String(50), index=True
    )  # TAMPER_DETECTED, QUOTA_BYPASS, AUTH_FAILURE
    severity: Mapped[str] = mapped_column(
        String(20), default="HIGH"
    )  # INFO, MEDIUM, HIGH, CRITICAL
    description: Mapped[str] = mapped_column(String(500))
    metadata_json: Mapped[dict] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class SecurityService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def trigger_alert(
        self,
        alert_type: str,
        description: str,
        severity: str = "HIGH",
        metadata: Optional[Dict[str, Any]] = None,
    ) -> SecurityAlert:
        """
        Record a security alert and log it prominently.
        """
        alert = SecurityAlert(
            alert_type=alert_type,
            severity=severity,
            description=description,
            metadata_json=metadata or {},
            created_at=datetime.utcnow(),
        )
        self.db.add(alert)
        await self.db.commit()

        # Log to standard output/file as well
        log_msg = f"SECURITY ALERT [{severity}] {alert_type}: {description}"
        if metadata:
            log_msg += f" | Metadata: {metadata}"

        if severity in ["HIGH", "CRITICAL"]:
            logger.critical(log_msg)
        else:
            logger.warning(log_msg)

        return alert
