"""
JWT Token Handler

Centralized JWT token creation, validation, and management.
Separated from core/security.py for cleaner separation of concerns.
"""

from datetime import datetime, timedelta, timezone
from typing import Optional, Dict, Any
import uuid

from jose import jwt, JWTError

from app.core.config import settings


class JWTHandler:
    """
    Handles all JWT token operations.
    
    Token Types:
    - access: API authentication (24h TTL)
    - refresh: Token renewal (7d TTL)
    - mfa: MFA verification (5m TTL)
    """
    
    ALGORITHM = settings.ALGORITHM
    SECRET_KEY = settings.SECRET_KEY
    
    @classmethod
    def create_access_token(
        cls,
        user_id: int,
        email: str,
        user_type: str,
        permissions_version: int,
        expires_delta: Optional[timedelta] = None,
    ) -> str:
        """
        Create JWT access token.
        
        Payload Structure:
        - sub: email (JWT standard claim)
        - user_id: database primary key
        - user_type: role discrimination (SUPER_ADMIN, VENDOR_ADMIN, etc.)
        - token_type: "access"
        - permissions_version: for instant permission revocation
        - jti: unique token ID (for blacklisting)
        - iat: issued at timestamp
        - exp: expiration timestamp
        
        Args:
            user_id: User database ID
            email: User email
            user_type: UserType enum value
            permissions_version: Current permissions version from user record
            expires_delta: Optional custom expiration time
            
        Returns:
            Encoded JWT token string
        """
        if expires_delta:
            expire = datetime.now(timezone.utc) + expires_delta
        else:
            expire = datetime.now(timezone.utc) + timedelta(
                minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
            )
        
        payload = {
            "sub": email,
            "user_id": user_id,
            "user_type": user_type,
            "token_type": "access",
            "jti": str(uuid.uuid4()),
            "permissions_version": permissions_version,
            "iat": datetime.now(timezone.utc),
            "exp": expire,
        }
        
        return jwt.encode(payload, cls.SECRET_KEY, algorithm=cls.ALGORITHM)
    
    @classmethod
    def create_refresh_token(
        cls,
        user_id: int,
        email: str,
        device_id: Optional[str] = None,
    ) -> str:
        """
        Create JWT refresh token.
        
        Used to obtain new access tokens without re-authentication.
        
        Args:
            user_id: User database ID
            email: User email
            device_id: Optional device identifier for multi-device support
            
        Returns:
            Encoded JWT refresh token
        """
        expire = datetime.now(timezone.utc) + timedelta(
            days=settings.REFRESH_TOKEN_EXPIRE_DAYS
        )
        
        payload = {
            "sub": email,
            "user_id": user_id,
            "token_type": "refresh",
            "jti": str(uuid.uuid4()),
            "device_id": device_id,
            "iat": datetime.now(timezone.utc),
            "exp": expire,
        }
        
        return jwt.encode(payload, cls.SECRET_KEY, algorithm=cls.ALGORITHM)
    
    @classmethod
    def create_mfa_token(cls, user_id: int, email: str) -> str:
        """
        Create temporary MFA verification token.
        
        Short-lived token (5 minutes) for MFA flow.
        
        Args:
            user_id: User database ID
            email: User email
            
        Returns:
            Encoded JWT MFA token
        """
        expire = datetime.now(timezone.utc) + timedelta(minutes=5)
        
        payload = {
            "sub": email,
            "user_id": user_id,
            "token_type": "mfa",
            "jti": str(uuid.uuid4()),
            "iat": datetime.now(timezone.utc),
            "exp": expire,
        }
        
        return jwt.encode(payload, cls.SECRET_KEY, algorithm=cls.ALGORITHM)
    
    @classmethod
    def verify_token(
        cls,
        token: str,
        expected_type: Optional[str] = None,
    ) -> Optional[Dict[str, Any]]:
        """
        Verify and decode JWT token.
        
        Args:
            token: JWT token string
            expected_type: Expected token_type ("access", "refresh", "mfa")
            
        Returns:
            Decoded payload dict if valid, None if invalid
        """
        try:
            payload = jwt.decode(
                token,
                cls.SECRET_KEY,
                algorithms=[cls.ALGORITHM],
            )
            
            # Validate token type if specified
            if expected_type and payload.get("token_type") != expected_type:
                return None
            
            return payload
            
        except JWTError:
            return None
    
    @classmethod
    def extract_token_id(cls, token: str) -> Optional[str]:
        """
        Extract JTI (JWT ID) from token without full validation.
        
        Useful for blacklist checks.
        
        Args:
            token: JWT token string
            
        Returns:
            JTI string if present, None otherwise
        """
        try:
            payload = jwt.decode(
                token,
                cls.SECRET_KEY,
                algorithms=[cls.ALGORITHM],
                options={"verify_exp": False}  # Don't care about expiration for blacklist
            )
            return payload.get("jti")
        except JWTError:
            return None
