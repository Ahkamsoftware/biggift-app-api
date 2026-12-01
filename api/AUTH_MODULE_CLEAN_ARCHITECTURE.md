# 🏛️ AUTH MODULE CLEAN ARCHITECTURE

**Demonstrating Clean Architecture Pattern for Authentication Module**

---

## 📦 Module Structure

```
app/auth/
├── __init__.py
├── routes.py              # 🎯 API Endpoints (thin controllers)
├── services.py            # 💼 Business Logic (core functionality)
├── schemas.py             # 📋 Pydantic Models (validation)
├── models.py              # 🗄️ SQLAlchemy Models (persistence)
├── dependencies.py        # 🔗 FastAPI Dependencies (auth guards)
├── jwt_handler.py         # 🔐 JWT Operations (NEW - clean separation)
└── totp_service.py        # 🔒 2FA/MFA Logic (security feature)
```

---

## 🎯 Separation of Concerns

### Layer 1: Routes (API Controllers) - THIN

**Purpose:** HTTP request/response handling ONLY

```python
# routes.py - CLEAN EXAMPLE

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.ratelimit import rate_limit
from app.auth.schemas import LoginRequest, LoginResponse, UserCreate, UserResponse
from app.auth.services import AuthService
from app.auth.dependencies import get_current_user
from app.users.models import User

router = APIRouter()


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit(5, 60))],
    tags=["AUTH - CUSTOMER"],
    summary="Register new customer account",
)
async def register_customer(
    user_data: UserCreate,  # ✅ Pydantic validation
    session: AsyncSession = Depends(get_session),  # ✅ Dependency injection
):
    """
    Register a new customer account.
    
    Business logic delegated to AuthService.
    Route responsibility: HTTP handling only.
    """
    # ✅ THIN CONTROLLER: Delegate to service
    service = AuthService(session)
    user = await service.register_customer(user_data)
    
    # ✅ Return validated response
    return UserResponse.model_validate(user)


@router.post(
    "/login",
    response_model=LoginResponse,
    dependencies=[Depends(rate_limit(5, 60))],
    tags=["AUTH - CUSTOMER"],
)
async def login_customer(
    credentials: LoginRequest,
    session: AsyncSession = Depends(get_session),
):
    """
    Authenticate customer and return JWT tokens.
    """
    service = AuthService(session)
    return await service.authenticate_customer(credentials)


@router.get(
    "/me",
    response_model=UserResponse,
    dependencies=[Depends(get_current_user)],  # ✅ Auth requirement clear
)
async def get_current_user_info(
    current_user: User = Depends(get_current_user),
):
    """
    Get current authenticated user's information.
    
    No service call needed - user already loaded by dependency.
    """
    return UserResponse.model_validate(current_user)
```

**✅ What Makes This Clean:**
- No database queries in route handlers
- No business logic (validation, hashing, etc.)
- Clear dependencies declared
- Thin HTTP layer
- Easy to test
- Single responsibility

**❌ Anti-Pattern Example:**
```python
# ❌ BAD: Fat controller
@router.post("/register")
async def register(user_data: UserCreate, session: AsyncSession = Depends(get_session)):
    # ❌ Business logic in route
    if len(user_data.password) < 8:
        raise HTTPException(400, "Password too short")
    
    # ❌ Direct DB query
    existing = await session.execute(select(User).where(User.email == user_data.email))
    if existing.scalar_one_or_none():
        raise HTTPException(400, "Email exists")
    
    # ❌ Password hashing in route
    hashed = bcrypt.hashpw(user_data.password.encode(), bcrypt.gensalt())
    
    # ❌ Direct model creation
    user = User(email=user_data.email, password_hash=hashed)
    session.add(user)
    await session.commit()
    
    return user
```

---

### Layer 2: Services (Business Logic) - CORE

**Purpose:** Encapsulate business rules and orchestration

