"""
Vendor Approval Service Extension

Enhanced vendor approval automation with wallet initialization and notifications.
This extends the existing VendorService with complete approval/rejection workflows.
"""

from datetime import datetime
from typing import Optional
import logging
import secrets
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status

from app.vendors.models import (
    Vendor,
    VendorStatus,
)
from app.users.models import User
from app.users.enums import UserType, UserStatus
from app.core.security import get_password_hash
from app.audit.service import audit_service
from app.audit.enums import AuditAction, AuditEntity

logger = logging.getLogger(__name__)


class VendorApprovalService:
    """Service for vendor approval automation workflows"""

    async def approve_vendor(
        self,
        db: AsyncSession,
        vendor_id: int,
        admin_id: int,
        admin_email: Optional[str] = None,
        send_notification: bool = True,
    ) -> dict:
        """
        Approve an existing vendor with complete automation.

        Automated Steps:
        1. Activate vendor
        2. Create/verify admin user
        3. Initialize vendor wallet
        4. Send approval notification

        Args:
            db: Database session
            vendor_id: Vendor ID to approve
            admin_id: Admin user approving
            admin_email: Email for vendor admin (optional)
            send_notification: Whether to send approval notification

        Returns:
            Dictionary with vendor, admin user, wallet, and temp password info
        """
        # 1. Get Vendor
        result = await db.execute(select(Vendor).where(Vendor.id == vendor_id))
        vendor = result.scalar_one_or_none()

        if not vendor:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Vendor {vendor_id} not found",
            )

        if vendor.status == VendorStatus.ACTIVE:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Vendor is already active",
            )

        # 2. Activate Vendor
        vendor.status = VendorStatus.ACTIVE
        
        # Assign Business ID if not already set (BS001 format)
        if not vendor.business_id:
            vendor.business_id = f"BS{vendor.id:03d}"
            logger.info(f"Assigned business_id={vendor.business_id} to vendor {vendor.id}")

        # 3. Check if admin user already exists
        from app.profiles.models import VendorProfile

        result = await db.execute(
            select(VendorProfile).where(
                VendorProfile.vendor_id == vendor_id
            )
        )
        existing_profile = result.scalar_one_or_none()

        if existing_profile:
            # Admin already exists
            admin_result = await db.execute(
                select(User).where(User.id == existing_profile.user_id)
            )
            admin_user = admin_result.scalar_one()
            temp_password = None
            logger.info(
                f"Vendor {vendor_id} already has admin user: {admin_user.email}"
            )
        else:
            # Create admin user
            effective_email = admin_email or vendor.contact_email
            
            if not effective_email:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="admin_email or vendor contact_email required when creating new admin user",
                )

            temp_password = secrets.token_urlsafe(12)
            admin_user = User(
                email=effective_email,
                password_hash=get_password_hash(temp_password),
                user_type=UserType.VENDOR_ADMIN,
                status=UserStatus.ACTIVE,
            )
            db.add(admin_user)
            await db.flush()

            # Create vendor profile
            profile = VendorProfile(
                user_id=admin_user.id,
                vendor_id=vendor.id,
                display_name=vendor.company_name,
            )
            db.add(profile)
            await db.flush()

            # 3.5 Assign VENDOR_ADMIN role
            try:
                from app.rbac.models import Role
                from app.rbac.services import UserRoleService
                from app.rbac.schemas import UserRoleAssign
                from app.rbac.enums import RoleScope

                # Check if role exists, if not create it (safe fallback)
                role_result = await db.execute(select(Role).where(Role.code == "VENDOR_ADMIN"))
                role = role_result.scalar_one_or_none()
                
                if not role:
                    role = Role(
                        name="Vendor Admin",
                        code="VENDOR_ADMIN",
                        scope=RoleScope.VENDOR,
                        description="Default role for vendor store administrators"
                    )
                    db.add(role)
                    await db.flush()
                
                # Assign role to user
                await UserRoleService.assign_role(
                    db, 
                    admin_user.id, 
                    UserRoleAssign(role_id=role.id),
                    assigned_by_id=admin_id
                )
                logger.info(f"Assigned VENDOR_ADMIN role to user {admin_user.id}")
            except Exception as e:
                logger.error(f"Failed to assign VENDOR_ADMIN role: {str(e)}")

        # 4. Initialize Wallet (if not exists)
        from app.wallets.enums import WalletType
        from app.wallets.models import Wallet

        wallet_result = await db.execute(
            select(Wallet).where(
                Wallet.vendor_id == vendor_id,
                Wallet.wallet_type == WalletType.VENDOR,
            )
        )
        wallet = wallet_result.scalar_one_or_none()

        if not wallet:
            try:
                # Create wallet directly (WalletService uses sync Session)
                from app.wallets.enums import WalletStatus

                wallet = Wallet(
                    wallet_type=WalletType.VENDOR,
                    vendor_id=vendor.id,
                    employee_id=None,
                    status=WalletStatus.ACTIVE,
                    version=1,
                )
                db.add(wallet)
                await db.flush()
                logger.info(f"Created vendor wallet: wallet_id={wallet.id}")
            except Exception as e:
                logger.error(f"Failed to create vendor wallet: {str(e)}")
                wallet = None

        # 5. Send Notification
        if send_notification:
            try:
                from app.notifications.service import notification_service

                if temp_password:
                    # Send approval email with new credentials
                    subject = f"Welcome to BigGift - Your {vendor.company_name} Store is Approved!"
                    content = f"""
                    <h2>Congratulations! Your Brand Store has been Approved</h2>
                    <p>Dear {vendor.company_name} Team,</p>
                    <p>We're excited to inform you that your brand store application has been approved!</p>
                    
                    <h3>Your LOGIN Credentials:</h3>
                    <ul>
                        <li><strong>Email:</strong> {admin_user.email}</li>
                        <li><strong>Temporary Password:</strong> {temp_password}</li>
                        <li><strong>Login URL:</strong> https://biggift.com/vendor/login</li>
                    </ul>
                    
                    <p><strong>Important:</strong> Please change your password after your first login.</p>
                    
                    <h3>Next Steps:</h3>
                    <ol>
                        <li>Log in to your vendor dashboard</li>
                        <li>Complete your store profile</li>
                        <li>Add your products</li>
                        <li>Start selling!</li>
                    </ol>
                    
                    <p>If you have any questions, please don't hesitate to contact our support team.</p>
                    
                    <p>Best regards,<br>The BigGift Team</p>
                    """
                else:
                    # Send approval email for existing user
                    subject = f"BigGift Update - Your {vendor.company_name} Store is Approved!"
                    content = f"""
                    <h2>Congratulations! Your Brand Store has been Approved</h2>
                    <p>Dear {vendor.company_name} Team,</p>
                    <p>We're excited to inform you that your brand store application has been approved!</p>
                    
                    <p>You can now access your vendor dashboard using your existing credentials at:</p>
                    <p><strong>Login URL:</strong> https://biggift.com/vendor/login</p>
                    
                    <h3>Next Steps:</h3>
                    <ol>
                        <li>Log in to your vendor dashboard</li>
                        <li>Complete your store profile</li>
                        <li>Add your products</li>
                        <li>Start selling!</li>
                    </ol>
                    
                    <p>If you have any questions, please don't hesitate to contact our support team.</p>
                    
                    <p>Best regards,<br>The BigGift Team</p>
                    """

                await notification_service.send_email(
                    db=db,
                    to=admin_user.email,
                    subject=subject,
                    content=content,
                )
                logger.info(f"Sent approval email to {admin_user.email}")
            except Exception as e:
                logger.error(f"Failed to send approval email: {str(e)}")

        # 6. PLATFORM AUDIT LOG
        await audit_service.log_action(
            db,
            user_id=admin_id,
            action=AuditAction.APPROVE,
            entity_type=AuditEntity.VENDOR,
            entity_id=str(vendor_id),
            changes={
                "vendor_name": vendor.company_name,
                "admin_email": admin_user.email,
            },
        )

        await db.commit()
        await db.refresh(vendor)

        return {
            "vendor_id": vendor.id,
            "vendor_name": vendor.company_name,
            "status": vendor.status.value,
            "admin_user": {
                "id": admin_user.id,
                "email": admin_user.email,
                "temporary_password": temp_password,
            },
            "wallet": (
                {
                    "id": wallet.id if wallet else None,
                    "balance": 0,
                }
                if wallet
                else None
            ),
            "approved_at": datetime.utcnow().isoformat(),
        }

    async def reject_vendor(
        self,
        db: AsyncSession,
        vendor_id: int,
        admin_id: int,
        reason: str,
        send_notification: bool = True,
    ) -> dict:
        """
        Reject a vendor application.

        Args:
            db: Database session
            vendor_id: Vendor ID to reject
            admin_id: Admin user rejecting
            reason: Rejection reason
            send_notification: Whether to send rejection notification

        Returns:
            Dictionary with rejection details
        """
        result = await db.execute(select(Vendor).where(Vendor.id == vendor_id))
        vendor = result.scalar_one_or_none()

        if not vendor:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Vendor {vendor_id} not found",
            )

        # Archive the vendor
        vendor.status = VendorStatus.ARCHIVED
        vendor.suspension_reason = f"REJECTED: {reason}"

        # Send notification
        if send_notification:
            try:
                from app.notifications.service import notification_service
                from app.profiles.models import VendorProfile

                # Get vendor admin email
                result = await db.execute(
                    select(VendorProfile).where(
                        VendorProfile.vendor_id == vendor_id,
                        VendorProfile.is_primary_admin == True,
                    )
                )
                profile = result.scalar_one_or_none()

                if profile:
                    user_result = await db.execute(
                        select(User).where(User.id == profile.user_id)
                    )
                    user = user_result.scalar_one_or_none()

                    if user:
                        await notification_service.send_email(
                            db=db,
                            to=user.email,
                            subject=f"Brand Store Application Update - {vendor.company_name}",
                            content=f"""
                            <h2>Brand Store Application Status</h2>
                            <p>Dear {vendor.company_name} Team,</p>
                            <p>Thank you for your interest in joining the BigGift platform.</p>
                            
                            <p>After careful review, we regret to inform you that we are unable to approve your brand store application at this time.</p>
                            
                            <h3>Reason:</h3>
                            <p>{reason}</p>
                            
                            <p>If you believe this decision was made in error or if you would like to reapply after addressing the concerns, please contact our support team.</p>
                            
                            <p>Best regards,<br>The BigGift Team</p>
                            """,
                        )
                        logger.info(f"Sent rejection email to {user.email}")
            except Exception as e:
                logger.error(f"Failed to send rejection email: {str(e)}")

        # 4. PLATFORM AUDIT LOG
        await audit_service.log_action(
            db,
            user_id=admin_id,
            action=AuditAction.REJECT,
            entity_type=AuditEntity.VENDOR,
            entity_id=str(vendor_id),
            changes={"reason": reason},
        )

        await db.commit()
        await db.refresh(vendor)

        return {
            "vendor_id": vendor.id,
            "vendor_name": vendor.company_name,
            "status": vendor.status.value,
            "rejection_reason": reason,
            "rejected_at": datetime.utcnow().isoformat(),
            "rejected_by": admin_id,
        }


# Global singleton instance
vendor_approval_service = VendorApprovalService()


def get_vendor_approval_service() -> VendorApprovalService:
    """Get the global vendor approval service instance"""
    return vendor_approval_service
