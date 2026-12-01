import logging
import sqlalchemy as sa
from typing import Dict, Any, List, Optional, Tuple
from sqlalchemy import select, func, and_, or_, desc
from sqlalchemy.ext.asyncio import AsyncSession
from decimal import Decimal

from app.vendors.models import Vendor, VendorStatus
from app.orders.models import Order
from app.wallets.models import Voucher
from app.vendors.brandstore_schemas import (
    BrandStorePendingItem,
    BrandStoreActiveItem,
    BrandStoreContact,
    BrandStoreMetricsSchema,
    VoucherUsageSchema,
    BrandStoreActionsSchema,
)

logger = logging.getLogger(__name__)


class BrandStoreService:
    """Service for managing the Brand Store module (B2B onboarding and clients)"""

    @staticmethod
    async def get_brand_store_list(
        db: AsyncSession,
        tab: str = "pending",
        search: Optional[str] = None,
        status_filter: Optional[str] = None,
        page: int = 1,
        size: int = 20,
    ) -> Tuple[int, List[Any]]:
        """
        Get paginated list of store requests (pending) or active clients (active).
        """
        offset = (page - 1) * size

        if tab == "pending":
            return await BrandStoreService._get_pending_requests(
                db, search, status_filter, offset, size
            )
        else:
            return await BrandStoreService._get_active_clients(
                db, search, status_filter, offset, size
            )

    @staticmethod
    async def _get_pending_requests(
        db: AsyncSession,
        search: Optional[str],
        status_filter: Optional[str],
        offset: int,
        size: int,
    ) -> Tuple[int, List[BrandStorePendingItem]]:
        """Retrieve and format pending store requests"""
        
        query = select(Vendor).where(
            Vendor.status == VendorStatus.PENDING
        )

        if search:
            query = query.where(
                or_(
                    Vendor.company_name.ilike(f"%{search}%"),
                    Vendor.contact_email.ilike(f"%{search}%"),
                )
            )

        # Count total
        count_query = select(func.count(Vendor.id))
        if query.whereclause is not None:
            count_query = count_query.where(query.whereclause)
        total = (await db.execute(count_query)).scalar() or 0

        # Paginate and order
        query = query.order_by(desc(Vendor.created_at)).offset(offset).limit(size)
        result = await db.execute(query)
        vendors = result.scalars().all()

        items = []
        for v in vendors:
            items.append(
                BrandStorePendingItem(
                    id=v.id,
                    company_name=v.company_name,
                    contact=BrandStoreContact(
                        name=v.contact_name,
                        email=v.contact_email,
                        phone=v.contact_phone,
                    ),
                    employees=v.number_of_employees,
                    message=v.application_message,
                    status=v.status,
                    requested_at=v.created_at,
                    actions=BrandStoreActionsSchema(
                        can_approve=True, can_reject=True
                    ),
                )
            )

        return total, items

    @staticmethod
    async def _get_active_clients(
        db: AsyncSession,
        search: Optional[str],
        status_filter: Optional[str],
        offset: int,
        size: int,
    ) -> Tuple[int, List[BrandStoreActiveItem]]:
        """Retrieve active clients with aggregated metrics"""
        
        # Base query for active vendors
        query = select(Vendor).where(
            Vendor.status == VendorStatus.ACTIVE
        )

        if search:
            query = query.where(
                or_(
                    Vendor.company_name.ilike(f"%{search}%"),
                    Vendor.contact_email.ilike(f"%{search}%"),
                )
            )

        if status_filter:
            # Handle specific active statuses if needed (e.g. SUSPENDED)
            pass

        # Count total
        count_query = select(func.count(Vendor.id))
        if query.whereclause is not None:
            count_query = count_query.where(query.whereclause)
        total = (await db.execute(count_query)).scalar() or 0

        # Paginate
        query = query.order_by(desc(Vendor.created_at)).offset(offset).limit(size)
        result = await db.execute(query)
        vendors = result.scalars().all()

        items = []
        for v in vendors:
            # 1. Get Order Count
            order_count_query = select(func.count(Order.id)).where(
                Order.vendor_id == v.id
            )
            order_count = (await db.execute(order_count_query)).scalar() or 0

            # 2. Get Voucher Usage
            voucher_stats_query = select(
                func.sum(Voucher.amount).label("total"),
                func.sum(sa.case((Voucher.is_redeemed == True, Voucher.amount), else_=0)).label("used")
            ).where(Voucher.vendor_id == v.id)
            
            v_result = (await db.execute(voucher_stats_query)).one_or_none()
            v_total = v_result.total if v_result and v_result.total else Decimal("0.0")
            v_used = v_result.used if v_result and v_result.used else Decimal("0.0")
            
            perc = 0.0
            if v_total > 0:
                perc = float((v_used / v_total) * 100)

            items.append(
                BrandStoreActiveItem(
                    id=v.business_id or f"V-{v.id}",
                    company_name=v.company_name,
                    contact=BrandStoreContact(
                        name=v.contact_name,
                        email=v.contact_email,
                        phone=v.contact_phone,
                    ),
                    metrics=BrandStoreMetricsSchema(
                        employees=v.number_of_employees,
                        orders=order_count,
                        voucher_usage=VoucherUsageSchema(
                            used=v_used,
                            total=v_total,
                            usage_percentage=round(perc, 2),
                        ),
                    ),
                    status=v.status,
                    actions=BrandStoreActionsSchema(),
                )
            )

        return total, items

    @staticmethod
    async def get_brand_store_meta(db: AsyncSession) -> Dict[str, int]:
        """Get counts for pending and active brand stores."""