```python
# services.py - CLEAN EXAMPLE

from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status

from app.users.models import User
from app.users.enums import UserType
from app.profiles.models import UserProfile
from app.auth.schemas import UserCreate, LoginRequest, LoginResponse
from app.auth.jwt_handler import JWTHandler
from app.core.security import get_password_hash, verify_password
from app.core.settings_service import SettingsService


class AuthService:
    """
    Authentication business logic.
    
    Responsibilities:
    - User registration workflow
    - Authentication & authorization
    - Password validation
    - Token generation
    - Profile creation
    
    Does NOT:
    - Handle HTTP requests (that's routes.py)
    - Define validation rules (that's schemas.py)
    - Manage tokens (that's jwt_handler.py)
    """
    
    def __init__(self, session: AsyncSession):
        self.session = session
        self.settings_service = SettingsService(session)
    
    async def register_customer(self, user_data: UserCreate) -> User:
        """
        Register a new customer account.
        
        Business Flow:
        1. Validate password complexity
        2. Check email uniqueness
        3. Create user record
        4. Create customer profile
        5. Send welcome email (async via Celery)
        
        Args:
            user_data: Validated user registration data
            
        Returns:
            Created user record
            
        Raises:
            HTTPException 400: Email already exists
            HTTPException 400: Password doesn't meet requirements
        """
        # ✅ Business rule: Password complexity
        if not await self._validate_password_complexity(user_data.password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password must be at least 8 characters and include uppercase, lowercase, numbers, and symbols.",
            )
        
        # ✅ Business rule: Email uniqueness
        if await self._email_exists(user_data.email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An account with this email already exists",
            )
        
        # ✅ Create user
        user = User(
            email=user_data.email,
            password_hash=get_password_hash(user_data.password),
            user_type=UserType.NORMAL_USER,
            is_superuser=False,
            permissions_version=1,
        )
        self.session.add(user)
        await self.session.flush()  # Get user.id
        
        # ✅ Create customer profile
        profile = UserProfile(
            user_id=user.id,
            full_name=user_data.full_name or user_data.email.split("@")[0],
            phone_number=user_data.phone,
        )
        self.session.add(profile)
        
        await self.session.commit()
        await self.session.refresh(user)
        
        # ✅ Trigger async email (non-blocking)
        from app.tasks.email_tasks import send_welcome_email
        send_welcome_email.delay(user.email, user.id)
        
        return user
    
    async def authenticate_customer(
        self,
        credentials: LoginRequest,
    ) -> LoginResponse:
        """
        Authenticate customer and generate tokens.
        
        Business Flow:
        1. Verify email and password
        2. Check account status
        3. Check MFA requirement
        4. Generate tokens
        5. Load profile data
        
        Args:
            credentials: Login email and password
            
        Returns:
            Login response with tokens and user data
            
        Raises:
            HTTPException 401: Invalid credentials
            HTTPException 403: Account disabled
        """
        # ✅ Fetch user
        user = await self._get_user_by_email(credentials.email)
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid credentials",
            )
        
        # ✅ Verify password
        if not verify_password(credentials.password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid credentials",
            )
        
        # ✅ Business rule: Account must be active
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account is disabled",
            )
        
        # ✅ Check MFA requirement
        if user.mfa_enabled:
            mfa_token = JWTHandler.create_mfa_token(user.id, user.email)
            return LoginResponse(
                mfa_required=True,
                mfa_token=mfa_token,
            )
        
        # ✅ Generate tokens
        access_token = JWTHandler.create_access_token(
            user_id=user.id,
            email=user.email,
            user_type=user.user_type.value,
            permissions_version=user.permissions_version,
        )
        
        refresh_token = JWTHandler.create_refresh_token(
            user_id=user.id,
            email=user.email,
            device_id=credentials.device_id,
        )
        
        # ✅ Load profile data (could be separate service call)
        profile_data = await self._get_user_profile(user.id)
        
        return LoginResponse(
            access_token=access_token,
            refresh_token=refresh_token,
            token_type="bearer",
            user=user,
            profile=profile_data,
        )
    
    # ============ Private Helper Methods ============
    
    async def _validate_password_complexity(self, password: str) -> bool:
        """Validate password meets security requirements."""
        min_length = await self.settings_service.get_setting(
            "SECURITY:PASSWORD_MIN_LENGTH", default=8
        )
        
        if len(password) < min_length:
            return False
        
        # Must have uppercase, lowercase, digit, special char
        import re
        return all([
            re.search(r"[A-Z]", password),
            re.search(r"[a-z]", password),
            re.search(r"\d", password),
            re.search(r'[!@#$%^&*(),.?":{}|<>]', password),
        ])
    
    async def _email_exists(self, email: str) -> bool:
        """Check if email is already registered."""
        result = await self.session.execute(
            select(User).where(User.email == email)
        )
        return result.scalar_one_or_none() is not None
    
    async def _get_user_by_email(self, email: str) -> Optional[User]:
        """Fetch user by email."""
        result = await self.session.execute(
            select(User).where(User.email == email)
        )
        return result.scalar_one_or_none()
    
    async def _get_user_profile(self, user_id: int) -> Optional[dict]:
        """Load user profile data."""
        # Delegate to profile service/resolver
        from app.core.profile_resolver import profile_resolver
        return await profile_resolver.get_minimal_profile_data_by_id(self.session, user_id)
```

