"""Public Google Maps reviews for the home page."""

from fastapi import APIRouter, HTTPException, status

from app.reviews.schemas import GoogleReviewsResponse
from app.reviews.service import (
    GoogleReviewsNotConfigured,
    GoogleReviewsService,
    GoogleReviewsUnavailable,
)

router = APIRouter(prefix="/google-reviews", tags=["PUBLIC - CONTENT"])


@router.get("", response_model=GoogleReviewsResponse)
async def get_google_reviews():
    """
    Live reviews from the BigGift Google Maps listing (cached server-side).
    Google returns at most 5 reviews plus the overall rating and total count.
    """
    try:
        return await GoogleReviewsService.get_reviews()
    except GoogleReviewsNotConfigured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google reviews are not configured (GOOGLE_PLACES_API_KEY / GOOGLE_PLACE_ID).",
        )
    except GoogleReviewsUnavailable:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Google reviews are temporarily unavailable.",
        )
