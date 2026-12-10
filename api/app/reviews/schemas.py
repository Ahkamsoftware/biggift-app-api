"""Google Maps reviews — public response schemas."""

from typing import List, Optional

from pydantic import BaseModel, Field


class GoogleReviewAuthor(BaseModel):
    name: str
    photo_url: Optional[str] = None
    profile_url: Optional[str] = None  # Google requires linking the author's attribution


class GoogleReview(BaseModel):
    author: GoogleReviewAuthor
    rating: int = Field(ge=1, le=5)
    text: str = ""
    relative_time: Optional[str] = None  # e.g. "2 months ago", as Google formats it
    publish_time: Optional[str] = None  # ISO-8601
    review_url: Optional[str] = None  # link to the review on Google Maps


class GoogleReviewsResponse(BaseModel):
    place_name: Optional[str] = None
    rating: Optional[float] = None  # overall Google rating
    total_reviews: int = 0  # overall count on Google (not just the ones returned)
    maps_url: Optional[str] = None
    write_review_url: Optional[str] = None
    reviews: List[GoogleReview] = []  # Google returns at most 5
    fetched_at: str
    stale: bool = False  # True when served from the last good copy because Google failed
