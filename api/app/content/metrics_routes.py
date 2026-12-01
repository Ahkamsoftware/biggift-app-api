from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Dict, Any
from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.rbac.dependencies import PermissionChecker
from app.core.permissions import METRICS_VIEW
from app.content.metrics_service import ContentMetricsService
from app.content.metrics_schemas import MetricsResponse

router = APIRouter(prefix="/content/metrics", tags=["Content Metrics"])

@router.get(
    "/",
    response_model=MetricsResponse,
    dependencies=[Depends(PermissionChecker(METRICS_VIEW))],
)
async def get_content_metrics(
    tab: str = Query(..., description="Target content module: blogs | case_studies | catalogue"),
    db: AsyncSession = Depends(get_session),
    current_user: Any = Depends(get_current_user),
):
    """
    Fetch aggregated content metrics for the CMS platform.
    Requires METRICS:VIEW permission.
    """
    return await ContentMetricsService.get_metrics(db, tab)
