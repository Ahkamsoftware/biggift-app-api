"""Public Instagram posts for the home page."""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.instagram.schemas import InstagramFeedResponse
from app.instagram.service import InstagramService

router = APIRouter(prefix="/instagram", tags=["PUBLIC - CONTENT"])


@router.get("", response_model=InstagramFeedResponse)
async def get_instagram_feed(db: AsyncSession = Depends(get_session)):
    """Latest posts from the brand's Instagram account (cached server-side)."""
    return await InstagramService.feed(db)