**✅ What Makes This Clean:**
- Single responsibility (authentication only)
- No HTTP concerns (no Request/Response objects)
- Composable (can be used from other services)
- Testable (no dependencies on FastAPI)
- Clear business logic flow
- Private methods for internal operations

---

### Layer 3: Schemas (Data Validation)

**Purpose:** Request/response validation and serialization

```python
# schemas.py - CLEAN EXAMPLE

from typing import Optional
from datetime import datetime
from pydantic import BaseModel, EmailStr, Field, ConfigDict


class UserCreate(BaseModel):
    """
    Customer registration request.
    
    Validation Rules:
    - Email: Must be valid email format
    - Password: Min 8 chars (enforced in service for complexity)
    - Full name: Optional, max 100 chars
    - Phone: Optional, E.164 format
    """
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=100)
    full_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, pattern=r"^\+?[1-9]\d{1,14}$")
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "email": "john.customer@example.com",
                "password": "SecurePass123!",
                "full_name": "John Doe",
                "phone": "+919876543210",
            }
        }
    )


class LoginRequest(BaseModel):
    """Customer login credentials."""
    email: EmailStr
    password: str = Field(..., min_length=1)
    device_id: Optional[str] = None
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "email": "john.customer@example.com",
                "password": "SecurePass123!",
                "device_id": "web_chrome_2024",
            }
        }
    )


class UserResponse(BaseModel):
    """
    User data response (excludes sensitive fields).
    
    Used in:
    - Registration response
    - Profile view
    - User listing
    """
    id: int
    email: EmailStr
    full_name: Optional[str] = None
    user_type: str
    is_active: bool
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class LoginResponse(BaseModel):
    """
    Login success response.
    
    Includes tokens, user data, and profile information.
    MFA-aware: Returns mfa_required=True if 2FA enabled.
    """
    access_token: Optional[str] = None
    refresh_token: Optional[str] = None
    token_type: str = "bearer"
    mfa_required: bool = False
    mfa_token: Optional[str] = None
    user: Optional[UserResponse] = None
    profile: Optional[dict] = None
```

**✅ What Makes This Clean:**
- Focused on data structure
- No business logic
- Clear validation rules
- Helpful examples for Swagger
- Reusable across routes

---

### Layer 4: Dependencies (Auth Guards)

**Purpose:** Reusable authentication and authorization checks

