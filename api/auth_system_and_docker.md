# Production-Ready FastAPI Authentication System

This document provides a complete, production-ready implementation of a FastAPI authentication system meeting all your specified requirements.

## Directory Structure
```text
app/
├── auth/
│   ├── routes.py
│   ├── services.py
│   ├── models.py
│   ├── schemas.py
│   └── dependencies.py
├── core/
│   ├── config.py
│   └── security.py
├── db/
│   ├── session.py
│   └── redis.py
└── services/
    └── email.py
main.py
create_super_admin.py
requirements.txt
Dockerfile
docker-compose.yml
.env
```

---

## 1. Setup & Configuration

### `requirements.txt`
```text
fastapi>=0.109.0
uvicorn>=0.27.0
sqlalchemy>=2.0.0
asyncpg>=0.29.0
pydantic[email]>=2.5.0
pydantic-settings>=2.1.0
python-jose[cryptography]>=3.3.0
passlib[bcrypt]>=1.7.4
python-multipart>=0.0.6
redis>=5.0.0
aiosmtplib>=3.0.1
```

### `app/core/config.py`
```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "FastAPI Auth System"
    SECRET_KEY: str = "YOUR_SUPER_SECRET_KEY"  # Change in production
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "postgres"
    POSTGRES_SERVER: str = "db"
    POSTGRES_PORT: str = "5432"
    POSTGRES_DB: str = "auth_db"
    
    REDIS_URL: str = "redis://redis:6379/0"
    
    SMTP_HOST: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = "your_email@gmail.com"
    SMTP_PASSWORD: str = "your_app_password"
    
    @property
    def async_database_url(self) -> str:
        return f"postgresql+asyncpg://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@{self.POSTGRES_SERVER}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        
    class Config:
        env_file = ".env"

settings = Settings()
```

## 2. Security & Utilities

### `app/core/security.py`
```python
from passlib.context import CryptContext
from datetime import datetime, timedelta
from typing import Any, Union
from jose import jwt
from app.core.config import settings
import uuid

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(subject: Union[str, Any], expires_delta: timedelta = None) -> str:
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode = {
        "exp": expire, 
        "sub": str(subject), 
        "type": "access",
        "jti": str(uuid.uuid4()) # Unique token ID for blacklist
    }
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

def create_refresh_token(subject: Union[str, Any]) -> str:
    expire = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode = {
        "exp": expire, 
        "sub": str(subject), 
        "type": "refresh",
        "jti": str(uuid.uuid4())
    }
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
```

## 3. Database & Redis Initialization

### `app/db/redis.py`
```python
import redis.asyncio as aioredis
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)

class RedisClient:
    def __init__(self):
        self.redis = None

    async def connect(self):
        self.redis = await aioredis.from_url(settings.REDIS_URL, decode_responses=True)
        try:
            await self.redis.ping()
            logger.info("Connected to Redis")
        except Exception as e:
            logger.error(f"Redis connection failed: {e}")

    async def close(self):
        if self.redis:
            await self.redis.close()
            
    async def add_jti_to_blacklist(self, jti: str, expire_seconds: int):
        """Add JWT ID to blacklist with exact token expiration TTL"""
        if self.redis and expire_seconds > 0:
            await self.redis.set(f"bl:{jti}", "true", ex=expire_seconds)
            
    async def is_jti_blacklisted(self, jti: str) -> bool:
        if self.redis:
            return await self.redis.get(f"bl:{jti}") is not None
        return False
        
    async def store_otp(self, email: str, otp: str):
        if self.redis:
            await self.redis.set(f"otp:{email}", otp, ex=600)  # 10 mins
            
    async def verify_otp(self, email: str, otp: str) -> bool:
        if self.redis:
            stored_otp = await self.redis.get(f"otp:{email}")
            if stored_otp and stored_otp == otp:
                await self.redis.delete(f"otp:{email}")
                return True
        return False

redis_client = RedisClient()
```

### `app/db/session.py`
```python
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from app.core.config import settings

engine = create_async_engine(settings.async_database_url, echo=False)
AsyncSessionLocal = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)
Base = declarative_base()

async def get_db():
    async with AsyncSessionLocal() as session:
        yield session
```

## 4. Models & Schemas

### `app/auth/models.py`
```python
from sqlalchemy import Column, Integer, String, Boolean, Enum as SQLEnum
import enum
from app.db.session import Base

class RoleEnum(str, enum.Enum):
    CUSTOMER = "CUSTOMER"
    SUPER_ADMIN = "SUPER_ADMIN"
    VENDOR_ADMIN = "VENDOR_ADMIN"
    VENDOR_EMPLOYEE = "VENDOR_EMPLOYEE"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(SQLEnum(RoleEnum), default=RoleEnum.CUSTOMER, nullable=False)
    is_active = Column(Boolean, default=True)
```

