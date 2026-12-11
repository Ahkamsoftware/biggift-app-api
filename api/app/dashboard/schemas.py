from datetime import datetime
from decimal import Decimal
from typing import Any, Optional, Dict, List
from pydantic import BaseModel, Field
from app.dashboard.enums import DashboardTrend, DashboardPriority
from app.core.schemas import UTCDatetime


class DashboardMetric(BaseModel):
    label: str
    count: float  # Using float to handle both counts and amounts (revenue)
    percentage_change: float
    trend: DashboardTrend
    display_value: str  # e.g., "₹50,000" or "1,240"


class DashboardMetrics(BaseModel):
    total_users: Optional[DashboardMetric] = None
    active_products: Optional[DashboardMetric] = None
    brand_stores: Optional[DashboardMetric] = None
    revenue: Optional[DashboardMetric] = None
    total_orders: Optional[DashboardMetric] = None
    team_members: Optional[DashboardMetric] = None
    vouchers_distributed: Optional[DashboardMetric] = None
    remaining_balance: Optional[DashboardMetric] = None


class PendingTask(BaseModel):
    id: str
    title: str
    count: int
    priority: DashboardPriority
    module: str  # e.g., "VENDOR", "PRODUCT", "ENQUIRY", "CMS"
    link: Optional[str] = None


class RecentActivity(BaseModel):
    id: int
    type: str
    title: str
    description: str
    icon: Optional[str] = None
    timestamp: UTCDatetime
    metadata: Optional[Dict[str, Any]] = None


class TopProduct(BaseModel):
    id: int
    name: str
    sku: str
    total_orders: int
    revenue: Decimal
    display_revenue: str
    rank: int


class DashboardData(BaseModel):
    metrics: Optional[DashboardMetrics] = None
    pending_tasks: Optional[List[PendingTask]] = None
    recent_activities: Optional[List[RecentActivity]] = None
    top_products: Optional[List[TopProduct]] = None


class DashboardResponse(BaseModel):
    status: str = "success"
    message: str = "Dashboard data fetched successfully"
    data: DashboardData
