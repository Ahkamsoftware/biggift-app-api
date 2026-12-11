"""
Quota Service for Vendor Resources

Enforces limits based on SubscriptionTier.
"""

from enum import Enum
from typing import Dict, Any
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.vendors.models import Vendor, SubscriptionTier, VendorCuration
from app.core.exceptions import BusinessRuleViolation


class QuotaType(str, Enum):
    MAX_PRODUCTS = "max_products"
    MAX_EMPLOYEES = "max_employees"
    MAX_STORAGE_MB = "max_storage_mb"


tier_quotas: Dict[SubscriptionTier, Dict[QuotaType, int]] = {
    SubscriptionTier.FREE: {
        QuotaType.MAX_PRODUCTS: 10,
        QuotaType.MAX_EMPLOYEES: 5,
        QuotaType.MAX_STORAGE_MB: 100,
    },
    SubscriptionTier.BRONZE: {
        QuotaType.MAX_PRODUCTS: 50,
        QuotaType.MAX_EMPLOYEES: 100,
        QuotaType.MAX_STORAGE_MB: 500,
    },
    SubscriptionTier.SILVER: {
        QuotaType.MAX_PRODUCTS: 200,
        QuotaType.MAX_EMPLOYEES: 500,
        QuotaType.MAX_STORAGE_MB: 2000,
    },
    SubscriptionTier.GOLD: {
        QuotaType.MAX_PRODUCTS: 1000,
        QuotaType.MAX_EMPLOYEES: 2000,
        QuotaType.MAX_STORAGE_MB: 10000,
    },
    SubscriptionTier.PLATINUM: {
        QuotaType.MAX_PRODUCTS: 10000,
        QuotaType.MAX_EMPLOYEES: 10000,
        QuotaType.MAX_STORAGE_MB: 50000,
    },
    SubscriptionTier.ENTERPRISE: {
        QuotaType.MAX_PRODUCTS: 100000,
        QuotaType.MAX_EMPLOYEES: 100000,
        QuotaType.MAX_STORAGE_MB: 1000000,
    },
}


class QuotaService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def check_quota(self, vendor_id: int, quota_type: QuotaType) -> bool:
        """
        Check if vendor has remaining quota for a given resource.
        """
        # 1. Get vendor tier
        result = await self.db.execute(select(Vendor).where(Vendor.id == vendor_id))
        vendor = result.scalar_one_or_none()
        if not vendor:
            return False

        tier = vendor.subscription_tier
        limit = tier_quotas.get(tier, {}).get(quota_type, 0)

        # 2. Get current usage
        usage = 0
        if quota_type == QuotaType.MAX_PRODUCTS:
            usage = (
                await self.db.execute(
                    # Products are platform-owned; a client's usage is its curated set.
                    select(func.count(VendorCuration.id)).where(
                        VendorCuration.vendor_id == vendor_id
                    )
                )
            ).scalar() or 0
        # Add other usage checks as needed

        if usage >= limit:
            raise BusinessRuleViolation(
                f"Quota exceeded for {quota_type.value}. Limit: {limit}, Current Usage: {usage}"
            )

        return True