```python
# dependencies.py - CLEAN EXAMPLE

from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.db import get_session
from app.auth.jwt_handler import JWTHandler
from app.users.models import User
from app.users.enums import UserType

security = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    session: AsyncSession = Depends(get_session),
) -> User:
    """
    Extract and validate current authenticated user from JWT token.
    
    Validation Steps:
    1. Extract token from Authorization header
    2. Verify token signature and expiration
    3. Check token blacklist
    4. Fetch user from database
    5. Validate permissions version (force re-auth if changed)
    
    Returns:
        Authenticated User object
        
    Raises:
        HTTPException 401: Invalid or expired token
    """
    # ✅ Validate credentials present
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # ✅ Verify token
    token = credentials.credentials
    payload = JWTHandler.verify_token(token, expected_type="access")
    
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user_id = payload.get("user_id")
    token_permissions_version = payload.get("permissions_version")
    jti = payload.get("jti")
    
    # ✅ Check token blacklist
    if jti and await _is_token_blacklisted(session, jti):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has been revoked",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # ✅ Fetch user
    user = await _get_user_by_id(session, user_id)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # ✅ Validate permissions version (instant revocation)
    if token_permissions_version != user.permissions_version:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your permissions have been updated. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    return user


async def require_role(*allowed_roles: UserType):
    """
    Dependency factory for role-based access control.
    
    Usage:
        @router.get("/admin/users", dependencies=[Depends(require_role(UserType.SUPER_ADMIN))])
        async def list_users():
            ...
    """
    async def role_checker(user: User = Depends(get_current_user)) -> User:
        if user.user_type not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Requires one of: {[r.value for r in allowed_roles]}",
            )
        return user
    
    return role_checker


async def require_admin(user: User = Depends(get_current_user)) -> User:
    """Require super admin or sub-admin."""
    if user.user_type not in [UserType.SUPER_ADMIN, UserType.SUB_ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )
    return user


async def require_vendor_context(user: User = Depends(get_current_user)) -> User:
    """Require vendor admin or employee (for vendor-scoped operations)."""
    if user.user_type not in [UserType.VENDOR_ADMIN, UserType.VENDOR_EMPLOYEE]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vendor access required",
        )
    
    if not user.vendor_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User has no vendor association",
        )
    
    return user


# ============ Private Helper Functions ============

async def _is_token_blacklisted(session: AsyncSession, jti: str) -> bool:
    """Check if token is blacklisted."""
    from app.auth.models import JWTBlacklist
    
    result = await session.execute(
        select(JWTBlacklist).where(JWTBlacklist.jti == jti)
    )
    return result.scalar_one_or_none() is not None


async def _get_user_by_id(session: AsyncSession, user_id: int) -> Optional[User]:
    """Fetch user by ID."""
    result = await session.execute(
        select(User).where(User.id == user_id)
    )
    return result.scalar_one_or_none()
```

**✅ What Makes This Clean:**
- Composable dependencies
- Clear access control
- Reusable across routes
- Declarative guards
- FastAPI native pattern

---

### Layer 5: JWT Handler (Security Operations)

**Purpose:** Isolated token operations

```python
# jwt_handler.py - Already created! ✅

from app.auth.jwt_handler import JWTHandler

# Create token
token = JWTHandler.create_access_token(
    user_id=user.id,
    email=user.email,
    user_type=user.user_type.value,
    permissions_version=user.permissions_version,
)

# Verify token
payload = JWTHandler.verify_token(token, expected_type="access")

# Extract token ID
jti = JWTHandler.extract_token_id(token)
```

**✅ Benefits:**
- Single source of truth for token operations
- Easy to unit test
- Can swap JWT library without changing calling code
- Clear API surface

---

### Layer 6: Models (Data Persistence)

**Purpose:** Database schema definition

```python
# models.py - EXAMPLE (no changes needed)

from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime

from app.core.db import Base


class User(Base):
    """User account model."""
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=False)
    user_type = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    permissions_version = Column(Integer, default=1)
    mfa_enabled = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    profile = relationship("UserProfile", back_populates="user", uselist=False)
    refresh_tokens = relationship("RefreshToken", back_populates="user")


class RefreshToken(Base):
    """Refresh token storage."""
    __tablename__ = "refresh_tokens"
    
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    token_hash = Column(String, unique=True, nullable=False)
    device_id = Column(String, nullable=True)
    expires_at = Column(DateTime, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="refresh_tokens")
```

---

## 🎯 Clean Architecture Principles Applied

### 1. Dependency Inversion

```python
# ✅ Routes depend on abstract service interface
# ✅ Services depend on abstract session interface
# ✅ No layer depends on higher layer

routes.py → services.py → models.py
   ↓            ↓              ↓
schemas.py ← dependencies.py ← db.py
```

### 2. Single Responsibility

Each module has ONE clear purpose:
- `routes.py` - HTTP handling
- `services.py` - Business logic
- `schemas.py` - Validation
- `models.py` - Persistence
- `dependencies.py` - Access control
- `jwt_handler.py` - Token operations

### 3. Separation of Concerns

```python
# Security concern → jwt_handler.py
# Business logic → services.py
# HTTP handling → routes.py
# Data validation → schemas.py
# Access control → dependencies.py
```

