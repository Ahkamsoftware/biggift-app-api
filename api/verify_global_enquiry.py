import asyncio
import sys
import os
from sqlalchemy import select, func

# Setup path to import app
sys.path.append(os.getcwd())

from app.core.db import AsyncSessionLocal
from app.enquiries.models import Enquiry
from app.enquiries.services import get_enquiry_service
from app.enquiries.schemas import EnquiryCreate


async def verify():
    from app.enquiries.services import get_enquiry_service

    service = await get_enquiry_service()

    async with AsyncSessionLocal() as db:
        print("--- Verifying Global Enquiry Submission ---")

        # 1. Prepare dummy data
        schema = EnquiryCreate(
            full_name="Verification User",
            email="verify@test.com",
            phone_number="1234567890",
            company_name="Test Company",
            subject="Global Test",
            message="This is a test of the global platform enquiry system.",
        )

        # 2. Call service with vendor_id = None
        print("Submitting global enquiry (vendor_id=None)...")
        enquiry = await service.create_enquiry(db, None, schema)
        await db.commit()

        print(f"Created Enquiry ID: {enquiry.id}")
        print(f"Enquiry Vendor ID: {enquiry.vendor_id} (Expected: None)")

        # 3. Check DB
        res = await db.execute(select(Enquiry).where(Enquiry.id == enquiry.id))
        saved = res.scalar_one()
        assert saved.vendor_id is None
        print("Verification Successful: Enquiry saved with NULL vendor_id.")


if __name__ == "__main__":
    asyncio.run(verify())
