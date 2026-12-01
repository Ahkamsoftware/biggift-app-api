from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional

from app.core.db import get_session
from app.auth.dependencies import get_optional_current_user
from app.users.models import User
from app.catalogue.schemas import CatalogueRead
from app.catalogue.service import CatalogueService
from app.catalogue.enums import CatalogueStatus
from app.core.pagination import PaginatedParams, PaginatedResponse


router = APIRouter(prefix="/catalogues", tags=["PUBLIC - CATALOGUES"])


@router.get(
    "/browse",
    response_model=PaginatedResponse[CatalogueRead],
    summary="Browse published digital catalogues",
)
async def browse_catalogues(
    category_id: Optional[int] = Query(None),
    is_featured: Optional[bool] = Query(None),
    params: PaginatedParams = Depends(),
    db: AsyncSession = Depends(get_session),
):
    """
    Public catalogue list with search and filtering.
    Only returns catalogues with PUBLISHED status.
    """
    return await CatalogueService.get_catalogues(
        db=db,
        params=params,
        category_id=category_id,
        is_featured=is_featured,
        status_filter=CatalogueStatus.PUBLISHED
    )


@router.get(
    "/{slug}",
    response_model=CatalogueRead,
    summary="Get catalogue details by slug",
)
async def get_catalogue_public(
    slug: str,
    db: AsyncSession = Depends(get_session),
):
    """
    Fetch a single published catalogue by its SEO-friendly slug.
    """
    catalogue = await CatalogueService.get_catalogue_by_slug(db, slug)
    if not catalogue or catalogue.status != CatalogueStatus.PUBLISHED:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Catalogue not found"
        )
    return catalogue
