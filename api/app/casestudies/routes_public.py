from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.casestudies.service import CaseStudyService
from app.casestudies.schemas import CaseStudyResponse, CaseStudyStatus, CaseStudyPaginationResponse
from app.core.pagination import PaginatedParams

router = APIRouter(prefix="/case-studies", tags=["Public Case Studies"])


@router.get("/", response_model=CaseStudyPaginationResponse)
async def list_casestudies_public(
    params: PaginatedParams = Depends(),
    industry: Optional[str] = None,
    is_featured: Optional[bool] = None,
    db: AsyncSession = Depends(get_session)
):
    """
    List published Case Studies for public browsing.
    """
    return await CaseStudyService.get_case_studies(
        db, params, industry, is_featured, status_filter=CaseStudyStatus.PUBLISHED
    )


@router.get("/{slug}", response_model=CaseStudyResponse)
async def get_casestudy_detail_public(
    slug: str,
    db: AsyncSession = Depends(get_session)
):
    """
    Get detailed Case Study by slug. Only returns published content.
    """
    study = await CaseStudyService.get_case_study_by_slug(db, slug)
    if not study:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Case study not found.")
    return study
