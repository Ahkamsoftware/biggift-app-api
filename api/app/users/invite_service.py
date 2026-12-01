"""
Employee Invite Service

Service for managing employee invite tokens, including generation,
validation, consumption, and email sending.
"""

import hashlib
import secrets
import uuid
from datetime import datetime, timedelta
from typing import Tuple

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.users.models import EmployeeInvite, User
from app.users.enums import UserStatus


class InviteService:
    """Service for employee invite token management"""

    TOKEN_EXPIRY_HOURS = 72  # 3 days default expiry
    TOKEN_LENGTH = 32  # UUID4 = 36 chars with hyphens, 32 without

    @staticmethod
    def generate_token() -> Tuple[str, str]:
        """
        Generate a secure invite token pair.

        Returns:
            Tuple[plain_token, hashed_token]:
                - plain_token: UUID4 string to send in email
                - hashed_token: SHA-256 hash to store in database
        """
        plain_token = str(uuid.uuid4())
        hashed_token = hashlib.sha256(plain_token.encode("utf-8")).hexdigest()
        return plain_token, hashed_token

    @staticmethod
    async def create_invite(
        db: AsyncSession,
        employee_id: int,
        expiry_hours: int = TOKEN_EXPIRY_HOURS,
    ) -> EmployeeInvite:
        """
        Create a new invite record for an employee.

        Args:
            db: Database session
            employee_id: User ID of the employee
            expiry_hours: Token expiry duration in hours

        Returns:
            EmployeeInvite: Created invite record (does not include plain token)
        """
        plain_token, hashed_token = InviteService.generate_token()
        expires_at = datetime.utcnow() + timedelta(hours=expiry_hours)

        invite = EmployeeInvite(
            employee_id=employee_id,
            token_hash=hashed_token,
            expires_at=expires_at,
            is_used=False,
        )

        db.add(invite)
        await db.commit()
        await db.refresh(invite)

        # Store plain token as transient attribute for email sending
        invite.plain_token = plain_token  # type: ignore

        return invite

    @staticmethod
    async def validate_token(
        db: AsyncSession, plain_token: str
    ) -> EmployeeInvite:
        """
        Validate an invite token.

        Args:
            db: Database session
            plain_token: Plain token from email link

        Returns:
            EmployeeInvite: Valid invite record

        Raises:
            HTTPException: If token is invalid, expired, or already used
        """
        hashed_token = hashlib.sha256(plain_token.encode("utf-8")).hexdigest()

        # Fetch invite by hash
        result = await db.execute(
            select(EmployeeInvite).where(EmployeeInvite.token_hash == hashed_token)
        )
        invite = result.scalar_one_or_none()

        if not invite:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Invalid or expired invite token",
            )

        # Check if token is already used
        if invite.is_used:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invite token has already been used",
            )

        # Check if token is expired
        if datetime.utcnow() > invite.expires_at:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invite token has expired",
            )

        return invite

    @staticmethod
    async def consume_token(
        db: AsyncSession, invite: EmployeeInvite
    ) -> None:
        """
        Mark an invite token as used.

        Args:
            db: Database session
            invite: Invite record to mark as used
        """
        invite.is_used = True
        invite.used_at = datetime.utcnow()
        await db.commit()

    @staticmethod
    async def activate_employee(
        db: AsyncSession, employee_id: int, password_hash: str
    ) -> User:
        """
        Activate employee account after password setup.

        Args:
            db: Database session
            employee_id: User ID
            password_hash: Hashed password

        Returns:
            User: Updated user record

        Raises:
            HTTPException: If user not found
        """
        result = await db.execute(select(User).where(User.id == employee_id))
        user = result.scalar_one_or_none()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Employee not found",
            )

        # Update password and activate account
        user.password_hash = password_hash
        user.status = UserStatus.ACTIVE

        await db.commit()
        await db.refresh(user)

        return user

    @staticmethod
    async def send_invite_email(
        db: AsyncSession,
        employee_email: str,
        employee_name: str,
        employee_user_id: int,
        invite_token: str,
        vendor_id: int,
        vendor_name: str,
        send_test_mail: bool = False,
        test_recipient_email: str | None = None,
    ) -> dict:
        """
        Send invite email using EmailService.

        Args:
            db: Database session
            employee_email: Employee email address
            employee_name: Employee full name
            employee_user_id: Employee user ID
            invite_token: Plain invite token
            vendor_id: Vendor ID
            vendor_name: Vendor/company name
            send_test_mail: If True, send to test recipient instead
            test_recipient_email: Test recipient email (fallback to config)

        Returns:
            dict: Email delivery result with status
        """
        from app.core.email.service import email_service
        from app.core.email.config import email_config
        from app.core.email.logging_service import EmailLoggingService
        
        # Build setup link
        setup_link = f"{email_config.FRONTEND_BASE_URL}/setup-password?token={invite_token}"
        
        # Send email
        email_response = await email_service.send_employee_invite(
            employee_email=employee_email,
            employee_name=employee_name,
            vendor_name=vendor_name,
            setup_link=setup_link,
            expiry_hours=InviteService.TOKEN_EXPIRY_HOURS,
            test_mode=send_test_mail,
            test_recipient=test_recipient_email,
        )
        
        # Log delivery
        await EmailLoggingService.log_email_delivery(
            db=db,
            email_response=email_response,
            email_type="employee_invite",
            recipient_user_id=employee_user_id,
            is_test_mode=send_test_mail,
            original_recipient=employee_email if send_test_mail else None,
            test_recipient=test_recipient_email if send_test_mail else None,
            subject=f"You're Invited to Join {vendor_name}",
            metadata={"vendor_id": vendor_id, "token_preview": invite_token[:8]},
        )
        
        return {
            "status": email_response.status.value,
            "email_id": email_response.email_id,
            "recipient": email_response.recipient,
            "sent_at": email_response.sent_at.isoformat(),
        }

    @staticmethod
    async def get_invite_by_employee_id(
        db: AsyncSession, employee_id: int
    ) -> EmployeeInvite | None:
        """
        Get the most recent invite for an employee.

        Args:
            db: Database session
            employee_id: User ID

        Returns:
            EmployeeInvite or None if not found
        """
        result = await db.execute(
            select(EmployeeInvite)
            .where(EmployeeInvite.employee_id == employee_id)
            .order_by(EmployeeInvite.created_at.desc())
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def resend_invite(
        db: AsyncSession, employee_id: int
    ) -> EmployeeInvite:
        """
        Resend invite to an employee (creates new token).

        Args:
            db: Database session
            employee_id: User ID

        Returns:
            EmployeeInvite: New invite record

        Raises:
            HTTPException: If employee not found or already active
        """
        # Check if user exists and is still in INVITE_SENT status
        result = await db.execute(select(User).where(User.id == employee_id))
        user = result.scalar_one_or_none()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Employee not found",
            )

        if user.status != UserStatus.INVITE_SENT:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot resend invite. Employee status is {user.status}",
            )

        # Create new invite (old one will remain in DB but won't be used)
        invite = await InviteService.create_invite(db, employee_id)

        return invite
