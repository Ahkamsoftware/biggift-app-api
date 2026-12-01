import asyncio
import logging
import sys
from pathlib import Path

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import settings
from app.core.models import SystemSetting
from app.core.db import Base, AsyncSessionLocal

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

INITIAL_SETTINGS = [
    # SMTP Settings
    {
        "key": "EMAIL:USE_SMTP",
        "value": False,
        "group": "SMTP",
        "description": "Toggle between Resend (False) and SMTP (True)",
        "is_secret": False,
    },
    {
        "key": "EMAIL:SMTP_HOST",
        "value": "smtp.mailgun.org",
        "group": "SMTP",
        "description": "SMTP Host address",
        "is_secret": False,
    },
    {
        "key": "EMAIL:SMTP_PORT",
        "value": 587,
        "group": "SMTP",
        "description": "SMTP Port",
        "is_secret": False,
    },
    {
        "key": "EMAIL:SMTP_USER",
        "value": "",
        "group": "SMTP",
        "description": "SMTP Username",
        "is_secret": False,
    },
    {
        "key": "EMAIL:SMTP_PASSWORD",
        "value": "",
        "group": "SMTP",
        "description": "SMTP Password",
        "is_secret": True,
    },
    # Platform Settings
    {
        "key": "PLATFORM:NAME",
        "value": "BigWish",
        "group": "PLATFORM",
        "description": "Public name of the platform",
        "is_secret": False,
    },
    {
        "key": "PLATFORM:SUPPORT_EMAIL",
        "value": "support@bigwish.com",
        "group": "PLATFORM",
        "description": "Customer support email address",
        "is_secret": False,
    },
    # Security Settings
    {
        "key": "SECURITY:SESSION_TIMEOUT",
        "value": 30,
        "group": "SECURITY",
        "description": "Session timeout in minutes",
        "is_secret": False,
    },
    {
        "key": "SECURITY:MAX_LOGIN_ATTEMPTS",
        "value": 5,
        "group": "SECURITY",
        "description": "Maximum failed login attempts before lockout",
        "is_secret": False,
    },
]


async def seed_settings():
    async with AsyncSessionLocal() as db:
        for s_data in INITIAL_SETTINGS:
            # Check if exists
            from sqlalchemy import select

            result = await db.execute(
                select(SystemSetting).where(SystemSetting.key == s_data["key"])
            )
            if result.scalar_one_or_none():
                logger.info(f"Setting {s_data['key']} already exists, skipping.")
                continue

            setting = SystemSetting(**s_data)
            db.add(setting)

        await db.commit()
        logger.info("Successfully seeded initial system settings.")


if __name__ == "__main__":
    asyncio.run(seed_settings())