### `app/auth/schemas.py`
```python
from pydantic import BaseModel, EmailStr
from app.auth.models import RoleEnum
from typing import Optional

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    
class UserLogin(BaseModel):
    email: EmailStr
    password: str
    
class TokenData(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"

class RefreshTokenRequest(BaseModel):
    refresh_token: str
    
class ResetPasswordRequest(BaseModel):
    email: EmailStr
    
class ResetPasswordConfirm(BaseModel):
    email: EmailStr
    otp: str
    new_password: str

class UserResponse(BaseModel):
    id: int
    email: EmailStr
    role: RoleEnum
    is_active: bool
    
    class Config:
        from_attributes = True
```

## 5. Dependencies and Middlewares

### `app/auth/dependencies.py`
```python
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.db.session import get_db
from app.db.redis import redis_client
from app.core.config import settings
from app.auth.models import User, RoleEnum
from typing import List

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")

async def get_current_user(token: str = Depends(oauth2_scheme), db: AsyncSession = Depends(get_db)) -> User:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id: str = payload.get("sub")
        jti: str = payload.get("jti")
        token_type: str = payload.get("type")
        
        if user_id is None or token_type != "access":
            raise credentials_exception
            
        # Check against blacklist (Redis)
        if await redis_client.is_jti_blacklisted(jti):
            raise credentials_exception
            
    except JWTError:
        raise credentials_exception
        
    stmt = select(User).where(User.id == int(user_id))
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    
    if user is None or not user.is_active:
        raise credentials_exception
    return user

def require_roles(allowed_roles: List[RoleEnum]):
    """RBAC Dependency: Check if current user has the appropriate role."""
    def role_dependency(current_user: User = Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action"
            )
        return current_user
    return role_dependency
```

## 6. Email Service
### `app/services/email.py`
```python
import aiosmtplib
from email.message import EmailMessage
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)

async def send_otp_email(to_email: str, otp: str):
    message = EmailMessage()
    message["From"] = settings.SMTP_USER
    message["To"] = to_email
    message["Subject"] = "Password Reset OTP"
    message.set_content(f"Your password reset OTP is: {otp}\n\nIt is valid for 10 minutes.")

    try:
        await aiosmtplib.send(
            message,
            hostname=settings.SMTP_HOST,
            port=settings.SMTP_PORT,
            username=settings.SMTP_USER,
            password=settings.SMTP_PASSWORD,
            use_tls=True
        )
        logger.info(f"OTP email sent to {to_email}")
    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {e}")
```

## 7. Routes / Endpoints

### `app/auth/routes.py`
```python
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.db.session import get_db
from app.auth.schemas import (UserCreate, UserLogin, TokenData, RefreshTokenRequest,
                              UserResponse, ResetPasswordRequest, ResetPasswordConfirm)
from app.auth.models import User, RoleEnum
from app.core.security import (verify_password, get_password_hash, 
                               create_access_token, create_refresh_token)
from app.auth.dependencies import get_current_user, require_roles, oauth2_scheme
from app.db.redis import redis_client
from app.services.email import send_otp_email
from jose import jwt, JWTError
from app.core.config import settings
import random
import string
import time

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=UserResponse)
async def register(user_in: UserCreate, db: AsyncSession = Depends(get_db)):
    """Public customer registration."""
    stmt = select(User).where(User.email == user_in.email)
    result = await db.execute(stmt)
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")
        
    new_user = User(
        email=user_in.email,
        hashed_password=get_password_hash(user_in.password),
        role=RoleEnum.CUSTOMER
    )
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)
    return new_user

async def authenticate_user(login_data: UserLogin, expected_roles: list[RoleEnum], db: AsyncSession):
    """Shared login logic"""
    stmt = select(User).where(User.email == login_data.email)
    result = await db.execute(stmt)
    user = result.scalar_one_or_none()
    
    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
        
    if user.role not in expected_roles:
        raise HTTPException(status_code=403, detail="Access forbidden for your role")
        
    return TokenData(
        access_token=create_access_token(subject=user.id),
        refresh_token=create_refresh_token(subject=user.id)
    )

@router.post("/login", response_model=TokenData)
async def login_customer(login_data: UserLogin, db: AsyncSession = Depends(get_db)):
    return await authenticate_user(login_data, [RoleEnum.CUSTOMER], db)

@router.post("/admin/login", response_model=TokenData)
async def login_admin(login_data: UserLogin, db: AsyncSession = Depends(get_db)):
    return await authenticate_user(login_data, [RoleEnum.SUPER_ADMIN], db)

@router.post("/vendor/login", response_model=TokenData)
async def login_vendor(login_data: UserLogin, db: AsyncSession = Depends(get_db)):
    return await authenticate_user(login_data, [RoleEnum.VENDOR_ADMIN], db)

@router.post("/employee/login", response_model=TokenData)
async def login_employee(login_data: UserLogin, db: AsyncSession = Depends(get_db)):
    return await authenticate_user(login_data, [RoleEnum.VENDOR_EMPLOYEE], db)

@router.post("/refresh", response_model=TokenData)
async def refresh_token(req: RefreshTokenRequest, db: AsyncSession = Depends(get_db)):
    """Token Rotation: Generates new access+refresh tokens and blacklists the old refresh token."""
    try:
        payload = jwt.decode(req.refresh_token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
            
        jti = payload.get("jti")
        if await redis_client.is_jti_blacklisted(jti):
            raise HTTPException(status_code=401, detail="Token revoked (login required)")
             
        user_id = payload.get("sub")
        stmt = select(User).where(User.id == int(user_id))
        user = (await db.execute(stmt)).scalar_one_or_none()
        if not user: raise HTTPException(status_code=401, detail="User not found")
             
        # Blacklist old refresh token
        exp = payload.get("exp")
        ttl = max(0, exp - int(time.time()))
        await redis_client.add_jti_to_blacklist(jti, ttl)
            
        return TokenData(
            access_token=create_access_token(subject=user.id),
            refresh_token=create_refresh_token(subject=user.id)
        )
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

@router.post("/logout")
async def logout(token: str = Depends(oauth2_scheme)):
    """Blacklists the current access token."""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        jti = payload.get("jti")
        exp = payload.get("exp")
        ttl = max(0, exp - int(time.time()))
        await redis_client.add_jti_to_blacklist(jti, ttl)
        return {"msg": "Successfully logged out"}
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

@router.post("/forgot-password")
async def forgot_password(req: ResetPasswordRequest, db: AsyncSession = Depends(get_db)):
    stmt = select(User).where(User.email == req.email)
    user = (await db.execute(stmt)).scalar_one_or_none()
    
    if user:
        otp = ''.join(random.choices(string.digits, k=6))
        await redis_client.store_otp(user.email, otp)
        await send_otp_email(user.email, otp) # async call
        
    return {"msg": "If the email is registered, an OTP has been sent."}

@router.post("/reset-password")
async def reset_password(req: ResetPasswordConfirm, db: AsyncSession = Depends(get_db)):
    if not await redis_client.verify_otp(req.email, req.otp):
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")
        
    stmt = select(User).where(User.email == req.email)
    user = (await db.execute(stmt)).scalar_one_or_none()
    
    if user:
        user.hashed_password = get_password_hash(req.new_password)
        await db.commit()
    return {"msg": "Password updated successfully"}
```

