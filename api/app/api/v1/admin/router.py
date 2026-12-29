from fastapi import APIRouter

from app.users.routes import router as users_router
from app.rbac.routes import router as rbac_router
from app.vendors.routes import router as vendors_router
from app.vendors.approval_routes import router as vendors_approval_router
from app.core.settings_routes import router as settings_router
from app.analytics.api import router as analytics_router
from app.exports.api import router as exports_router
from app.bulk_imports.api import router as bulk_imports_router
from app.api.v1.admin.profile_routes import router as profile_router
from app.cms.content_routes import router as content_router
from app.cms.media_routes import router as media_router
from app.cms.lead_routes import router as lead_router
from app.products.routes_admin import router as products_router
from app.products.admin_step_routes import router as product_steps_router
from app.products.options_routes import admin_router as product_options_router
from app.product_requests.admin_routes import router as product_requests_router
from app.products.routes_categories import router as categories_router
from app.orders.routes_admin import router as orders_router
from app.disputes.routes import router as disputes_router
from app.themes.routes_admin import router as themes_router
from app.themes.additional_routes import router as themes_mgmt_router
from app.catalogue.routes_admin import router as catalogue_router
from app.themes.admin_step_routes import router as themes_step_router
from app.enquiries.routes import admin_router as enquiries_admin_router
from app.casestudies.routes_admin import router as casestudies_admin_router
from app.banners.routes import router as banners_router
from app.blogs.routes import router as blogs_admin_router
from app.content.metrics_routes import router as content_metrics_router
from app.vendors.brandstore_routes import router as brandstore_router
from app.hero.routes import router as hero_router

router = APIRouter(prefix="/admin")

# Core Admin
router.include_router(users_router)
router.include_router(rbac_router)
router.include_router(vendors_router)
router.include_router(vendors_approval_router)
router.include_router(brandstore_router)  # NEW: Brand Store Management
router.include_router(settings_router)
router.include_router(analytics_router)
router.include_router(exports_router)
router.include_router(bulk_imports_router)
router.include_router(profile_router)

# CMS
router.include_router(content_router)
router.include_router(media_router)
router.include_router(lead_router)
router.include_router(casestudies_admin_router)
router.include_router(banners_router)
router.include_router(blogs_admin_router)
router.include_router(content_metrics_router)
router.include_router(hero_router)

# Commerce & Operations
router.include_router(products_router)
router.include_router(product_steps_router)
router.include_router(product_options_router)
router.include_router(product_requests_router)
router.include_router(categories_router)
router.include_router(orders_router)
router.include_router(disputes_router)
router.include_router(enquiries_admin_router)

# Themes
router.include_router(themes_router)
router.include_router(themes_mgmt_router)
router.include_router(catalogue_router)
router.include_router(themes_step_router)
