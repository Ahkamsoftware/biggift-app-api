"""
Shared pytest fixtures.

Database tests run against the configured Postgres (DB_DATABASE_URL) inside one
outer transaction per test that is always rolled back, so nothing a test
writes is kept. Commits made by application code become SAVEPOINT releases
(join_transaction_mode="create_savepoint").
"""

import uuid
from datetime import datetime, timedelta
from decimal import Decimal

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.pool import NullPool

import app.main  # noqa: F401  (registers every model so mappers resolve)


def _unique(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:10]}"


@pytest.fixture
async def db_connection():
    from app.core.db import database_url
    from app.core.utc import install_utc_timestamp_codec

    engine = create_async_engine(database_url, poolclass=NullPool)
    install_utc_timestamp_codec(engine)
    async with engine.connect() as conn:
        outer = await conn.begin()
        try:
            yield conn
        finally:
            if outer.is_active:
                await outer.rollback()
    await engine.dispose()


def _session_on(conn) -> AsyncSession:
    return AsyncSession(
        bind=conn,
        join_transaction_mode="create_savepoint",
        expire_on_commit=False,
        autoflush=False,
    )


@pytest.fixture
async def db_session(db_connection):
    session = _session_on(db_connection)
    try:
        yield session
    finally:
        await session.close()


@pytest.fixture
async def client(db_connection, db_session, monkeypatch):
    """HTTP client for the real app; every request uses the test transaction."""
    from app.core import middleware
    from app.core.db import get_session
    from app.main import app

    async def _override_get_session():
        yield db_session

    # Audit middleware opens its own session; keep it inside the test transaction too.
    monkeypatch.setattr(middleware, "AsyncSessionLocal", lambda: _session_on(db_connection))
    app.dependency_overrides[get_session] = _override_get_session
    try:
        async with AsyncClient(
            transport=ASGITransport(app=app), base_url="http://testserver"
        ) as ac:
            yield ac
    finally:
        app.dependency_overrides.pop(get_session, None)


async def _make_user(db_session, user_type, **extra):
    from app.users.enums import UserStatus
    from app.users.models import User

    user = User(
        email=f"{_unique('pytest')}@example.test",
        user_type=user_type,
        status=UserStatus.ACTIVE,
        permissions_version=1,
        **extra,
    )
    db_session.add(user)
    await db_session.flush()
    return user


def _headers_for(user) -> dict:
    from app.core.security import create_access_token

    token = create_access_token(
        user.id, user.email, user.user_type.value, user.permissions_version or 1
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
async def test_user(db_session):
    from app.users.enums import UserType

    return await _make_user(db_session, UserType.NORMAL_USER)


@pytest.fixture
def normal_user_token_headers(test_user):
    return _headers_for(test_user)


@pytest.fixture
async def admin_user(db_session):
    from app.users.enums import UserType

    return await _make_user(db_session, UserType.SUPER_ADMIN, is_superuser=True)


@pytest.fixture
def admin_token_headers(admin_user):
    return _headers_for(admin_user)


@pytest.fixture
async def test_vendor(db_session):
    from app.vendors.models import Vendor

    slug = _unique("pytest-vendor")
    vendor = Vendor(company_name=slug, slug=slug)
    db_session.add(vendor)
    await db_session.flush()
    return vendor


@pytest.fixture
async def test_product(db_session):
    """A PUBLISHED product priced 100.00 + 18% tax."""
    from app.products.enums import ProductStatus
    from app.products.models import Product, Subcategory

    sub_id = (await db_session.execute(select(Subcategory.id).limit(1))).scalar_one_or_none()
    if sub_id is None:
        pytest.skip("Database has no subcategories to attach a test product to")
    sku = _unique("PYTEST")
    product = Product(
        subcategory_id=sub_id,
        name="Pytest Gift Box",
        sku=sku,
        slug=sku.lower(),
        base_price=Decimal("100.00"),
        tax_rate=Decimal("18.00"),
        status=ProductStatus.PUBLISHED,
    )
    db_session.add(product)
    await db_session.flush()
    return product


SHIPPING = {
    "line1": "1 Test Street",
    "city": "Chennai",
    "state": "Tamil Nadu",
    "pincode": "600001",
    "phone": "9000000000",
}


@pytest.fixture
async def test_order(db_session, test_user):
    """A DELIVERED order (delivered yesterday) owned by test_user."""
    from app.orders.enums import DeliveryStatus, OrderStatus, PaymentMethod
    from app.orders.models import Order

    order = Order(
        order_number=_unique("PYTEST-ORD"),
        user_id=test_user.id,
        status=OrderStatus.DELIVERED,
        delivery_status=DeliveryStatus.DELIVERED,
        actual_delivery_date=datetime.utcnow() - timedelta(days=1),
        payment_method=PaymentMethod.RAZORPAY,
        shipping_address_line1=SHIPPING["line1"],
        shipping_city=SHIPPING["city"],
        shipping_state=SHIPPING["state"],
        shipping_pincode=SHIPPING["pincode"],
        shipping_phone=SHIPPING["phone"],
        subtotal_amount=Decimal("100.00"),
        tax_amount=Decimal("18.00"),
        shipping_amount=Decimal("0.00"),
        total_amount=Decimal("118.00"),
    )
    db_session.add(order)
    await db_session.flush()
    return order
