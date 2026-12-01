"""
CMS API Routes
"""

from fastapi import APIRouter

from app.cms import content_routes, media_routes, lead_routes


router = APIRouter(prefix="/cms", tags=["CMS"])

# Include sub-routers
router.include_router(content_routes.router, prefix="/content", tags=["Content"])
router.include_router(media_routes.router, prefix="/media", tags=["Media"])
router.include_router(lead_routes.router, prefix="/leads", tags=["Leads & Enquiries"])