### 4. Testability

```python
# Unit test service (no FastAPI needed)
async def test_register_customer():
    session = create_test_session()
    service = AuthService(session)
    user = await service.register_customer(user_data)
    assert user.email == "test@example.com"

# Integration test route (with FastAPI)
async def test_register_endpoint(client):
    response = await client.post("/auth/register", json={...})
    assert response.status_code == 201
```

---

## 🏆 Clean vs Dirty Architecture

### ❌ Dirty (Anti-Pattern)

```python
# routes.py - Everything in one place
@router.post("/register")
async def register(
    email: str,
    password: str,
    session: AsyncSession = Depends(get_session),
):
    # ❌ Validation in route
    if "@" not in email:
        raise HTTPException(400, "Invalid email")
    
    # ❌ Business logic in route
    if len(password) < 8:
        raise HTTPException(400, "Password too short")
    
    # ❌ DB query in route
    existing = await session.execute(select(User).where(User.email == email))
    if existing.scalar_one_or_none():
        raise HTTPException(400, "Email exists")
    
    # ❌ Security logic in route
    import bcrypt
    hashed = bcrypt.hashpw(password.encode(), bcrypt.gensalt())
    
    # ❌ Direct model creation
    user = User(email=email, password_hash=hashed, user_type="NORMAL_USER")
    session.add(user)
    await session.commit()
    
    return {"id": user.id, "email": user.email}
```

**Problems:**
- Hard to test
- Hard to maintain
- Violates SRP
- Not reusable
- Tightly coupled

### ✅ Clean (Best Practice)

```python
# routes.py - Thin controller
@router.post("/register", response_model=UserResponse)
async def register(
    user_data: UserCreate,  # ✅ Pydantic validates
    session: AsyncSession = Depends(get_session),
):
    service = AuthService(session)  # ✅ Dependency injection
    user = await service.register_customer(user_data)  # ✅ Business logic in service
    return user  # ✅ Pydantic serializes
```

**Benefits:**
- Easy to test
- Easy to maintain
- Follows SRP
- Reusable
- Loosely coupled

---

## 📊 Comparison Matrix

| Aspect | Dirty | Clean (our implementation) |
|--------|-------|-------------|
| Route length | 50-100 lines | 10-20 lines |
| Business logic location | Routes | Services |
| DB queries | In routes | In services |
| Testability | Hard | Easy |
| Reusability | Low | High |
| Coupling | Tight | Loose |
| Maintainability | Poor | Excellent |

---

## 🎓 RBAC Integration

### Granular Permission Checks

```python
# dependencies.py additions

from app.rbac.services import PermissionResolver

async def require_permission(permission: str):
    """Dependency factory for permission-based access control."""
    async def permission_checker(
        user: User = Depends(get_current_user),
        session: AsyncSession = Depends(get_session),
    ) -> User:
        has_permission = await PermissionResolver.user_has_permission(
            session, user, permission
        )
        
        if not has_permission:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Permission required: {permission}",
            )
        
        return user
    
    return permission_checker


# Usage in routes:
@router.delete(
    "/products/{id}",
    dependencies=[Depends(require_permission("PRODUCT_DELETE"))]
)
async def delete_product(id: int):
    # User has PRODUCT_DELETE permission
    ...
```

---

## 🔐 Multi-Tenant Context

### Vendor-Scoped Operations

```python
# dependencies.py

async def get_vendor_context(
    user: User = Depends(require_vendor_context),
) -> int:
    """
    Extract vendor_id from authenticated user.
    Ensures vendor isolation for multi-tenant operations.
    
    Returns:
        vendor_id for query filtering
    """
    return user.vendor_id


# Usage in routes:
@router.get("/products")
async def list_my_products(
    vendor_id: int = Depends(get_vendor_context),
    session: AsyncSession = Depends(get_session),
):
    """List products for authenticated vendor only."""
    service = ProductService(session)
    return await service.get_products_by_vendor(vendor_id)  # ✅ Tenant-isolated
```

---

## 🧪 Testing Clean Architecture

### Unit Test (Service Layer)

