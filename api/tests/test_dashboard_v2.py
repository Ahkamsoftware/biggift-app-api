import asyncio
import json
from unittest.mock import AsyncMock, MagicMock
from decimal import Decimal
from datetime import datetime

from app.users.enums import UserType
from app.dashboard.service import DashboardService
from app.dashboard.schemas import DashboardResponse

async def test_dashboard_logic():
    print("Testing Dashboard Aggregator Logic...")
    
    # Mock DB Session
    db = AsyncMock()
    
    # Mock current user roles and permissions
    user_role = UserType.SUPER_ADMIN
    user_permissions = {
        "DASHBOARD:VIEW_METRICS",
        "DASHBOARD:VIEW_TASKS",
        "DASHBOARD:VIEW_ACTIVITIES",
        "DASHBOARD:VIEW_PRODUCTS"
    }
    
    # We won't actually run the services because they involve complex SQL
    # But we can test the DashboardService structure if we mock the sub-services
    
    from app.dashboard.metrics_service import MetricsService
    from app.dashboard.task_service import TaskService
    from app.dashboard.activity_service import ActivityService
    from app.dashboard.product_service import ProductService
    
    MetricsService.get_metrics = AsyncMock(return_value=MagicMock())
    TaskService.get_pending_tasks = AsyncMock(return_value=[])
    ActivityService.get_recent_activities = AsyncMock(return_value=[])
    ProductService.get_top_products = AsyncMock(return_value=[])
    
    # Mock cache
    from app.core.cache import cache_service
    cache_service.get = AsyncMock(return_value=None)
    cache_service.set = AsyncMock(return_value=None)
    
    response = await DashboardService.get_dashboard_data(
        db=db,
        user_role=user_role,
        user_permissions=user_permissions,
        vendor_id=None
    )
    
    print(f"Status: {response.status}")
    print(f"Message: {response.message}")
    assert response.status == "success"
    print("Dashboard aggregator test passed!")

if __name__ == "__main__":
    asyncio.run(test_dashboard_logic())
