import asyncio
import sys
import os
from sqlalchemy import text
from sqlalchemy.ext.asyncio import create_async_engine

# Setup path
sys.path.append(os.getcwd())
from app.core.config import settings


async def main():
    print("🐞 Debugging Raw INSERT into 'orders'...")
    engine = create_async_engine(settings.DATABASE_URL)

    async with engine.begin() as conn:
        try:
            # Simple insert with razorpay_order_id
            await conn.execute(
                text(
                    """
                INSERT INTO orders (
                    order_number, user_id, status, payment_method, payment_status, 
                    razorpay_order_id, razorpay_payment_id,
                    subtotal_amount, tax_amount, shipping_amount, discount_amount, total_amount,
                    has_customization, created_at, updated_at,
                    shipping_address_line1, shipping_city, shipping_state, shipping_pincode, shipping_country, shipping_phone
                ) VALUES (
                    'DEBUG-002', 1, 'DRAFT', 'RAZORPAY', 'PENDING',
                    'rzp_order_debug_2', 'rzp_pay_debug_2',
                    100, 0, 0, 0, 100, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP,
                    '123 Test St', 'Test City', 'Test State', '123456', 'India', '9999999999'
                )
            """
                )
            )
            print("✅ Raw INSERT Successful.")
        except Exception as e:
            print(f"❌ Raw INSERT Failed: {e}")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
