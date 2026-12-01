from typing import Union
import re
import secrets
import json
from datetime import datetime, timedelta, timezone
from typing import Optional, List, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from fastapi import HTTPException, status

from app.users.models import User
from app.users.enums import UserType
from app.auth.models import RefreshToken, OTP
from app.core.security import (
    get_password_hash,
    verify_password,
    create_access_token,
    create_refresh_token,
    create_mfa_token,
    hash_token,
)
from app.auth.schemas import UserCreate, Token
from app.profiles.models import UserProfile
from app.core.config import settings
from app.core.email import email_service
from app.core.settings_service import SettingsService
from app.auth.totp_service import TOTPService


class AuthService:
    def __init__(self, session: AsyncSession):
        self.session = session
        self.settings_service = SettingsService(session)

    async def validate_password_complexity(self, password: str) -> bool:
        """
        Validates password complexity requirements.
        """
        min_length = await self.settings_service.get_setting(
            "SECURITY:PASSWORD_MIN_LENGTH", 8
        )
        if len(password) < min_length:
            return False
        if not re.search(r"[A-Z]", password):
            return False
        if not re.search(r"[a-z]", password):
            return False
        if not re.search(r"\d", password):
            return False
        if not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
            return False
        return True

    async def register_customer(self, user_in: UserCreate) -> User:
        try:
            # Check complexity
            if not await self.validate_password_complexity(user_in.password):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Password must be at least 8 characters and include uppercase, lowercase, numbers, and symbols.",
                )

            # Check if email exists
            result = await self.session.execute(
                select(User).where(User.email == user_in.email)
            )
            if result.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Account already exists",
                )

            # Create user
            user = User(
                email=user_in.email,
                password_hash=get_password_hash(user_in.password),
                user_type=UserType.NORMAL_USER,
                is_superuser=False,
                permissions_version=1,
            )
            self.session.add(user)
            await self.session.flush()  # Get user.id

            # Create profile
            profile = UserProfile(
                user_id=user.id,
                full_name=(
                    user_in.full_name
                    if hasattr(user_in, "full_name")
                    else user_in.email.split("@")[0]
                ),
                phone_number=(
                    user_in.phone
                    if hasattr(user_in, "phone") and user_in.phone
                    else None
                ),
            )
            self.session.add(profile)

            await self.session.commit()
            await self.session.refresh(user)
            return user
        except HTTPException as he:
            raise he
        except Exception as e:
            await self.session.rollback()
            if (
                "duplicate key" in str(e)
                or "UniqueViolation" in str(e)
                or "IntegrityError" in str(type(e))
            ):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Account already exists",
                )
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Internal server error during registration",
            )

    async def authenticate(
        self, email: str, password: str, allowed_types: list[UserType]
    ) -> tuple[Optional[Token], Optional[User], bool, Optional[str]]:
        # 1. Fetch User
        result = await self.session.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()

        # Generic error message to prevent enumeration
        invalid_credentials = HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

        # 2. Verify User Exists
        if not user:
            raise invalid_credentials

        # 3. Check Lockout
        if user.locked_until and user.locked_until > datetime.utcnow():
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Account locked until {user.locked_until.strftime('%Y-%m-%d %H:%M:%S')} UTC.",
            )

        # 4. Verify Password
        if not verify_password(password, str(user.password_hash)):
            user.failed_login_attempts += 1
            max_attempts = await self.settings_service.get_setting(
                "SECURITY:MAX_LOGIN_ATTEMPTS", 5
            )
            if user.failed_login_attempts >= max_attempts:
                lockout_minutes = await self.settings_service.get_setting(
                    "SECURITY:ACCOUNT_LOCKED_TIMEOUT", 15
                )
                user.locked_until = datetime.utcnow() + timedelta(
                    minutes=lockout_minutes
                )
                user.failed_login_attempts = 0
            await self.session.commit()
            raise invalid_credentials

        # Reset on success
        user.failed_login_attempts = 0
        user.locked_until = None
        user.last_login_at = (
            datetime.utcnow()
        )  # Use naive datetime for DB compatibility
        await self.session.commit()

        # 5. Verify User Type (Role)
        if user.user_type not in allowed_types:
            raise invalid_credentials

        # 6. Check if 2FA is enabled
        if user.is_totp_enabled:
            mfa_token = create_mfa_token(user_id=user.id)
            return None, user, True, mfa_token

        # Generate Access Token
        access_token = create_access_token(
            user_id=user.id,
            email=user.email,
            user_type=user.user_type.value,
            permissions_version=user.permissions_version,
        )
        return (
            Token(access_token=access_token, token_type="bearer"),
            user,
            False,
            None,
        )

    async def login_with_mfa(self, user_id: int) -> tuple[Token, User]:
        """Finalize login after successful MFA."""
        result = await self.session.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=401, detail="User not found")

        access_token = create_access_token(
            user_id=user.id,
            email=user.email,
            user_type=user.user_type.value,
            permissions_version=user.permissions_version,
        )
        return Token(access_token=access_token, token_type="bearer"), user

    async def request_password_reset(self, email: str) -> None:
        """
        Generate and save an OTP for password reset.
        """
        result = await self.session.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Account with this email does not exist."
            )

        otp_code = "".join(secrets.choice("0123456789") for _ in range(6))
        expires_at = datetime.utcnow() + timedelta(minutes=10)

        otp = OTP(user_id=user.id, otp_code=otp_code, expires_at=expires_at)
        self.session.add(otp)
        await self.session.commit()

        # Construct email content
        subject = f"{otp_code} is your BigGift password reset code"
        html_content = f"""
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h2 style="color: #333;">Password Reset Request</h2>
            <p>Hello,</p>
            <p>You requested to reset your password. Use the following code to complete the process:</p>
            <div style="background: #f4f4f4; padding: 15px; text-align: center; border-radius: 5px; margin: 20px 0;">
                <h1 style="letter-spacing: 5px; color: #000; margin: 0;">{otp_code}</h1>
            </div>
            <p>This code is valid for 10 minutes. If you did not request this, please ignore this email.</p>
            <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="font-size: 12px; color: #888;">BigGift Platform - Dynamic Settings Enabled</p>
        </div>
        """

        from app.notifications.service import notification_service

        await notification_service.send_email(
            self.session,
            to=email,
            subject=subject,
            content=html_content,
            user_id=user.id,
        )

    async def reset_password_with_otp(
        self, email: str, otp_code: str, new_password: str
    ) -> bool:
        """
        Validate OTP and reset password.
        """
        result = await self.session.execute(select(User).where(User.email == email))
        user = result.scalar_one_or_none()
        if not user:
            return False

        result = await self.session.execute(
            select(OTP)
            .where(OTP.user_id == user.id)
            .where(OTP.otp_code == otp_code)
            .where(OTP.is_used == False)
            .where(OTP.expires_at > datetime.utcnow())
            .order_by(OTP.created_at.desc())
        )
        otp = result.scalar_one_or_none()
        if not otp:
            return False

        if not await self.validate_password_complexity(new_password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="New password does not meet complexity requirements.",
            )

        user.password_hash = get_password_hash(new_password)
        otp.is_used = True

        await self.session.commit()
        return True

    async def change_password(
        self, user: User, current_password: str, new_password: str
    ) -> bool:
        """
        Verify current password and update to new password.
        Used for authenticated users changing their own password.
        """
        # 1. Verify current password
        if not verify_password(current_password, str(user.password_hash)):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect.",
            )

        # 2. Prevent same password
        if current_password == new_password:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="New password cannot be the same as current password.",
            )

        # 3. Validate complexity
        if not await self.validate_password_complexity(new_password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="New password does not meet complexity requirements.",
            )

        # 4. Update password
        user.password_hash = get_password_hash(new_password)
        await self.session.commit()
        return True

    async def setup_totp(self, user_id: int) -> tuple[str, str, str]:
        """Initiate TOTP setup for a user."""
        result = await self.session.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")

        secret = TOTPService.generate_secret()
        user.totp_secret = secret
        await self.session.commit()

        uri = TOTPService.get_provisioning_uri(user.email, secret)
        qr_code = TOTPService.generate_qr_code_base64(uri)
        return secret, qr_code, uri

    async def verify_and_enable_totp(self, user_id: int, token: str) -> list[str]:
        """Verify the first TOTP token and enable 2FA."""
        result = await self.session.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user or not user.totp_secret:
            raise HTTPException(status_code=400, detail="TOTP not set up")

        if not TOTPService.verify_token(user.totp_secret, token):
            raise HTTPException(status_code=400, detail="Invalid TOTP token")

        user.is_totp_enabled = True
        plain_codes, hashed_json = TOTPService.generate_backup_codes()
        user.backup_codes = hashed_json

        await self.session.commit()
        return plain_codes

    async def verify_totp_login(self, user_id: int, token: str) -> bool:
        """Verify TOTP during login flow."""
        result = await self.session.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if not user or not user.totp_secret:
            return False

        if TOTPService.verify_token(user.totp_secret, token):
            return True

        if user.backup_codes:
            is_valid, updated_json = TOTPService.verify_and_consume_backup_code(
                user.backup_codes, token
            )
            if is_valid:
                user.backup_codes = updated_json
                await self.session.commit()
                return True

        return False


