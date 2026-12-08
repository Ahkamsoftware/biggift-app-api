"""
Profile service layer.

Handles profile CRUD operations and business logic.
"""

import logging
from decimal import Decimal
from typing import Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.users.models import User
from app.users.enums import UserType
from app.profiles.models import (
    AdminProfile,
    VendorProfile,
    EmployeeProfile,
    UserProfile,
)
from app.profiles.schemas import (
    AdminProfileCreate,
    VendorProfileCreate,
    EmployeeProfileCreate,
    UserProfileCreate,
)
from app.profiles.exceptions import (
    ProfileCreationError,
    ProfileAlreadyExistsError,
    ProfileNotFoundError,
)
from app.core.profile_resolver import profile_resolver, ProfileType

logger = logging.getLogger(__name__)


class ProfileService:
    """Service for profile operations"""

    @staticmethod
    async def create_profile(
        user: User, profile_data: Dict[str, Any], db: AsyncSession
    ) -> ProfileType:
        """
        Create a profile for a user based on their user_type.

        This is called during user registration.

        Args:
            user: User object
            profile_data: Profile data dict
            db: Database session

        Returns:
            Created profile object

        Raises:
            ProfileCreationError: If profile creation fails
            ProfileAlreadyExistsError: If profile already exists
        """
        try:
            # Determine which profile to create based on user_type
            if user.user_type in [UserType.SUPER_ADMIN, UserType.ADMIN]:
                profile = AdminProfile(
                    user_id=user.id,
                    display_name=profile_data.get("display_name", user.email),
                    title=profile_data.get("title"),
                    department=profile_data.get("department"),
                    managed_organization_id=profile_data.get("managed_organization_id"),
                    admin_settings=profile_data.get("admin_settings"),
                )

            elif user.user_type == UserType.VENDOR_ADMIN:
                profile = VendorProfile(
                    user_id=user.id,
                    vendor_id=profile_data["vendor_id"],
                    display_name=profile_data.get("display_name") or profile_data.get("company_name", user.email),
                )

            elif user.user_type == UserType.VENDOR_EMPLOYEE:
                profile = EmployeeProfile(
                    user_id=user.id,
                    vendor_id=profile_data["vendor_id"],
                    employee_id=profile_data.get("employee_id"),
                    full_name=profile_data.get("full_name", user.email),
                    department=profile_data.get("department"),
                    job_title=profile_data.get("job_title"),
                    manager_id=profile_data.get("manager_id"),
                    hire_date=profile_data.get("hire_date"),
                    work_location=profile_data.get("work_location"),
                    wallet_settings=profile_data.get("wallet_settings"),
                )

            elif user.user_type == UserType.NORMAL_USER:
                profile = UserProfile(
                    user_id=user.id,
                    full_name=profile_data.get("full_name", user.email),
                    phone_number=profile_data.get("phone_number"),
                    default_shipping_address_id=profile_data.get(
                        "default_shipping_address_id"
                    ),
                    default_billing_address_id=profile_data.get(
                        "default_billing_address_id"
                    ),
                    gift_preferences=profile_data.get("gift_preferences"),
                    corporate_affiliation=profile_data.get("corporate_affiliation"),
                    loyalty_points=profile_data.get("loyalty_points", 0),
                )

            else:
                raise ProfileCreationError(
                    user.id, f"Unknown user_type: {user.user_type}"
                )

            db.add(profile)
            await db.commit()
            await db.refresh(profile)

            logger.info(
                f"Created {type(profile).__name__} for user_id={user.id}",
                extra={
                    "user_id": user.id,
                    "user_type": user.user_type.value,
                    "profile_type": type(profile).__name__,
                },
            )

            return profile

        except IntegrityError as e:
            await db.rollback()
            logger.error(
                f"Profile already exists for user_id={user.id}",
                extra={"user_id": user.id, "error": str(e)},
            )
            raise ProfileAlreadyExistsError(user.id)

        except Exception as e:
            await db.rollback()
            logger.error(
                f"Failed to create profile for user_id={user.id}: {str(e)}",
                extra={"user_id": user.id, "error": str(e)},
            )
            raise ProfileCreationError(user.id, str(e))

    @staticmethod
    async def get_profile(user: User, db: AsyncSession) -> ProfileType:
        """
        Get profile for a user using ProfileResolver.

        Args:
            user: User object
            db: Database session

        Returns:
            Profile object
        """
        return await profile_resolver.resolve(user, db)

    @staticmethod
    async def get_company_name(profile: ProfileType, db: AsyncSession) -> Optional[str]:
        """Company (vendor) name for an employee or vendor-admin profile, else None."""
        vendor_id = getattr(profile, "vendor_id", None)
        if vendor_id is None:
            return None
        from app.vendors.models import Vendor

        result = await db.execute(select(Vendor.company_name).where(Vendor.id == vendor_id))
        return result.scalar_one_or_none()

    @staticmethod
    async def update_profile(
        user: User, profile_data: Dict[str, Any], db: AsyncSession
    ) -> ProfileType:
        """
        Update profile for a user.

        Args:
            user: User object
            profile_data: Updated profile data
            db: Database session

        Returns:
            Updated profile object
        """
        # Load from this session, never the resolver cache: a cached profile belongs to
        # an earlier (closed) session, so committing it fails ("not persistent within
        # this Session"), and editing it in place would leak unsaved values to later reads.
        profile_resolver.invalidate_cache(user.id)
        profile = await profile_resolver.resolve(user, db, use_cache=False)

        try:
            # Update fields
            for key, value in profile_data.items():
                if hasattr(profile, key) and value is not None:
                    setattr(profile, key, value)

            await db.commit()
            await db.refresh(profile)
        finally:
            # Whatever happened, the next read comes from the database.
            profile_resolver.invalidate_cache(user.id)

        logger.info(
            f"Updated {type(profile).__name__} for user_id={user.id}",
            extra={
                "user_id": user.id,
                "profile_type": type(profile).__name__,
            },
        )

        return profile

    @staticmethod
    async def delete_profile(user_id: int, db: AsyncSession) -> None:
        """
        Delete profile for a user (soft delete).

        Note: In practice, profiles are CASCADE deleted when user is deleted.
        This method is for manual cleanup if needed.

        Args:
            user_id: User ID
            db: Database session
        """
        # Get user first
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if not user:
            raise ProfileNotFoundError(user_id, UserType.NORMAL_USER)

        # Get profile
        profile = await profile_resolver.resolve(user, db)

        # Delete profile
        await db.delete(profile)
        await db.commit()

        # Invalidate cache
        profile_resolver.invalidate_cache(user_id)

        logger.info(
            f"Deleted {type(profile).__name__} for user_id={user_id}",
            extra={
                "user_id": user_id,
                "profile_type": type(profile).__name__,
            },
        )


    @staticmethod
    async def award_loyalty_points(
        user_id: int, points: int, db: AsyncSession
    ) -> Optional[UserProfile]:
        """
        Increment loyalty points for a user profile.

        Args:
            user_id: User ID
            points: Number of points to add
            db: Database session

        Returns:
            Updated UserProfile or None if not found
        """
        result = await db.execute(select(UserProfile).where(UserProfile.user_id == user_id))
        profile = result.scalar_one_or_none()

        if not profile:
            logger.warning(f"Could not award points: UserProfile not found for user_id={user_id}")
            return None

        profile.loyalty_points += points
        await db.flush()

        logger.info(
            f"Awarded {points} loyalty points to user_id={user_id}. New total: {profile.loyalty_points}"
        )

        return profile

    async def get_rewards_dashboard(
        self, user: User, db: AsyncSession
    ) -> Dict[str, Any]:
        """
        Consolidate rewards data for a user.
        """
        from app.wallets.wallet_service import WalletService
        from app.wallets.ledger_service import LedgerService
        from app.wallets.models import Voucher
        from sqlalchemy import select
        from datetime import datetime

        rewards = {
            "current_wallet_balance": Decimal("0.00"),
            "loyalty_points": 0,
            "active_vouchers_count": 0,
            "recent_transactions": [],
        }

        # 1. Resolve Profile
        profile = await self.get_profile(user, db)

        # 2. Get Loyalty Points (if UserProfile)
        if hasattr(profile, "loyalty_points") and isinstance(profile, UserProfile):
            rewards["loyalty_points"] = profile.loyalty_points

        # 3. Get Wallet Balance (if EmployeeProfile)
        if isinstance(profile, EmployeeProfile):
            try:
                wallet = await WalletService.get_employee_wallet(db, profile.id)
                rewards["current_wallet_balance"] = wallet.balance

                # Get recent wallet transactions
                recent_entries = await LedgerService.get_transaction_history(
                    db=db, wallet_id=wallet.id, limit=10
                )
                rewards["recent_transactions"] = [
                    {
                        "id": entry.id,
                        "type": entry.transaction_type.value,
                        "amount": entry.amount,
                        "reason": entry.reason.value,
                        "description": entry.description,
                        "created_at": entry.created_at,
                    }
                    for entry in recent_entries
                ]

                # Count unredeemed vouchers for employee's company
                v_query = select(Voucher).where(
                    Voucher.vendor_id == profile.vendor_id,
                    Voucher.is_redeemed == False,
                    (Voucher.expiry_date == None)
                    | (Voucher.expiry_date > datetime.utcnow()),
                )
                v_result = await db.execute(v_query)
                rewards["active_vouchers_count"] = len(v_result.scalars().all())
            except Exception:
                pass

        return rewards


# Singleton instance
profile_service = ProfileService()
