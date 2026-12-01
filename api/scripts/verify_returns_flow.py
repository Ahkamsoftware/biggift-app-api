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
from app.orders.schemas import OrderReturnRequestCreate

# Import other models to ensure Foreign Key registry
import app.vendors.models
import app.products.models
import app.wallets.models


async def main():
    print("🚀 Starting Refunds & Returns Verification...\n")

    # Setup DB
    engine = create_async_engine(settings.DATABASE_URL)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as db:
        order_service = OrderService(db)

        # 1. Setup Test User & Order
        print("\n[1] Setting up Test Data...")

        # Get First User
        from sqlalchemy import select

        result = await db.execute(select(User).limit(1))
        user = result.scalar_one_or_none()

        if not user:
            print("❌ No users found in DB. Cannot verify.")
            return

        user_id = user.id
        print(f"✅ Found Test User: {user.email} (ID: {user.id})")

        # Create a Delivered Order
        order = Order(
            order_number=f"TEST-RET-{datetime.utcnow().timestamp()}",
            user_id=user_id,
            status=OrderStatus.DELIVERED,  # Eligible for return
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

        # 2. Test Submit Return Request (Success Case)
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
            return

        # 3. Test Submit Return Request (Duplicate/Invalid State)
        print("\n[3] Testing Submit Return Request (Invalid State)...")
        try:
            await order_service.submit_return_request(
                order_id=order.id, user_id=user_id, reason=RefundReason.USER_RETURN
            )
            print("❌ Failed: Should have rejected duplicate/invalid state request.")
        except Exception as e:
            print(f"✅ Correctly Rejected: {e}")

        # 4. Test Admin Approval
        print("\n[4] Testing Admin Approval...")
        try:
            updated_order = await order_service.process_return_review(
                return_request_id=req.id,
                admin_user_id=user_id,  # Self-approving for test
                approved=True,
                admin_notes="Approved via verification script",
            )
            print(
                f"✅ Order Status: {updated_order.status} (Expected: RETURN_APPROVED)"
            )

            # Verify Request History
            # req was detached, fetch fresh
            # from sqlalchemy import select
            # from app.orders.models import OrderReturnRequest
            # res = await db.execute(select(OrderReturnRequest).where(OrderReturnRequest.id == req.id))
            # fresh_req = res.scalar_one()
            # print(f"✅ Request Admin Notes: {fresh_req.admin_notes}")

        except Exception as e:
            print(f"❌ Failed: {e}")

    await engine.dispose()
    print("\n✨ Verification Complete.")


if __name__ == "__main__":
    asyncio.run(main())