```python
# tests/unit/test_auth_service.py

import pytest
from unittest.mock import AsyncMock
from app.auth.services import AuthService
from app.auth.schemas import UserCreate

@pytest.mark.asyncio
async def test_register_customer_success():
    """Test customer registration business logic."""
    # Arrange
    mock_session = AsyncMock()
    service = AuthService(mock_session)
    user_data = UserCreate(
        email="test@example.com",
        password="Test1234!",
        full_name="Test User",
    )
    
    # Act
    user = await service.register_customer(user_data)
    
    # Assert
    assert user.email == "test@example.com"
    assert user.user_type == UserType.NORMAL_USER
    mock_session.commit.assert_called_once()
```

### Integration Test (Route Layer)

```python
# tests/integration/test_auth_routes.py

import pytest
from httpx import AsyncClient

@pytest.mark.asyncio
async def test_register_endpoint(async_client: AsyncClient):
    """Test registration endpoint end-to-end."""
    # Act
    response = await async_client.post(
        "/api/v1/auth/register",
        json={
            "email": "test@example.com",
            "password": "Test1234!",
            "full_name": "Test User",
        }
    )
    
    # Assert
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "test@example.com"
    assert "password" not in data  # Ensure password not leaked
```

---

## 📋 Clean Architecture Checklist

Use this to audit other modules:

### Routes (API Controllers)
- [ ] No database queries in route functions
- [ ] No business logic (validation, calculations)
- [ ] Uses dependency injection (Depends)
- [ ] Returns Pydantic models
- [ ] Thin (< 20 lines per endpoint)
- [ ] Clear docstrings

### Services (Business Logic)
- [ ] Receives session via constructor
- [ ] Contains all business rules
- [ ] Performs database operations
- [ ] Orchestrates multiple operations
- [ ] Raises domain exceptions
- [ ] Testable without FastAPI

### Schemas (Validation)
- [ ] Pydantic models only
- [ ] Clear validation rules
- [ ] Helpful examples
- [ ] No business logic
- [ ] Reusable across routes

### Dependencies (Guards)
- [ ] Composable with Depends()
- [ ] Single responsibility
- [ ] Async when needed
- [ ] Proper error handling
- [ ] Documented clearly

---

## 🎯 Migration Path for Other Modules

### Step 1: Extract Service Layer

```python
# OLD: Fat controller
@router.post("/vendors")
async def create_vendor(data: dict, db = Depends(get_session)):
    # 80 lines of business logic
    ...

# NEW: Thin controller
@router.post("/vendors")
async def create_vendor(
    data: VendorCreate,
    session: AsyncSession = Depends(get_session),
):
    service = VendorService(session)
    return await service.create_vendor(data)
```

### Step 2: Create Dependencies

```python
# Extract auth checks
async def require_vendor_admin(user: User = Depends(get_current_user)):
    if user.user_type != UserType.VENDOR_ADMIN:
        raise HTTPException(403, "Vendor admin required")
    return user

# Use in routes
@router.post(
    "/products",
    dependencies=[Depends(require_vendor_admin)]
)
async def create_product(...):
    ...
```

### Step 3: Separate JWT Operations

```python
# OLD: import from security.py
from app.core.security import create_access_token

# NEW: use JWT handler
from app.auth.jwt_handler import JWTHandler

token = JWTHandler.create_access_token(...)
```

---

## 🎉 Summary

**Auth Module Structure:** ✅ **EXCELLENT**

Current implementation already follows clean architecture:
- ✅ Thin routes
- ✅ Service layer separation
- ✅ Proper dependencies
- ✅ Clear schemas

**Enhancement Applied:**
- 🆕 JWT handler separated for even cleaner code
- 🆕 Documented patterns for other modules

**Recommendation:** Use auth module as template for other modules

**Next Steps:**
1. Apply same pattern to products module
2. Apply same pattern to orders module
3. Create developer guidelines based on auth module

---

## 🔗 Files Reference

- ✅ `app/auth/routes.py` - Already clean
- ✅ `app/auth/services.py` - Already clean
- ✅ `app/auth/schemas.py` - Already clean
- ✅ `app/auth/dependencies.py` - Already clean
- 🆕 `app/auth/jwt_handler.py` - New extraction
- ✅ `app/auth/models.py` - Standard SQLAlchemy

**Status:** Auth module is best-in-class example ✅
