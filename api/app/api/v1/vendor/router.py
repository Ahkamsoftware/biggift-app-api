from fastapi import APIRouter
from app.product_requests.vendor_routes import router as product_requests_router
from app.orders.routes_vendor import router as orders_router
from app.products.routes_vendor_catalog import router as catalog_router
from app.wallets.routes import router as wallet_router
from app.vendors.vendor_routes import router as self_service_router

router = APIRouter(prefix="/vendor")

router.include_router(self_service_router)
router.include_router(product_requests_router)
router.include_router(orders_router)
router.include_router(catalog_router)
router.include_router(wallet_router)

