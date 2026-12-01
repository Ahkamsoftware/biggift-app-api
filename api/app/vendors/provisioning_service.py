"""
Vendor Provisioning Service

Orchestrates the creation of new tenants (vendors) including wallets,
admin profiles, and default configurations.
"""

from typing import Optional, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.vendors.models import Vendor, VendorStatus, SubscriptionTier
from app.wallets.models import Wallet
from app.wallets.enums import WalletType, WalletStatus
from app.users.models import User
from app.users.enums import UserType, UserStatus
from app.profiles.models import VendorProfile
from app.core.security import get_password_hash


class VendorProvisioningError(Exception):
    """Raised when vendor provisioning fails."""

    pass


class VendorProvisioningService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def provision_vendor(
        self,
        company_name: str,
        slug: str,
        admin_email: str,
        admin_password: str,
        tier: SubscriptionTier = SubscriptionTier.BRONZE,
    ) -> Tuple[Vendor, User]:
        """
        Orchestrate full vendor provisioning.
        1. Create Vendor
        2. Create Vendor Wallet
        3. Create Vendor Admin User
        4. Create Vendor Admin Profile
        """
        try:
            # 1. Create Vendor
            vendor = Vendor(
                company_name=company_name,
                slug=slug,
                status=VendorStatus.ACTIVE,
                subscription_tier=tier,
            )
            self.db.add(vendor)
            await self.db.flush()  # Get ID

            # 2. Create Vendor Wallet
            # Wallet needs vendor_id
            wallet = Wallet(
                wallet_type=WalletType.VENDOR,
                vendor_id=vendor.id,
                status=WalletStatus.ACTIVE,
            )
            self.db.add(wallet)

            # 3. Create Vendor Admin User
            # Check if user already exists
            result = await self.db.execute(
                select(User).where(User.email == admin_email)
            )
            if result.scalar_one_or_none():
                raise VendorProvisioningError(
                    f"User with email {admin_email} already exists"
                )

            user = User(
                email=admin_email,
                password_hash=get_password_hash(admin_password),
                user_type=UserType.VENDOR_ADMIN,
                status=UserStatus.ACTIVE,
            )
            self.db.add(user)
            await self.db.flush()

            # 4. Create Vendor Admin Profile
            profile = VendorProfile(
                user_id=user.id,
                vendor_id=vendor.id,
                display_name=company_name + " Admin",
            )
            self.db.add(profile)

            await self.db.commit()
            await self.db.refresh(vendor)
            await self.db.refresh(user)

            return vendor, user

        except Exception as e:
            await self.db.rollback()
            raise VendorProvisioningError(f"Provisioning failed: {str(e)}")
