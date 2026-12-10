"""
Google Maps reviews via the Places API (New).

GET https://places.googleapis.com/v1/places/{PLACE_ID}  with a field mask for
rating / userRatingCount / reviews. Google returns at most 5 reviews (its "most
relevant" set) plus the overall rating and total count.

Responses are cached in Redis for GOOGLE_REVIEWS_CACHE_TTL seconds (each call is
billed). A long-lived "last good" copy is kept so the section still renders, marked
stale, if Google is unreachable or the key is rejected.
"""

import logging
from datetime import datetime, timezone
from typing import Any, Dict, Optional

import httpx

from app.core.cache import cache_service
from app.core.config import settings
from app.reviews.schemas import GoogleReview, GoogleReviewAuthor, GoogleReviewsResponse

logger = logging.getLogger(__name__)

PLACES_URL = "https://places.googleapis.com/v1/places/{place_id}"
FIELD_MASK = "displayName,rating,userRatingCount,googleMapsUri,reviews"
CACHE_KEY = "google_reviews:{place_id}"
STALE_KEY = "google_reviews:last_good:{place_id}"
STALE_TTL = 60 * 60 * 24 * 7  # keep a fallback copy for a week


class GoogleReviewsNotConfigured(Exception):
    """GOOGLE_PLACES_API_KEY / GOOGLE_PLACE_ID missing."""


class GoogleReviewsUnavailable(Exception):
    """Google failed and there is no fallback copy."""


class GoogleReviewsService:
    @staticmethod
    def _normalize(place_id: str, data: Dict[str, Any]) -> GoogleReviewsResponse:
        reviews = []
        for r in data.get("reviews") or []:
            author = r.get("authorAttribution") or {}
            # originalText = what the reviewer wrote; text may be machine-translated
            text = (r.get("originalText") or r.get("text") or {}).get("text", "")
            rating = r.get("rating")
            if not rating:
                continue
            reviews.append(
                GoogleReview(
                    author=GoogleReviewAuthor(
                        name=author.get("displayName") or "Google user",
                        photo_url=author.get("photoUri"),
                        profile_url=author.get("uri"),
                    ),
                    rating=int(rating),
                    text=text,
                    relative_time=r.get("relativePublishTimeDescription"),
                    publish_time=r.get("publishTime"),
                    review_url=r.get("googleMapsUri"),
                )
            )
        return GoogleReviewsResponse(
            place_name=(data.get("displayName") or {}).get("text"),
            rating=data.get("rating"),
            total_reviews=data.get("userRatingCount") or 0,
            maps_url=data.get("googleMapsUri"),
            write_review_url=f"https://search.google.com/local/writereview?placeid={place_id}",
            reviews=reviews,
            fetched_at=datetime.now(timezone.utc).isoformat(),
        )

    @staticmethod
    async def _fetch(place_id: str, api_key: str) -> Dict[str, Any]:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                PLACES_URL.format(place_id=place_id),
                headers={"X-Goog-Api-Key": api_key, "X-Goog-FieldMask": FIELD_MASK},
            )
        if resp.status_code != 200:
            # Google's error body names the problem (API not enabled, bad key, bad place id)
            raise httpx.HTTPStatusError(
                f"Places API {resp.status_code}: {resp.text[:300]}", request=resp.request, response=resp
            )
        return resp.json()

    @classmethod
    async def get_reviews(cls, force_refresh: bool = False) -> GoogleReviewsResponse:
        api_key: Optional[str] = settings.GOOGLE_PLACES_API_KEY
        place_id: Optional[str] = settings.GOOGLE_PLACE_ID
        if not api_key or not place_id:
            raise GoogleReviewsNotConfigured()

        cache_key = CACHE_KEY.format(place_id=place_id)
        stale_key = STALE_KEY.format(place_id=place_id)

        if not force_refresh:
            cached = await cache_service.get(cache_key)
            if isinstance(cached, dict):
                return GoogleReviewsResponse(**cached)

        try:
            data = await cls._fetch(place_id, api_key)
        except (httpx.HTTPError, ValueError) as exc:
            logger.warning("Google reviews fetch failed: %s", exc)
            stale = await cache_service.get(stale_key)
            if isinstance(stale, dict):
                result = GoogleReviewsResponse(**stale)
                result.stale = True
                return result
            raise GoogleReviewsUnavailable() from exc

        result = cls._normalize(place_id, data)
        payload = result.model_dump()
        await cache_service.set(cache_key, payload, ttl=settings.GOOGLE_REVIEWS_CACHE_TTL)
        await cache_service.set(stale_key, payload, ttl=STALE_TTL)
        return result
