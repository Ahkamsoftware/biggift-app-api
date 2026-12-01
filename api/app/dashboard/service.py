import asyncio
import hashlib
import json
from typing import Optional, Set
from sqlalchemy.ext.asyncio import AsyncSession

from app.users.enums import UserType
from app.dashboard.rbac import DashboardRBAC
from app.dashboard.metrics_service import MetricsService
from app.dashboard.task_service import TaskService
from app.dashboard.activity_service import ActivityService
from app.dashboard.product_service import ProductService
from app.dashboard.schemas import DashboardData, DashboardResponse
from app.core.cache import cache_service


class DashboardService:
    @staticmethod
    async def get_dashboard_data(
        db: AsyncSession,
        user_role: UserType,
        user_permissions: Set[str],
        vendor_id: Optional[int] = None
    ) -> DashboardResponse:
        # Determine allowed widgets
        widgets = DashboardRBAC.get_allowed_widgets(user_role, user_permissions)
        
        # Check cache
        cache_key = DashboardService._generate_cache_key(user_role, user_permissions, vendor_id)
        cached_data = await cache_service.get(cache_key)
        if cached_data:
            return DashboardResponse(data=DashboardData(**cached_data))

        # Sequential execution of allowed services (AsyncSession does not support concurrent ops)
        metrics = None
        if "metrics" in widgets:
            metrics = await MetricsService.get_metrics(db, vendor_id, user_role.value)

        pending_tasks = None
        if "pending_tasks" in widgets:
            pending_tasks = await TaskService.get_pending_tasks(db, vendor_id, user_role.value)

        recent_activities = None
        if "recent_activities" in widgets:
            recent_activities = await ActivityService.get_recent_activities(db, vendor_id)

        top_products = None
        if "top_products" in widgets:
            top_products = await ProductService.get_top_products(db, vendor_id)

        # Build dashboard data
        data = DashboardData(
            metrics=metrics,
            pending_tasks=pending_tasks,
            recent_activities=recent_activities,
            top_products=top_products
        )
        
        # Cache the result (role-aware and vendor-aware)
        # Metrics: 5m, Task: 2m, Products: 10m. We take the min (2m) for general dashboard cache.
        # Activities are not cached in the request, but for dashboard we can cache briefly.
        await cache_service.set(cache_key, data.model_dump(), ttl=120)

        return DashboardResponse(data=data)

    @staticmethod
    def _generate_cache_key(role: UserType, permissions: Set[str], vendor_id: Optional[int]) -> str:
        perm_hash = hashlib.md5("|".join(sorted(permissions)).encode()).hexdigest()[:8]
        return f"dashboard:{role.value}:{vendor_id or 0}:{perm_hash}"