import logging
import sqlalchemy as sa
from typing import Dict, Any, List, Optional, Tuple
from sqlalchemy import select, func, and_, or_, desc
from sqlalchemy.ext.asyncio import AsyncSession
from decimal import Decimal

from app.vendors.models import Vendor, VendorStatus
from app.orders.models import Order
from app.wallets.models import Voucher
from app.vendors.brandstore_schemas import (
    BrandStorePendingItem,
    BrandStoreActiveItem,
    BrandStoreContact,
    BrandStoreMetricsSchema,
    VoucherUsageSchema,
    BrandStoreActionsSchema,
)

logger = logging.getLogger(__name__)


class BrandStoreService:
    """Service for managing the Brand Store module (B2B onboarding and clients)"""

    @staticmethod
    async def get_brand_store_list(
        db: AsyncSession,
        tab: str = "pending",
        search: Optional[str] = None,
        status_filter: Optional[str] = None,
        page: int = 1,
        size: int = 20,
    ) -> Tuple[int, List[Any]]:
        """
        Get paginated list of store requests (pending) or active clients (active).
        """
        offset = (page - 1) * size

        if tab == "pending":
            return await BrandStoreService._get_pending_requests(
                db, search, status_filter, offset, size
            )
        else:
            return await BrandStoreService._get_active_clients(
                db, search, status_filter, offset, size
            )

    @staticmethod
    async def _get_pending_requests(
        db: AsyncSession,
        search: Optional[str],
        status_filter: Optional[str],
        offset: int,
        size: int,
    ) -> Tuple[int, List[BrandStorePendingItem]]:
        """Retrieve and format pending store requests"""
        
        query = select(Vendor).where(
            Vendor.status == VendorStatus.PENDING
        )

        if search:
            query = query.where(
                or_(
                    Vendor.company_name.ilike(f"%{search}%"),
                    Vendor.contact_email.ilike(f"%{search}%"),
                )
            )

        # Count total
        count_query = select(func.count(Vendor.id))
        if query.whereclause is not None:
            count_query = count_query.where(query.whereclause)
        total = (await db.execute(count_query)).scalar() or 0

        # Paginate and order
        query = query.order_by(desc(Vendor.created_at)).offset(offset).limit(size)
        result = await db.execute(query)
        vendors = result.scalars().all()

        items = []
        for v in vendors:
            items.append(
                BrandStorePendingItem(
                    id=v.id,
                    company_name=v.company_name,
                    contact=BrandStoreContact(
                        name=v.contact_name,
                        email=v.contact_email,
                        phone=v.contact_phone,
                    ),
                    employees=v.number_of_employees,
                    message=v.application_message,
                    status=v.status,
                    requested_at=v.created_at,
                    actions=BrandStoreActionsSchema(
                        can_approve=True, can_reject=True
                    ),
                )
            )

        return total, items

    @staticmethod
    async def _get_active_clients(
        db: AsyncSession,
        search: Optional[str],
        status_filter: Optional[str],
        offset: int,
        size: int,
    ) -> Tuple[int, List[BrandStoreActiveItem]]:
        """Retrieve active clients with aggregated metrics"""
        
        # Base query for active vendors
        query = select(Vendor).where(
            Vendor.status == VendorStatus.ACTIVE
        )

        if search:
            query = query.where(
                or_(
                    Vendor.company_name.ilike(f"%{search}%"),
                    Vendor.contact_email.ilike(f"%{search}%"),
                )
            )

        if status_filter:
            # Handle specific active statuses if needed (e.g. SUSPENDED)
            pass

        # Count total
        count_query = select(func.count(Vendor.id))
        if query.whereclause is not None:
            count_query = count_query.where(query.whereclause)
        total = (await db.execute(count_query)).scalar() or 0

        # Paginate
        query = query.order_by(desc(Vendor.created_at)).offset(offset).limit(size)
        result = await db.execute(query)
        vendors = result.scalars().all()

        items = []
        for v in vendors:
            # 1. Get Order Count
            order_count_query = select(func.count(Order.id)).where(
                Order.vendor_id == v.id
            )
            order_count = (await db.execute(order_count_query)).scalar() or 0

            # 2. Get Voucher Usage
            voucher_stats_query = select(
                func.sum(Voucher.amount).label("total"),
                func.sum(sa.case((Voucher.is_redeemed == True, Voucher.amount), else_=0)).label("used")
            ).where(Voucher.vendor_id == v.id)
            
            v_result = (await db.execute(voucher_stats_query)).one_or_none()
            v_total = v_result.total if v_result and v_result.total else Decimal("0.0")
            v_used = v_result.used if v_result and v_result.used else Decimal("0.0")
            
            perc = 0.0
            if v_total > 0:
                perc = float((v_used / v_total) * 100)

            items.append(
                BrandStoreActiveItem(
                    id=v.business_id or f"V-{v.id}",
                    company_name=v.company_name,
                    contact=BrandStoreContact(
                        name=v.contact_name,
                        email=v.contact_email,
                        phone=v.contact_phone,
                    ),
                    metrics=BrandStoreMetricsSchema(
                        employees=v.number_of_employees,
                        orders=order_count,
                        voucher_usage=VoucherUsageSchema(
                            used=v_used,
                            total=v_total,
                            usage_percentage=round(perc, 2),
                        ),
                    ),
                    status=v.status,
                    actions=BrandStoreActionsSchema(),
                )
            )

        return total, items

    @staticmethod
    async def get_brand_store_meta(db: AsyncSession) -> Dict[str, int]:
        """Get counts for pending and active brand stores."""
        pending_count_query = select(func.count(Vendor.id)).where(Vendor.status == VendorStatus.PENDING)
        active_count_query = select(func.count(Vendor.id)).where(Vendor.status == VendorStatus.ACTIVE)
        
        pending_count = (await db.execute(pending_count_query)).scalar() or 0
        active_count = (await db.execute(active_count_query)).scalar() or 0
        
        return {
            "pending_count": pending_count,
            "active_count": active_count
        }

    @staticmethod
    async def delete_brand_store(db: AsyncSession, store_id: Any) -> bool:
        """Soft delete a brand store by changing its status to ARCHIVED."""
        query = select(Vendor)
        if isinstance(store_id, int) or (isinstance(store_id, str) and store_id.isdigit()):
            query = query.where(Vendor.id == int(store_id))
        elif isinstance(store_id, str) and store_id.startswith("V-"):
            try:
                query = query.where(Vendor.id == int(store_id[2:]))
            except ValueError:
                query = query.where(Vendor.business_id == store_id)
        else:
            query = query.where(Vendor.business_id == str(store_id))
            
        result = await db.execute(query)
        vendor = result.scalar_one_or_none()
        
        if not vendor:
            return False
        
        vendor.status = VendorStatus.ARCHIVED
        await db.commit()
        return True

    @staticmethod
    async def get_brand_store_meta(db: AsyncSession) -> Dict[str, int]:
        """Get counts for pending and active brand stores"""
        pending_query = select(func.count(Vendor.id)).where(Vendor.status == VendorStatus.PENDING)
        active_query = select(func.count(Vendor.id)).where(Vendor.status == VendorStatus.ACTIVE)

        pending_count = (await db.execute(pending_query)).scalar() or 0
        active_count = (await db.execute(active_query)).scalar() or 0

        return {
            "pending_count": pending_count,
            "active_count": active_count
        }
