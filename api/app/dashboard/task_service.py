from typing import List, Optional
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.vendors.models import Vendor, VendorStatus
from app.products.models import Product
from app.products.enums import ProductStatus
from app.enquiries.models import Enquiry
from app.enquiries.enums import EnquiryStatus, EnquiryPriority
from app.cms.models import Content
from app.cms.enums import ContentStatus
from app.dashboard.schemas import PendingTask
from app.dashboard.enums import DashboardPriority


class TaskService:
    @staticmethod
    async def get_pending_tasks(
        db: AsyncSession,
        vendor_id: Optional[int] = None,
        role: str = "SUPER_ADMIN"
    ) -> List[PendingTask]:
        tasks = []

        # 1. Brand Store Requests (Admin only)
        if role in ["SUPER_ADMIN", "ADMIN"]:
            vendor_requests = await TaskService._get_count(db, Vendor, Vendor.status == VendorStatus.PENDING)
            if vendor_requests > 0:
                tasks.append(PendingTask(
                    id="brand_requests",
                    title="Brand Store Requests",
                    count=vendor_requests,
                    priority=DashboardPriority.HIGH,
                    module="VENDOR"
                ))

        # 2. Product Approvals
        prod_filter = Product.status == ProductStatus.PENDING_REVIEW
        # If vendor_admin, they might want to see their own products pending review? 
        # But usually approvals are an admin task. 
        # If the user is vendor_admin, we don't show "approvals" task as they can't approve.
        if role in ["SUPER_ADMIN", "ADMIN"]:
            product_approvals = await TaskService._get_count(db, Product, prod_filter)
            if product_approvals > 0:
                tasks.append(PendingTask(
                    id="product_approvals",
                    title="Product Approvals",
                    count=product_approvals,
                    priority=DashboardPriority.MEDIUM,
                    module="PRODUCT"
                ))

        # 3. User Enquiries
        enquiry_filter = Enquiry.status == EnquiryStatus.NEW
        if vendor_id:
            enquiry_filter = (Enquiry.status == EnquiryStatus.NEW) & (Enquiry.vendor_id == vendor_id)
            
        user_enquiries = await TaskService._get_count(db, Enquiry, enquiry_filter)
        if user_enquiries > 0:
            tasks.append(PendingTask(
                id="user_enquiries",
                title="User Enquiries",
                count=user_enquiries,
                priority=DashboardPriority.HIGH,
                module="ENQUIRY"
            ))

        # 4. Content Reviews (Admin only)
        if role in ["SUPER_ADMIN", "ADMIN"]:
            content_reviews = await TaskService._get_count(db, Content, Content.status == ContentStatus.REVIEW)
            if content_reviews > 0:
                tasks.append(PendingTask(
                    id="content_reviews",
                    title="Content Reviews",
                    count=content_reviews,
                    priority=DashboardPriority.LOW,
                    module="CMS"
                ))

        return tasks

    @staticmethod
    async def _get_count(db: AsyncSession, model, filter_stmt) -> int:
        query = select(func.count(model.id)).where(filter_stmt)
        result = await db.execute(query)
        return result.scalar() or 0
