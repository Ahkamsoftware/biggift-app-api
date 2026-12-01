from fastapi import APIRouter
from app.auth.routes import (
    admin_router,
    vendor_router,
    employee_router,
    customer_router,
)

router = APIRouter(prefix="/auth")

# 1. Super Admin Auth
router.include_router(admin_router)

# 2. Vendor Admin Auth
router.include_router(vendor_router)

# 3. Vendor Employee Auth
router.include_router(employee_router)

# 4. Customer Auth
router.include_router(customer_router)
