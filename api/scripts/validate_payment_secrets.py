"""
Razorpay Configuration Validator

A utility to verify that the system is ready for live payments.
Checks environment variables and gateway connectivity.
"""

import asyncio
from app.core.config import settings
from app.orders.payment_service import payment_gateway_service


async def validate():
    print("--- BigWish Payment Security Check ---")

    # 1. Check Keys
    if not settings.RAZORPAY_KEY_ID:
        print("❌ RAZORPAY_KEY_ID is missing!")
    else:
        print(f"✅ RAZORPAY_KEY_ID is set: {settings.RAZORPAY_KEY_ID[:8]}...")

    if not settings.RAZORPAY_KEY_SECRET:
        print("❌ RAZORPAY_KEY_SECRET is missing!")
    else:
        print("✅ RAZORPAY_KEY_SECRET is set.")

    if not settings.RAZORPAY_WEBHOOK_SECRET:
        print("⚠️  RAZORPAY_WEBHOOK_SECRET is missing! Webhooks will NOT be processed.")
    else:
        print("✅ RAZORPAY_WEBHOOK_SECRET is set.")

    # 2. Test Connectivity
    if settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET:
        try:
            # Try to fetch a non-existent order to test keys
            print("Testing Gateway Connectivity...")
            # We don't await because it's a sync call inside the service (for now)
            # Actually our service methods are async.
            await payment_gateway_service.get_order_status("order_dummy_123")
        except Exception as e:
            if "BAD_REQUEST_ERROR" in str(e):
                print("✅ Gateway reachable (Auth successful).")
            else:
                print(f"❌ Gateway Auth Failed: {str(e)}")

    print("--- Check Complete ---")


if __name__ == "__main__":
    asyncio.run(validate())
