"""
Export API Endpoints

RESTful API for data exports across all domains.
"""

import logging
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.dependencies import get_current_user
from app.core.tenant_context import get_tenant_context, TenantContext
from app.users.models import User
from app.search.filter_schemas import FilterRequest
from app.search.models import SearchableEntity
from app.exports.export_service import ExportService

# Import models for mapping
from app.products.models import Product
from app.orders.models import Order
from app.themes.models import Theme
from app.cms.models import Content as CMSContent

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/exports", tags=["ADMIN - EXPORTS"])

# Map domain to model
DOMAIN_MODELS = {
    SearchableEntity.PRODUCTS: Product,
    SearchableEntity.ORDERS: Order,
    SearchableEntity.THEMES: Theme,
    SearchableEntity.CMS_CONTENT: CMSContent,
    SearchableEntity.USERS: User,
}


@router.post("/{domain}")
async def export_data(
    domain: SearchableEntity,
    filter_request: FilterRequest,
    format: str = Query(default="csv", pattern="^(csv|excel)$"),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
):
    """
    Export domain data to CSV or Excel.

    Small datasets (<10k rows) are returned immediately as a stream.
    Large datasets will require an async request (planned).
    """
    if domain not in DOMAIN_MODELS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Domain {domain} does not support exports.",
        )

    service = ExportService(
        db=db, user_id=current_user.id, tenant_context=tenant_context
    )

    try:
        stream, filename, mime_type = await service.export_to_stream(
            domain=domain,
            model=DOMAIN_MODELS[domain],
            filter_request=filter_request,
            format=format,
        )

        return StreamingResponse(
            stream,
            media_type=mime_type,
            headers={
                "Content-Disposition": f"attachment; filename={filename}",
                "X-Export-Freshness": "real-time",
            },
        )
    except Exception as e:
        logger.error(f"Export failed: {str(e)}", exc_info=True)
        if "Dataset too large" in str(e):
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail=str(e)
            )
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Export failed. Please try again later.",
        )


@router.get("/jobs")
async def list_export_jobs(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """List recent export jobs for the current user"""
    # This would query the ExportJob model
    return {"jobs": []}


@router.get("/jobs/{job_id}")
async def get_export_job_status(
    job_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Check status and get download link for an async export job"""
    return {"id": job_id, "status": "pending"}