## 8. Main App Setup

### `main.py`
```python
from fastapi import FastAPI
from contextlib import asynccontextmanager
from app.db.redis import redis_client
from app.db.session import Base, engine
from app.auth.routes import router as auth_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize DB schema (Use Alembic for production instead)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    # Connect Redis
    await redis_client.connect()
    
    yield
    
    # Cleanup
    await redis_client.close()
    await engine.dispose()

app = FastAPI(title="Production Auth API", lifespan=lifespan)

# Register routes
app.include_router(auth_router)

@app.get("/health")
def health_check():
    return {"status": "ok"}
```

## 9. Utility Scripts

### `create_super_admin.py`
```python
import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import AsyncSessionLocal
from app.auth.models import User, RoleEnum
from app.core.security import get_password_hash
from sqlalchemy.future import select

async def create_super_admin(email: str, password: str):
    async with AsyncSessionLocal() as session:
        stmt = select(User).where(User.email == email)
        if (await session.execute(stmt)).scalar_one_or_none():
            print("Super Admin already exists!")
            return
            
        admin = User(
            email=email,
            hashed_password=get_password_hash(password),
            role=RoleEnum.SUPER_ADMIN
        )
        session.add(admin)
        await session.commit()
        print(f"Super Admin {email} created successfully!")

if __name__ == "__main__":
    email = input("Enter Super Admin Email: ")
    password = input("Enter Super Admin Password: ")
    asyncio.run(create_super_admin(email, password))
```

## 10. DevOps & Docker

### `Dockerfile`
```dockerfile
FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

RUN apt-get update \
    && apt-get install -y gcc libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### `docker-compose.yml`
```yaml
version: '3.8'

services:
  api:
    build: .
    ports:
      - "8000:8000"
    env_file:
      - .env
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_started
    restart: always

  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-postgres}
      POSTGRES_DB: auth_db
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

## 11. Example Requests/Responses

### POST `/auth/register`
**Request:**
```json
{
  "email": "customer@example.com",
  "password": "securepassword123"
}
```
**Response (200 OK):**
```json
{
  "id": 1,
  "email": "customer@example.com",
  "role": "CUSTOMER",
  "is_active": true
}
```

### POST `/auth/login`
**Request:**
```json
{
  "email": "customer@example.com",
  "password": "securepassword123"
}
```
**Response (200 OK):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1..",
  "refresh_token": "eyJhbGciOiJIUzI1..",
  "token_type": "bearer"
}
```

### POST `/auth/refresh`
**Request:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1.."
}
```
**Response (200 OK):** *(Old refresh token gets blacklisted, you get a new pair)*
```json
{
  "access_token": "eyJhbG..new_access",
  "refresh_token": "eyJhbG..new_refresh",
  "token_type": "bearer"
}
```

### POST `/auth/forgot-password`
**Request:**
```json
{
  "email": "customer@example.com"
}
```
**Response (200 OK):**
```json
{
  "msg": "If the email is registered, an OTP has been sent."
}
```

### POST `/auth/reset-password`
**Request:**
```json
{
  "email": "customer@example.com",
  "otp": "654321",
  "new_password": "newSecurePassword!"
}
```
**Response (200 OK):**
```json
{
  "msg": "Password updated successfully"
}
```
