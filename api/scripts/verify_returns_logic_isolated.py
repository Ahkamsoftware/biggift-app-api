import asyncio
import sys
import os
from decimal import Decimal
from datetime import datetime

# Setup path
sys.path.append(os.getcwd())

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.core.db import Base
from app.orders.models import Order, OrderItem
from app.orders.enums import (
    OrderStatus,
    PaymentMethod,
    PaymentStatus,
    DeliveryStatus,
    RefundReason,
)
from app.users.models import User
from app.users.enums import UserType
from app.orders.order_service import OrderService

# Import all models for registry
import app.vendors.models
import app.products.models
import app.wallets.models
import app.users.models
import app.orders.models
import app.profiles.models
import app.customizations.models


async def main():
    print("🚀 Starting Refunds & Returns Verification (Isolated)...\n")

    # Setup In-Memory DB
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with engine.begin() as conn:
        try:
            await conn.run_sync(Base.metadata.create_all)
        except Exception as e:
            print(f"⚠️ Schema creation warning: {e}")

    async with async_session() as db:
        order_service = OrderService(db)

        # 1. Setup Test User
        print("\n[1] Setting up Test Data...")
        user = User(
            email="test@example.com",
            password_hash="secret",
            user_type=UserType.NORMAL_USER,
            # Defaults for others
        )
        db.add(user)
        await db.commit()
        await db.refresh(user)
        user_id = user.id
        print(f"✅ Created Test User: {user.email} (ID: {user.id})")

        # Create Delivered Order
        order = Order(
            order_number=f"TEST-RET-ISO",
            user_id=user_id,
            status=OrderStatus.DELIVERED,
            payment_method=PaymentMethod.RAZORPAY,
            payment_status=PaymentStatus.CAPTURED,
            delivery_status=DeliveryStatus.DELIVERED,
            subtotal_amount=Decimal("1000.00"),
            total_amount=Decimal("1000.00"),
            shipping_address_line1="Test St",
            shipping_city="Test City",
            shipping_state="Test State",
            shipping_pincode="123456",
            shipping_country="India",
            shipping_phone="1234567890",
        )
        db.add(order)
        await db.commit()
        await db.refresh(order)
        print(f"✅ Created Delivered Order: {order.order_number} (ID: {order.id})")

        # 2. Test Submit Return Request
        print("\n[2] Testing Submit Return Request (Success)...")
        try:
            req = await order_service.submit_return_request(
                order_id=order.id,
                user_id=user_id,
                reason=RefundReason.PRODUCT_DEFECTIVE,
                description="Item is broken",
                proof_media_urls=["http://example.com/broken.jpg"],
            )
            print(f"✅ Return Request Created: ID {req.id}, Status: {order.status}")
        except Exception as e:
            print(f"❌ Failed: {e}")
            raise e

        # 3. Test Admin Approval
        print("\n[3] Testing Admin Approval...")
        try:
            updated_order = await order_service.process_return_review(
                return_request_id=req.id,
                admin_user_id=user_id,
                approved=True,
                admin_notes="Approved via isolated script",
            )
            print(
                f"✅ Order Status: {updated_order.status} (Expected: RETURN_APPROVED)"
            )
        except Exception as e:
            print(f"❌ Failed: {e}")
            raise e

    await engine.dispose()
    print("\n✨ Isolated Verification Complete.")


if __name__ == "__main__":
    asyncio.run(main())
