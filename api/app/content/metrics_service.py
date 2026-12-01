from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Any, Dict
from fastapi import HTTPException, status
from app.blogs.models import Blog
from app.casestudies.models import CaseStudy
from app.catalogue.models import Catalogue
from app.blogs.enums import BlogStatus
from app.casestudies.enums import CaseStudyStatus
from app.catalogue.enums import CatalogueStatus
from app.core.cache import cache_service
import logging

logger = logging.getLogger(__name__)

class ContentMetricsService:
    """Service to handle aggregated content metrics with Redis caching."""

    @staticmethod
    async def get_metrics(db: AsyncSession, tab: str) -> Dict[str, Any]:
        """
        Main entry point for aggregated metrics.
        Checks Redis cache first, then executes DB aggregation.
        """
        # 1. Validate Tab
        valid_tabs = ["blogs", "case_studies", "catalogue"]
        if tab not in valid_tabs:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid tab: {tab}. Valid options: {', '.join(valid_tabs)}"
            )

        # 2. Redis Cache Lookup (TTL 120s as requested)
        cache_key = f"metrics:{tab}"
        cached_data = await cache_service.get(cache_key)
        if cached_data:
            logger.info(f"Cache HIT for {cache_key}")
            return cached_data

        # 3. DB Aggregation
        logger.info(f"Cache MISS for {cache_key} - Fetching from DB")
        if tab == "blogs":
            metrics = await ContentMetricsService._get_blog_metrics(db)
        elif tab == "case_studies":
            metrics = await ContentMetricsService._get_case_study_metrics(db)
        else:  # catalogue
            metrics = await ContentMetricsService._get_catalogue_metrics(db)

        # 4. Standard Response Construction
        response_data = {
            "tab": tab,
            "metrics": metrics
        }

        # 5. Store in Redis (120s TTL)
        await cache_service.set(cache_key, response_data, ttl=120)

        return response_data

    @staticmethod
    async def _get_blog_metrics(db: AsyncSession) -> Dict[str, Any]:
        """SQLAlchemy aggregation for Blogs."""
        stmt = select(
            func.count().label("total_posts"),
            func.count().filter(Blog.status == BlogStatus.PUBLISHED).label("published"),
            func.count().filter(Blog.status == BlogStatus.DRAFT).label("drafts"),
            func.coalesce(func.sum(Blog.views), 0).label("total_views")
        ).where(Blog.is_deleted == False)

        result = await db.execute(stmt)
        row = result.one()
        return {
            "total_posts": row.total_posts,
            "published": row.published,
            "drafts": row.drafts,
            "total_views": int(row.total_views),
            "total_downloads": None
        }

    @staticmethod
    async def _get_case_study_metrics(db: AsyncSession) -> Dict[str, Any]:
        """SQLAlchemy aggregation for Case Studies."""
        stmt = select(
            func.count().label("total_posts"),
            func.count().filter(CaseStudy.status == CaseStudyStatus.PUBLISHED).label("published"),
            func.count().filter(CaseStudy.status == CaseStudyStatus.DRAFT).label("drafts"),
            func.coalesce(func.sum(CaseStudy.views), 0).label("total_views")
        ).where(CaseStudy.is_deleted == False)

        result = await db.execute(stmt)
        row = result.one()
        return {
            "total_posts": row.total_posts,
            "published": row.published,
            "drafts": row.drafts,
            "total_views": int(row.total_views),
            "total_downloads": None
        }

    @staticmethod
    async def _get_catalogue_metrics(db: AsyncSession) -> Dict[str, Any]:
        """SQLAlchemy aggregation for Catalogues (soft delete supported)."""
        stmt = select(
            func.count().label("total_posts"),
            func.count().filter(Catalogue.status == CatalogueStatus.PUBLISHED).label("published"),
            func.count().filter(Catalogue.status == CatalogueStatus.DRAFT).label("drafts"),
            func.coalesce(func.sum(Catalogue.downloads), 0).label("total_downloads")
        ).where(Catalogue.is_deleted == False)

        result = await db.execute(stmt)
        row = result.one()
        return {
            "total_posts": row.total_posts,
            "published": row.published,
            "drafts": row.drafts,
            "total_views": None,
            "total_downloads": int(row.total_downloads)
        }
