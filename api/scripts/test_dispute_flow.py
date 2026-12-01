"""
Test Dispute Workflow

Script to verify the end-to-end flow of raising and resolving a dispute.
"""

import asyncio
import sys
import os
from datetime import datetime

# Setup path
sys.path.append(os.getcwd())

from sqlalchemy import select
from app.core.db import AsyncSessionLocal
from app.orders.models import Order
from app.orders.enums import OrderStatus, DeliveryStatus, PaymentMethod, PaymentStatus
from app.users.models import User
from app.vendors.models import Vendor
from app.products.models import Product, ProductVariant
from app.customizations.models import Customization
from app.disputes.service import DisputeService
from app.disputes.models import OrderDispute
from app.disputes.schemas import (
    DisputeCreate,
    DisputeCategory,
    DisputeResolution,
    DisputeResolutionCreate,
    DisputeEvidenceCreate,
)


async def main():
    print("🧪 Starting Dispute Workflow Verification...")

    async with AsyncSessionLocal() as db:
        service = DisputeService(db)

        # 1. Setup Data: Find a User and an Order
        # We need an order that we can mess with.
        # Find the first user
        result = await db.execute(select(User).limit(1))
        user = result.scalar_one_or_none()
        if not user:
            print("❌ No users found. Please seed users first.")
            return
        print(f"👤 Found User: {user.email} (ID: {user.id})")

        # Find or Create Order
        # Let's find an order for this user
        result = await db.execute(
            select(Order).where(Order.user_id == user.id).limit(1)
        )
        order = result.scalar_one_or_none()

        if not order:
            print("⚠️ No order found for user. Creating a dummy order...")
            order = Order(
                order_number=f"TEST-{datetime.now().timestamp()}",
                user_id=user.id,
                status=OrderStatus.DELIVERED,
                payment_method=PaymentMethod.RAZORPAY,
                payment_status=PaymentStatus.CAPTURED,
                delivery_status=DeliveryStatus.DELIVERED,
                actual_delivery_date=datetime.now(),  # Delivered just now
                subtotal_amount=1000,
                total_amount=1000,
                shipping_address_line1="Test St",
                shipping_city="Test City",
                shipping_state="Test State",
                shipping_pincode="123456",
                shipping_phone="1234567890",
            )
            db.add(order)
            await db.commit()
            await db.refresh(order)
            print(f"✅ Created Test Order: {order.order_number} (ID: {order.id})")
        else:
            print(f"📦 Found Existing Order: {order.order_number} (ID: {order.id})")
            # Force status to DELIVERED for test
            order.status = OrderStatus.DELIVERED
            order.delivery_status = DeliveryStatus.DELIVERED
            order.actual_delivery_date = (
                datetime.now()
            )  # Reset delivery date to be eligible
            # Clean up old disputes for this order?
            # Or just fail if exists?
            # Let's clean up for repeatable test
            # await db.execute(text(f"DELETE FROM order_disputes WHERE order_id = {order.id}")) # Dangerous
            # Better: ignore if fails.
            await db.commit()
            print("🔄 Updated Order status to DELIVERED and Eligible.")

        # 2. Raise Dispute
        print("\n🚀 Raising Dispute...")
        dispute_in = DisputeCreate(
            order_id=order.id,
            category=DisputeCategory.PRODUCT_DAMAGE,
            description="The product arrived completely crushed. See photos.",
            evidence=[
                DisputeEvidenceCreate(
                    file_url="http://s3/damaged.jpg", description="Box crushed"
                ),
                DisputeEvidenceCreate(
                    file_url="http://s3/item.jpg",
                    file_type="image/jpeg",
                    description="Item broken",
                ),
            ],
        )

        try:
            dispute = await service.create_dispute(user.id, dispute_in)
            print(f"✅ Dispute Raised! Case ID: {dispute.case_id} (ID: {dispute.id})")
            print(f"   Status: {dispute.status}")
            print(
                f"   Evidence Count: {len(dispute.evidence) if dispute.evidence else 'Uploaded (Lazy Loaded)'}"
            )
        except Exception as e:
            print(f"❌ Failed to raise dispute: {e}")
            # Try to fetch existing?
            return

        # 3. Add More Evidence
        print("\n📸 Adding Additional Evidence...")
        ev_in = DisputeEvidenceCreate(
            file_url="http://s3/video.mp4",
            description="Unboxing Video",
            file_type="video/mp4",
        )
        await service.add_evidence(dispute.id, user.id, ev_in)
        print("✅ Evidence Added.")

        # 4. Resolve Dispute
        print("\n⚖️ Resolving Dispute (Admin Action)...")
        res_in = DisputeResolutionCreate(
            resolution=DisputeResolution.REPLACEMENT,
            resolution_notes="Approved based on video evidence. Replacement #REP-123 initiated.",
            refund_amount=None,
        )

        try:
            resolved_dispute = await service.resolve_dispute(
                dispute.id, user.id, res_in
            )  # Admin = User for test
            print(f"✅ Dispute Resolved! Status: {resolved_dispute.status}")
            print(f"   Resolution: {resolved_dispute.resolution}")
        except Exception as e:
            print(f"❌ Failed to resolve: {e}")

    print("\n✨ Verification Complete.")


if __name__ == "__main__":
    asyncio.run(main())
