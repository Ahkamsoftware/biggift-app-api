"""
Unified dependencies module for core access.
Provides both sync and async database sessions and auth dependencies.
"""

from app.core.db import get_session
from app.auth.dependencies import (
    get_current_user,
    get_current_active_user,
    get_current_superuser,
)
from app.profiles.dependencies import get_current_user_profile
