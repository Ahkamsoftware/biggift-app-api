"""
Vendor Service Layer for BigWish Platform

Provides business logic for vendor (tenant) management including:
- Vendor onboarding
- Vendor lifecycle management (suspend/activate)
- Vendor information updates
- Vendor statistics and metrics
"""

import logging
from typing import Optional, List
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from fastapi import HTTPException, status

from app.vendors.models import (
    Vendor,
    VendorStatus,
    SubscriptionTier,
)

# Defer import to avoid circular dependency
# from app.profiles.models import VendorProfile, EmployeeProfile
from app.users.models import User
from app.users.enums import UserType, UserStatus
from app.core.security import get_password_hash
import secrets
from app.core.pagination import PaginatedParams, paginate_query

logger = logging.getLogger(__name__)


class VendorService:
    """Service for vendor (tenant) management operations"""

    async def _create_vendor(
        self,
        db: AsyncSession,
        company_name: str,
        slug: str,
        vendor_status: VendorStatus,
        subscription_tier: SubscriptionTier = SubscriptionTier.BRONZE,
        business_registration_number: Optional[str] = None,
        tax_id: Optional[str] = None,
        business_address: Optional[str] = None,
        company_logo_url: Optional[str] = None,
        contact_name: Optional[str] = None,
        contact_email: Optional[str] = None,
        contact_phone: Optional[str] = None,
        industry: Optional[str] = None,
        number_of_employees: Optional[str] = None,
        application_message: Optional[str] = None,
        metadata: Optional[dict] = None,
        created_by_id: Optional[int] = None,
    ) -> Vendor:
        """
        Internal method to create a vendor with specified status.

        This is the single source of truth for vendor creation logic.
        Used by both public apply and admin create endpoints.

        Args:
            db: Database session
            company_name: Business name (must be unique)
            slug: URL-safe identifier (must be unique)
            status: Initial vendor status
            subscription_tier: Billing tier
            business_registration_number: Legal registration number
            tax_id: Tax identification number
            business_address: Business address
            company_logo_url: Logo URL
            contact_name: Contact person name
            contact_email: Contact email
            contact_phone: Contact phone
            industry: Business industry
            number_of_employees: Company size
            application_message: Application message
            metadata: Additional flexible data
            created_by_id: Admin user who created this vendor

        Returns:
            Created Vendor instance

        Raises:
            HTTPException 400: If company_name or slug already exists
        """
        # Check if company_name already exists
        existing = await db.execute(
            select(Vendor).where(Vendor.company_name == company_name)
        )
        if existing.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Company name '{company_name}' already exists",
            )

        # Check if slug already exists
        existing_slug = await db.execute(select(Vendor).where(Vendor.slug == slug))
        if existing_slug.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Slug '{slug}' already exists",
            )

        # Create vendor
        vendor = Vendor(
            company_name=company_name,
            slug=slug,
            status=vendor_status,
            subscription_tier=subscription_tier,
            business_registration_number=business_registration_number,
            tax_id=tax_id,
            business_address=business_address,
            company_logo_url=company_logo_url,
            contact_name=contact_name,
            contact_email=contact_email,
            contact_phone=contact_phone,
            industry=industry,
            number_of_employees=number_of_employees,
            application_message=application_message,
            extra_data=metadata or {},
            created_by_id=created_by_id,
        )

        db.add(vendor)
        await db.commit()
        await db.refresh(vendor)

        logger.info(
            f"Created vendor: id={vendor.id}, company={company_name}, "
            f"slug={slug}, status={vendor_status.value}, tier={subscription_tier.value}"
        )

        return vendor

    async def create_vendor(
        self,
        db: AsyncSession,
        company_name: str,
        slug: str,
        business_registration_number: Optional[str] = None,
        tax_id: Optional[str] = None,
        business_address: Optional[str] = None,
        company_logo_url: Optional[str] = None,
        contact_name: Optional[str] = None,
        contact_email: Optional[str] = None,
        contact_phone: Optional[str] = None,
        industry: Optional[str] = None,
        number_of_employees: Optional[str] = None,
        application_message: Optional[str] = None,
        subscription_tier: SubscriptionTier = SubscriptionTier.BRONZE,
        metadata: Optional[dict] = None,
        created_by_id: Optional[int] = None,
    ) -> Vendor:
        """
        Create a new ACTIVE vendor (admin endpoint).

        This is typically called during vendor onboarding by platform admins.
        Creates vendor with status=ACTIVE immediately.

        Args:
            db: Database session
            company_name: Business name (must be unique)
            slug: URL-safe identifier (must be unique)
            business_registration_number: Legal registration number
            tax_id: Tax identification number
            business_address: Business address
            company_logo_url: Logo URL
            contact_name: Contact person (optional)
            contact_email: Contact email (optional)
            contact_phone: Contact phone (optional)
            subscription_tier: Billing tier
            metadata: Additional flexible data
            created_by_id: Admin user who created this vendor

        Returns:
            Created Vendor instance with status=ACTIVE

        Raises:
            HTTPException 400: If company_name or slug already exists
        """
        return await self._create_vendor(
            db=db,
            company_name=company_name,
            slug=slug,
            vendor_status=VendorStatus.ACTIVE,
            subscription_tier=subscription_tier,
            business_registration_number=business_registration_number,
            tax_id=tax_id,
            business_address=business_address,
            company_logo_url=company_logo_url,
            contact_name=contact_name,
            contact_email=contact_email,
            contact_phone=contact_phone,
            industry=industry,
            number_of_employees=number_of_employees,
            application_message=application_message,
            metadata=metadata,
            created_by_id=created_by_id,
        )

    async def get_vendor(self, db: AsyncSession, vendor_id: int) -> Optional[Vendor]:
        """
        Get vendor by ID.

        Args:
            db: Database session
            vendor_id: Vendor ID

        Returns:
            Vendor instance or None if not found
        """
        result = await db.execute(select(Vendor).where(Vendor.id == vendor_id))
        return result.scalar_one_or_none()

    async def get_vendor_by_slug(self, db: AsyncSession, slug: str) -> Optional[Vendor]:
        """
        Get vendor by slug.

        Args:
            db: Database session
            slug: Vendor slug

        Returns:
            Vendor instance or None if not found
        """
        result = await db.execute(select(Vendor).where(Vendor.slug == slug))
        return result.scalar_one_or_none()

    async def get_all_vendors(
        self,
        db: AsyncSession,
        params: PaginatedParams,
        status_list: Optional[List[VendorStatus]] = None,
        industry: Optional[str] = None,
    ) -> dict:
        """
        Get all vendors with standardized pagination and filtering.
        """
        query = select(Vendor)

        if status_list:
            query = query.where(Vendor.status.in_(status_list))
        if industry:
            query = query.where(Vendor.industry == industry)

        return await paginate_query(
            db=db,
            query=query,
            model=Vendor,
            params=params,
            search_fields=["company_name", "business_registration_number", "tax_id"],
        )

    async def update_vendor(
        self, db: AsyncSession, vendor_id: int, **updates
    ) -> Optional[Vendor]:
        """
        Update vendor information.

        Args:
            db: Database session
            vendor_id: Vendor ID
            **updates: Fields to update

        Returns:
            Updated Vendor instance or None if not found
        """
        vendor = await self.get_vendor(db, vendor_id)
        if not vendor:
            return None

        # Prevent status changes via this method (use suspend/activate instead)
        if "status" in updates:
            del updates["status"]
            logger.warning(
                f"Attempted to change vendor status via update_vendor for "
                f"vendor_id={vendor_id}. Use suspend_vendor/activate_vendor instead."
            )

        # Apply updates
        for key, value in updates.items():
            if hasattr(vendor, key):
                setattr(vendor, key, value)

        await db.commit()
        await db.refresh(vendor)

        logger.info(f"Updated vendor: id={vendor_id}, fields={list(updates.keys())}")

        return vendor

    async def suspend_vendor(
        self,
        db: AsyncSession,
        vendor_id: int,
        suspended_by_id: int,
        reason: Optional[str] = None,
    ) -> Optional[Vendor]:
        """
        Suspend a vendor.

        Suspended vendors cannot access the platform. All vendor users will be
        blocked from performing actions.

        Args:
            db: Database session
            vendor_id: Vendor ID
            suspended_by_id: Admin user who suspended the vendor
            reason: Reason for suspension

        Returns:
            Updated Vendor instance or None if not found
        """
        vendor = await self.get_vendor(db, vendor_id)
        if not vendor:
            return None

        if vendor.status == VendorStatus.SUSPENDED:
            logger.warning(f"Vendor {vendor_id} is already suspended")
            return vendor

        vendor.status = VendorStatus.SUSPENDED
        vendor.suspended_at = datetime.utcnow()
        vendor.suspended_by_id = suspended_by_id
        vendor.suspension_reason = reason

        await db.commit()
        await db.refresh(vendor)

        logger.warning(
            f"Suspended vendor: id={vendor_id}, by_user={suspended_by_id}, "
            f"reason={reason}"
        )

        return vendor

    async def activate_vendor(
        self, db: AsyncSession, vendor_id: int
    ) -> Optional[Vendor]:
        """
        Activate a suspended vendor.

        Args:
            db: Database session
            vendor_id: Vendor ID

        Returns:
            Updated Vendor instance or None if not found
        """
        vendor = await self.get_vendor(db, vendor_id)
        if not vendor:
            return None

        if vendor.status == VendorStatus.ACTIVE:
            logger.warning(f"Vendor {vendor_id} is already active")
            return vendor

        vendor.status = VendorStatus.ACTIVE
        vendor.suspended_at = None
        vendor.suspended_by_id = None
        vendor.suspension_reason = None

        await db.commit()
        await db.refresh(vendor)

        logger.info(f"Activated vendor: id={vendor_id}")

        return vendor

    async def archive_vendor(
        self, db: AsyncSession, vendor_id: int
    ) -> Optional[Vendor]:
        """
        Archive a vendor.

        Archived vendors are soft-deleted and cannot be reactivated without
        admin intervention.

        Args:
            db: Database session
            vendor_id: Vendor ID

        Returns:
            Updated Vendor instance or None if not found
        """
        vendor = await self.get_vendor(db, vendor_id)
        if not vendor:
            return None

        vendor.status = VendorStatus.ARCHIVED

        await db.commit()
        await db.refresh(vendor)

        logger.info(f"Archived vendor: id={vendor_id}")

        return vendor

    async def get_vendor_stats(self, db: AsyncSession, vendor_id: int) -> dict:
        """
        Get statistics for a vendor.

        Args:
            db: Database session
            vendor_id: Vendor ID

        Returns:
            Dictionary with vendor statistics
        """
        from sqlalchemy import and_
        vendor = await self.get_vendor(db, vendor_id)
        if not vendor:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Vendor not found"
            )

        # Count vendor admins
        from app.profiles.models import VendorProfile, EmployeeProfile
        from app.orders.models import Order
        from app.orders.enums import OrderStatus
        from app.wallets.models import Wallet
        from app.wallets.ledger import LedgerEntry
        from app.wallets.enums import TransactionReason, WalletType

        admin_count_result = await db.execute(
            select(func.count(VendorProfile.id)).where(
                VendorProfile.vendor_id == vendor_id
            )
        )
        admin_count = admin_count_result.scalar() or 0

        # Count employees
        employee_count_result = await db.execute(
            select(func.count(EmployeeProfile.id)).where(
                EmployeeProfile.vendor_id == vendor_id
            )
        )
        employee_count = employee_count_result.scalar() or 0

        # Count total orders
        order_count_result = await db.execute(
            select(func.count(Order.id)).where(Order.vendor_id == vendor_id)
        )
        total_orders = order_count_result.scalar() or 0

        # Calculate total revenue (sum of successful orders)
        revenue_result = await db.execute(
            select(func.coalesce(func.sum(Order.total_amount), 0.0)).where(
                and_(
                    Order.vendor_id == vendor_id,
                    Order.status == OrderStatus.COMPLETED,
                )
            )
        )
        total_revenue = float(revenue_result.scalar() or 0.0)

        # Calculate vouchers distributed (points allocated to employees)
        vouchers_sum_result = await db.execute(
            select(func.coalesce(func.sum(LedgerEntry.amount), 0.0)).where(
                and_(
                    LedgerEntry.vendor_id == vendor_id,
                    LedgerEntry.reason == TransactionReason.ALLOCATION_TO_EMPLOYEE,
                )
            )
        )
        vouchers_distributed = float(vouchers_sum_result.scalar() or 0.0)

        # Get vendor wallet balance
        wallet_result = await db.execute(
            select(Wallet.balance).where(
                and_(
                    Wallet.vendor_id == vendor_id,
                    Wallet.wallet_type == WalletType.VENDOR,
                )
            )
        )
        remaining_balance = float(wallet_result.scalar() or 0.0)

        return {
            "vendor_id": vendor.id,
            "company_name": vendor.company_name,
            "status": vendor.status.value,
            "subscription_tier": vendor.subscription_tier.value,
            "admin_count": admin_count,
            "employee_count": employee_count,
            "total_users": admin_count + employee_count,
            "total_orders": total_orders,
            "total_revenue": total_revenue,
            "vouchers_distributed": vouchers_distributed,
            "remaining_balance": remaining_balance,
            "created_at": vendor.created_at.isoformat(),
        }

    async def create_pending_vendor(
        self,
        db: AsyncSession,
        company_name: str,
        contact_name: str,
        contact_email: str,
        contact_phone: str,
        industry: str,
        number_of_employees: str,
        business_address: str,
        application_message: Optional[str] = None,
    ) -> Vendor:
        """
        Create a pending vendor application (public endpoint).

        This creates a vendor with status=PENDING awaiting admin approval.
        No admin user is created at this stage.
        Auto-generates a URL-safe slug from company name.

        Args:
            db: Database session
            company_name: Company name
            contact_name: Contact person name
            contact_email: Contact email
            contact_phone: Contact phone
            industry: Business industry
            number_of_employees: Company size
            business_address: Physical address
            application_message: Additional message from applicant (optional)

        Returns:
            Created Vendor instance with status=PENDING

        Raises:
            HTTPException 400: If company name or email already exists
        """
        import re

        # Check if company name already exists
        existing = await db.execute(
            select(Vendor).where(Vendor.company_name == company_name)
        )
        if existing.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"A vendor with company name '{company_name}' already exists",
            )

        # Check if email already has a pending application
        existing_email = await db.execute(
            select(Vendor).where(
                Vendor.contact_email == contact_email,
                Vendor.status == VendorStatus.PENDING,
            )
        )
        if existing_email.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A pending application already exists with this email address",
            )

        # Generate URL-safe slug
        slug = re.sub(r"[^\w\s-]", "", company_name.lower())
        slug = re.sub(r"[-\s]+", "-", slug).strip("-")[:100]

        # Ensure slug uniqueness
        base_slug = slug
        counter = 1
        while True:
            existing_slug = await db.execute(select(Vendor).where(Vendor.slug == slug))
            if not existing_slug.scalar_one_or_none():
                break
            slug = f"{base_slug}-{counter}"
            counter += 1

        # Use shared creation method
        return await self._create_vendor(
            db=db,
            company_name=company_name,
            slug=slug,
            vendor_status=VendorStatus.PENDING,
            subscription_tier=SubscriptionTier.BRONZE,
            business_address=business_address,
            contact_name=contact_name,
            contact_email=contact_email,
            contact_phone=contact_phone,
            industry=industry,
            number_of_employees=number_of_employees,
            application_message=application_message,
        )

    async def approve_vendor(
        self,
        db: AsyncSession,
        vendor_id: int,
        approved_by_id: int,
    ) -> dict:
        """
        Approve a pending vendor application.

        This method:
        1. Changes vendor status to ACTIVE
        2. Creates admin user with temporary password
        3. Creates vendor profile
        4. Sets approval audit fields

        Args:
            db: Database session
            vendor_id: Vendor ID to approve
            approved_by_id: Admin user ID who approved

        Returns:
            Dictionary with vendor, user, and temp_password

        Raises:
            HTTPException 404: Vendor not found
            HTTPException 400: Vendor not in PENDING status
        """
        # 1. Get vendor
        vendor = await self.get_vendor(db, vendor_id)
        if not vendor:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Vendor {vendor_id} not found",
            )

        if vendor.status != VendorStatus.PENDING:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Vendor status is {vendor.status.value}, not PENDING. Only pending vendors can be approved.",
            )

        # 2. Check if user with email already exists
        if vendor.contact_email:
            existing_user = await db.execute(
                select(User).where(User.email == vendor.contact_email)
            )
            if existing_user.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"A user with email '{vendor.contact_email}' already exists",
                )

        # 3. Update vendor status
        vendor.status = VendorStatus.ACTIVE
        vendor.approved_at = datetime.utcnow()
        vendor.approved_by_id = approved_by_id

        # 4. Create admin user
        temp_password = secrets.token_urlsafe(16)
        user = User(
            email=vendor.contact_email,
            password_hash=get_password_hash(temp_password),
            user_type=UserType.VENDOR_ADMIN,
            status=UserStatus.ACTIVE,
        )
        db.add(user)
        await db.flush()

        # 5. Create vendor profile
        from app.profiles.models import VendorProfile

        profile = VendorProfile(
            user_id=user.id,
            vendor_id=vendor.id,
            display_name=vendor.contact_name or vendor.company_name,
            is_verified=True,
        )
        db.add(profile)

        await db.commit()
        await db.refresh(vendor)
        await db.refresh(user)

        logger.info(
            f"Vendor approved: id={vendor_id}, company={vendor.company_name}, "
            f"admin_email={user.email}, approved_by={approved_by_id}"
        )

        # TODO: Send onboarding email with temp_password
        logger.warning(
            f"SEND ONBOARDING EMAIL: {user.email} - Temp Password: {temp_password}"
        )

        return {
            "vendor": vendor,
            "user": user,
            "temp_password": temp_password,
        }

    async def reject_vendor(
        self,
        db: AsyncSession,
        vendor_id: int,
        rejected_by_id: int,
        reason: Optional[str] = None,
    ) -> Vendor:
        """
        Reject a pending vendor application.

        Args:
            db: Database session
            vendor_id: Vendor ID to reject
            rejected_by_id: Admin user ID who rejected
            reason: Reason for rejection (optional)

        Returns:
            Updated Vendor instance

        Raises:
            HTTPException 404: Vendor not found
            HTTPException 400: Vendor not in PENDING status
        """
        vendor = await self.get_vendor(db, vendor_id)
        if not vendor:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Vendor {vendor_id} not found",
            )

        if vendor.status != VendorStatus.PENDING:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Vendor status is {vendor.status.value}, not PENDING. Only pending vendors can be rejected.",
            )

        # Update vendor status
        vendor.status = VendorStatus.REJECTED
        vendor.rejected_at = datetime.utcnow()
        vendor.rejected_by_id = rejected_by_id
        vendor.rejection_reason = reason

        await db.commit()
        await db.refresh(vendor)

        logger.info(
            f"Vendor rejected: id={vendor_id}, company={vendor.company_name}, "
            f"rejected_by={rejected_by_id}, reason={reason}"
        )

        # TODO: Send rejection email notification

        return vendor


# Global singleton instance
vendor_service = VendorService()


def get_vendor_service() -> VendorService:
    """Get the global vendor service instance"""
    return vendor_service
