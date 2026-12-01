import logging
import json
from typing import Any, Dict, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from app.core.models import SystemSetting, SystemSettingAudit
from app.core.config import settings

logger = logging.getLogger(__name__)


class SettingsService:
    """
    Service for managing dynamic system settings with caching.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_setting(self, key: str, default: Any = None) -> Any:
        """
        Get a setting value by key. Checks database.
        """
        # Try Database
        result = await self.db.execute(
            select(SystemSetting).where(SystemSetting.key == key)
        )
        setting_obj = result.scalar_one_or_none()

        if setting_obj:
            return setting_obj.value

        # Return default if not found
        return default

    async def get_group_settings(self, group: str) -> Dict[str, Any]:
        """
        Get all settings for a specific group as a dictionary.
        """
        result = await self.db.execute(
            select(SystemSetting).where(SystemSetting.group == group)
        )
        settings_list = result.scalars().all()
        return {s.key: s.value for s in settings_list}

    async def update_setting(
        self,
        key: str,
        value: Any,
        changed_by: int,
        ip_address: Optional[str] = None,
        description: Optional[str] = None,
    ) -> Optional[SystemSetting]:
        """
        Update a setting value, record audit log, and invalidate cache.
        """
        result = await self.db.execute(
            select(SystemSetting).where(SystemSetting.key == key)
        )
        setting_obj = result.scalar_one_or_none()

        if not setting_obj:
            logger.error(f"Attempted to update non-existent setting: {key}")
            return None

        # Record Audit Log
        audit = SystemSettingAudit(
            setting_id=setting_obj.id,
            key=key,
            old_value=setting_obj.value,
            new_value=value,
            changed_by=changed_by,
            ip_address=ip_address,
        )
        self.db.add(audit)

        # Update Value
        setting_obj.value = value
        if description:
            setting_obj.description = description

        await self.db.commit()
        await self.db.refresh(setting_obj)

        logger.info(f"Updated system setting: {key} (Audit ID: {audit.id})")
        return setting_obj

    async def create_setting(
        self,
        key: str,
        value: Any,
        group: str,
        description: Optional[str] = None,
        is_secret: bool = False,
    ) -> SystemSetting:
        """
        Create a new system setting.
        """
        setting = SystemSetting(
            key=key,
            value=value,
            group=group,
            description=description,
            is_secret=is_secret,
        )
        self.db.add(setting)
        await self.db.commit()
        await self.db.refresh(setting)
        return setting

    async def list_all_settings(
        self, group: Optional[str] = None
    ) -> List[SystemSetting]:
        """
        List all settings, optionally filtered by group.
        """
        query = select(SystemSetting)
        if group:
            query = query.where(SystemSetting.group == group)

        result = await self.db.execute(
            query.order_by(SystemSetting.group, SystemSetting.key)
        )
        return list(result.scalars().all())
