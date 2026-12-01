from typing import Set
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.users.models import User
from app.users.enums import UserType
from app.dashboard.service import DashboardService
from app.dashboard.schemas import DashboardResponse
from app.dashboard.rbac import DashboardRBAC
from app.core.profile_resolver import profile_resolver

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get(
    "",
    response_model=DashboardResponse,
    summary="Get unified dashboard data",
    description="Returns dynamic dashboard widgets based on user role and permissions."
)
async def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """
    Unified Dashboard Endpoint
    - Validates RBAC access
    - Resolves vendor context
    - Aggregates multi-tenant data
    """
    # 1. Check if user is allowed to access any dashboard
    if not DashboardRBAC.is_dashboard_allowed(current_user.user_type):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to the dashboard."
        )

    from app.rbac.services import PermissionResolver
    
    # 2. Extract permissions from user roles
    user_permissions_list = await PermissionResolver.resolve_user_permissions(db, current_user)
    user_permissions: Set[str] = set(user_permissions_list)

    # 3. Resolve vendor_id if applicable
    vendor_id = None
    if current_user.user_type in [UserType.VENDOR_ADMIN, UserType.VENDOR_EMPLOYEE]:
        try:
            profile = await profile_resolver.resolve(current_user, db)
            vendor_id = getattr(profile, "vendor_id", None)
        except Exception:
            # Fallback if profile not found or doesn't have vendor_id
            pass

    # 4. Fetch dashboard data via aggregator service
    return await DashboardService.get_dashboard_data(
        db=db,
        user_role=current_user.user_type,
        user_permissions=user_permissions,
        vendor_id=vendor_id
    )
