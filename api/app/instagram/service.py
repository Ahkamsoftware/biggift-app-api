"""
The brand's latest Instagram posts, via the Instagram API with Instagram Login
(needs a Business or Creator account).

The access token stays on the server. Posts are cached in memory for
INSTAGRAM_CACHE_TTL seconds; if Instagram fails, the last good list is served.
The long-lived token is renewed weekly and kept in the `instagram_token` table.
"""

import asyncio
import hashlib
import logging
import re
import time
from datetime import datetime, timedelta, timezone

import httpx
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.transaction import transactional
from app.instagram.models import InstagramToken
from app.instagram.schemas import InstagramFeedResponse, InstagramPost

logger = logging.getLogger(__name__)

GRAPH = "https://graph.instagram.com"
FIELDS = "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp"
LIMIT = 12
RENEW_AFTER = timedelta(days=7)
RETRY_AFTER = 60  # seconds before asking again after a failure
ROW_ID = 1


class _HideToken(logging.Filter):
    """The token travels in the query string, which httpx logs."""

    def filter(self, record: logging.LogRecord) -> bool:
        message = record.getMessage()
        if "access_token=" in message:
            record.msg, record.args = re.sub(r"access_token=[^&\s\"']+", "access_token=***", message), ()
        return True


logging.getLogger("httpx").addFilter(_HideToken())


def _now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def to_posts(data: list[dict]) -> list[InstagramPost]:
    posts = []
    for item in data:
        kind = item.get("media_type", "IMAGE")
        # a video's media_url is the video file; copyrighted media has none at all
        image = item.get("thumbnail_url") if kind == "VIDEO" else item.get("media_url") or item.get("thumbnail_url")
        link = item.get("permalink")
        if not (image and link and image.startswith("https://") and link.startswith("https://")):
            continue
        caption = (item.get("caption") or "").strip()
        first_line = caption.split("\n")[0]
        alt = first_line if len(first_line) <= 80 else first_line[:79].rstrip() + "…"
        posts.append(InstagramPost(id=str(item["id"]), img=image, alt=alt or "Instagram post", link=link, type=kind, caption=caption, timestamp=item.get("timestamp")))
    return posts


class InstagramService:
    _cached: InstagramFeedResponse | None = None
    _expires = 0.0
    _lock = asyncio.Lock()

    @classmethod
    def reset(cls) -> None:
        cls._cached, cls._expires, cls._lock = None, 0.0, asyncio.Lock()

    @staticmethod
    async def _get(path: str, params: dict) -> dict:
        async with httpx.AsyncClient(timeout=6.0) as client:
            res = await client.get(f"{GRAPH}{path}", params=params)
        if res.status_code != 200:
            # not raise_for_status(): its message contains the URL, and so the token
            raise httpx.HTTPError(f"Instagram {path} returned {res.status_code}: {res.text[:200]}")
        return res.json()

    @classmethod
    async def _token(cls, db: AsyncSession, env_token: str) -> str:
        source = hashlib.sha256(env_token.encode()).hexdigest()
        row = await db.get(InstagramToken, ROW_ID)
        if row is None or row.source_hash != source:
            # first use of this token: its age is unknown, so renew it a week from now
            async with transactional(db):
                await db.merge(InstagramToken(id=ROW_ID, token=env_token, source_hash=source, refreshed_at=_now()))
            return env_token
        token = row.token
        if _now() - row.refreshed_at < RENEW_AFTER:
            return token
        try:
            data = await cls._get("/refresh_access_token", {"grant_type": "ig_refresh_token", "access_token": token})
            token = data["access_token"]
            async with transactional(db):
                await db.merge(InstagramToken(id=ROW_ID, token=token, source_hash=source, refreshed_at=_now()))
        except (httpx.HTTPError, KeyError, ValueError) as exc:
            logger.warning("Instagram token was not renewed: %s", exc)
        return token

    @classmethod
    async def feed(cls, db: AsyncSession) -> InstagramFeedResponse:
        env_token = settings.INSTAGRAM_ACCESS_TOKEN
        if not env_token:
            return InstagramFeedResponse()
        async with cls._lock:  # one upstream call however many visitors arrive together
            if cls._cached and time.monotonic() < cls._expires:
                return cls._cached
            try:
                token = await cls._token(db, env_token)
                data = await cls._get("/me/media", {"fields": FIELDS, "limit": LIMIT, "access_token": token})
                posts = to_posts(data.get("data") or [])
                cls._cached = InstagramFeedResponse(live=bool(posts), posts=posts)
                cls._expires = time.monotonic() + settings.INSTAGRAM_CACHE_TTL
            except Exception as exc:  # the home page must not fail because Instagram did
                logger.warning("Instagram feed unavailable: %s", exc)
                cls._cached = cls._cached or InstagramFeedResponse()
                cls._expires = time.monotonic() + RETRY_AFTER
            return cls._cached
