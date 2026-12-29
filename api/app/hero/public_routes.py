"""What the storefront shows in the home hero right now. No sign-in, no drafts."""

from fastapi import APIRouter, Depends, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.hero.service import HeroService, resolve, utcnow

router = APIRouter(prefix="/hero", tags=["Public Hero Section"])


@router.get("")
async def get_hero(response: Response, db: AsyncSession = Depends(get_session)):
    document, published_at = await HeroService.get_published(db)
    # timed rotation and season dates change without a publish
    response.headers["Cache-Control"] = "no-store"
    return resolve(document, published_at, utcnow())
