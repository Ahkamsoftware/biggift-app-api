from datetime import datetime, timedelta, timezone
from typing import Any, Union, Optional
import hashlib
import secrets
import uuid

from jose import jwt, JWTError
from passlib.context import CryptContext

from app.core.config import settings

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

ALGORITHM = settings.ALGORITHM


def create_access_token(
    user_id: int,
    email: str,
    user_type: str,
    permissions_version: int,
    expires_delta: Optional[timedelta] = None,
) -> str:
    """
    Create an access token with full payload structure.

    Payload includes:
    - sub: email (standard JWT claim)
    - user_id: database primary key
    - user_type: role discrimination
    - token_type: "access"
    - permissions_version: for instant permission revocation
    - iat: issued at
    - exp: expiration
    """
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )

    to_encode = {
        "sub": email,
        "user_id": user_id,
        "user_type": user_type,
        "token_type": "access",
        "jti": str(uuid.uuid4()),
        "permissions_version": permissions_version,
        "iat": datetime.now(timezone.utc),
        "exp": expire,
    }

    encoded_jwt = jwt.encode(
        to_encode, settings.SECRET_KEY, algorithm=ALGORITHM
    )
    return encoded_jwt


def create_mfa_token(user_id: int) -> str:
    """
    Create a short-lived token for MFA challenge.
    Valid for 5 minutes.
    """
    expire = datetime.now(timezone.utc) + timedelta(minutes=5)
    to_encode = {
        "user_id": user_id,
        "token_type": "mfa_challenge",
        "iat": datetime.now(timezone.utc),
        "exp": expire,
    }
    encoded_jwt = jwt.encode(
        to_encode, settings.SECRET_KEY, algorithm=ALGORITHM
    )
    return encoded_jwt


def create_refresh_token() -> str:
    """
    Create a cryptographically secure refresh token.
    Returns a random 64-character hex string.
    """
    return secrets.token_hex(32)


def hash_token(token: str) -> str:
    """
    Create SHA-256 hash of a token for database storage.
    Never store tokens in plain text.
    """
    return hashlib.sha256(token.encode()).hexdigest()


def verify_token(token: str, expected_type: str = "access") -> Optional[dict]:
    """
    Verify and decode a JWT token.

    Returns payload dict if valid, None if invalid.
    Checks token_type matches expected_type.
    """
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[ALGORITHM]
        )

        token_type = payload.get("token_type")
        if token_type != expected_type:
            return None

        return payload
    except JWTError:
        return None


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)