class TokenService:
    def __init__(self, session: AsyncSession):
        self.session = session

    async def create_refresh_token_for_user(self, user_id: int, device_id: str) -> str:
        token = create_refresh_token()
        token_hash_value = hash_token(token)

        settings_service = SettingsService(self.session)
        expire_days = await settings_service.get_setting(
            "SECURITY:REFRESH_TOKEN_EXPIRE_DAYS", settings.REFRESH_TOKEN_EXPIRE_DAYS
        )

        expires_at = datetime.utcnow() + timedelta(days=expire_days)

        refresh_token = RefreshToken(
            user_id=user_id,
            token_hash=token_hash_value,
            device_id=device_id,
            expires_at=expires_at,
        )

        self.session.add(refresh_token)
        await self.session.commit()

        return token

    async def rotate_refresh_token(
        self, old_token: str, device_id: str
    ) -> tuple[str, str]:
        token_hash_value = hash_token(old_token)

        result = await self.session.execute(
            select(RefreshToken).where(RefreshToken.token_hash == token_hash_value)
        )
        refresh_token = result.scalar_one_or_none()

        if not refresh_token:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid refresh token"
            )

        if refresh_token.revoked_at is not None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token has been revoked",
            )

        if refresh_token.expires_at < datetime.utcnow():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Refresh token has expired",
            )

        result = await self.session.execute(
            select(User).where(User.id == refresh_token.user_id)
        )
        user = result.scalar_one_or_none()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found"
            )

        refresh_token.revoked_at = datetime.utcnow()

        new_access_token = create_access_token(
            user_id=user.id,
            email=user.email,
            user_type=user.user_type.value,
            permissions_version=user.permissions_version,
        )

        new_refresh_token = await self.create_refresh_token_for_user(
            user_id=user.id, device_id=device_id
        )

        await self.session.commit()

        return (new_access_token, new_refresh_token)

    async def revoke_refresh_token(self, token: str) -> None:
        token_hash_value = hash_token(token)

        await self.session.execute(
            update(RefreshToken)
            .where(RefreshToken.token_hash == token_hash_value)
            .values(revoked_at=datetime.utcnow())
        )
        await self.session.commit()

    async def revoke_all_user_tokens(self, user_id: int) -> None:
        await self.session.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == user_id)
            .where(RefreshToken.revoked_at.is_(None))
            .values(revoked_at=datetime.utcnow())
        )
        await self.session.commit()

    async def revoke_device_tokens(self, user_id: int, device_id: str) -> None:
        await self.session.execute(
            update(RefreshToken)
            .where(RefreshToken.user_id == user_id)
            .where(RefreshToken.device_id == device_id)
            .where(RefreshToken.revoked_at.is_(None))
            .values(revoked_at=datetime.utcnow())
        )
        await self.session.commit()

    async def blacklist_token(self, jti: str, expires_at: Union[int, datetime]) -> None:
        """
        Add a JTI to the blacklist to revoke the token.
        """
        from app.auth.models import JWTBlacklist

        if isinstance(expires_at, (int, float)):
            expires_at_dt = datetime.fromtimestamp(expires_at, tz=timezone.utc)
        else:
            expires_at_dt = expires_at

        # Check if already blacklisted to avoid duplicates
        result = await self.session.execute(
            select(JWTBlacklist).where(JWTBlacklist.jti == jti)
        )
        if result.scalar_one_or_none():
            return

        blacklist_entry = JWTBlacklist(jti=jti, expires_at=expires_at_dt)
        self.session.add(blacklist_entry)
        await self.session.commit()
