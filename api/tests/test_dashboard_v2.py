"""
Dashboard aggregator (DashboardService.get_dashboard_data).

The sub-services run real SQL, so they are replaced with async stubs; these
tests cover the aggregator itself: role-based widget selection, caching and
the response shape.
"""

from datetime import datetime
from decimal import Decimal
from unittest.mock import AsyncMock

import pytest

from app.dashboard import service as dashboard_service_module
from app.dashboard.activity_service import ActivityService
from app.dashboard.enums import DashboardPriority, DashboardTrend
from app.dashboard.metrics_service import MetricsService
from app.dashboard.product_service import ProductService
from app.dashboard.schemas import (
    DashboardMetric,
    DashboardMetrics,
    DashboardResponse,
    PendingTask,
    RecentActivity,
    TopProduct,
)
from app.dashboard.service import DashboardService
from app.dashboard.task_service import TaskService
from app.users.enums import UserType

ALL_DASHBOARD_PERMISSIONS = {
    "DASHBOARD:VIEW_METRICS",
    "DASHBOARD:VIEW_TASKS",
    "DASHBOARD:VIEW_ACTIVITIES",
    "DASHBOARD:VIEW_PRODUCTS",
}


def _metrics() -> DashboardMetrics:
    return DashboardMetrics(
        total_users=DashboardMetric(
            label="Total Users",
            count=5,
            percentage_change=0.0,
            trend=list(DashboardTrend)[0],
            display_value="5",
        )
    )


def _task() -> PendingTask:
    return PendingTask(
        id="vendor-approvals",
        title="Vendor approvals",
        count=2,
        priority=list(DashboardPriority)[0],
        module="VENDOR",
    )


def _activity() -> RecentActivity:
    return RecentActivity(
        id=1,
        type="settings",
        title="Updated a platform setting",
        description="System Super Admin updated a platform setting",
        timestamp=datetime(2026, 12, 11, 6, 51, 6),
    )


def _product() -> TopProduct:
    return TopProduct(
        id=7,
        name="Corporate T-Shirt",
        sku="BG-P-001",
        total_orders=3,
        revenue=Decimal("1500.00"),
        display_revenue="₹1,500",
        rank=1,
    )


@pytest.fixture
def stubs(monkeypatch):
    """Stub the SQL-backed sub-services and the cache; restored after each test."""
    calls = {
        "metrics": AsyncMock(return_value=_metrics()),
        "tasks": AsyncMock(return_value=[_task()]),
        "activities": AsyncMock(return_value=[_activity()]),
        "products": AsyncMock(return_value=[_product()]),
        "cache_get": AsyncMock(return_value=None),
        "cache_set": AsyncMock(return_value=None),
    }
    monkeypatch.setattr(MetricsService, "get_metrics", calls["metrics"])
    monkeypatch.setattr(TaskService, "get_pending_tasks", calls["tasks"])
    monkeypatch.setattr(ActivityService, "get_recent_activities", calls["activities"])
    monkeypatch.setattr(ProductService, "get_top_products", calls["products"])

    cache = dashboard_service_module.cache_service
    monkeypatch.setattr(cache, "get", calls["cache_get"])
    monkeypatch.setattr(cache, "set", calls["cache_set"])
    return calls


@pytest.mark.asyncio
async def test_super_admin_gets_every_widget(stubs):
    response = await DashboardService.get_dashboard_data(
        db=AsyncMock(),
        user_role=UserType.SUPER_ADMIN,
        user_permissions=set(),  # super admin needs no explicit permissions
        vendor_id=None,
    )

    assert isinstance(response, DashboardResponse)
    assert response.status == "success"
    data = response.data
    assert data.metrics.total_users.count == 5
    assert [t.id for t in data.pending_tasks] == ["vendor-approvals"]
    assert data.recent_activities[0].description.startswith("System Super Admin")
    assert data.top_products[0].sku == "BG-P-001"

    for name in ("metrics", "tasks", "activities", "products"):
        stubs[name].assert_awaited_once()
    stubs["cache_set"].assert_awaited_once()


@pytest.mark.asyncio
async def test_admin_only_gets_permitted_widgets(stubs):
    response = await DashboardService.get_dashboard_data(
        db=AsyncMock(),
        user_role=UserType.ADMIN,
        user_permissions={"DASHBOARD:VIEW_METRICS", "DASHBOARD:VIEW_ACTIVITIES"},
        vendor_id=None,
    )

    data = response.data
    assert data.metrics is not None
    assert data.recent_activities is not None
    assert data.pending_tasks is None
    assert data.top_products is None
    stubs["tasks"].assert_not_awaited()
    stubs["products"].assert_not_awaited()


@pytest.mark.asyncio
async def test_vendor_employee_only_sees_top_products(stubs):
    response = await DashboardService.get_dashboard_data(
        db=AsyncMock(),
        user_role=UserType.VENDOR_EMPLOYEE,
        user_permissions=ALL_DASHBOARD_PERMISSIONS,
        vendor_id=1,
    )

    data = response.data
    assert data.top_products is not None
    assert data.metrics is None and data.pending_tasks is None and data.recent_activities is None
    # tenant scoping is passed through to the sub-service
    stubs["products"].assert_awaited_once()
    assert stubs["products"].await_args.args[1] == 1


@pytest.mark.asyncio
async def test_cached_dashboard_skips_the_services(stubs):
    cached = {
        "metrics": None,
        "pending_tasks": [],
        "recent_activities": [_activity().model_dump(mode="json")],
        "top_products": None,
    }
    stubs["cache_get"].return_value = cached

    response = await DashboardService.get_dashboard_data(
        db=AsyncMock(),
        user_role=UserType.SUPER_ADMIN,
        user_permissions=set(),
        vendor_id=None,
    )

    assert response.data.recent_activities[0].id == 1
    # JSON round-trip through the cache keeps the timestamp as explicit UTC
    assert response.data.recent_activities[0].timestamp.tzinfo is not None
    for name in ("metrics", "tasks", "activities", "products"):
        stubs[name].assert_not_awaited()
    stubs["cache_set"].assert_not_awaited()


def test_cache_key_is_scoped_by_role_tenant_and_permissions():
    key = DashboardService._generate_cache_key
    base = key(UserType.ADMIN, {"A", "B"}, None)

    assert base == key(UserType.ADMIN, {"B", "A"}, None)  # order-insensitive
    assert base != key(UserType.SUPER_ADMIN, {"A", "B"}, None)
    assert base != key(UserType.ADMIN, {"A"}, None)
    assert key(UserType.VENDOR_ADMIN, set(), 1) != key(UserType.VENDOR_ADMIN, set(), 2)
