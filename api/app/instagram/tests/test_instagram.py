from datetime import timedelta

import httpx
import pytest

from app.core.config import settings
from app.instagram.models import InstagramToken
from app.instagram.service import InstagramService, to_posts

URL = "/api/v1/public/instagram"
PHOTO = {"id": "1", "media_type": "IMAGE", "media_url": "https://cdn.example/a.jpg", "permalink": "https://www.instagram.com/p/a/", "caption": "Diwali hampers\nmore text"}
REEL = {"id": "2", "media_type": "VIDEO", "media_url": "https://cdn.example/v.mp4", "thumbnail_url": "https://cdn.example/v.jpg", "permalink": "https://www.instagram.com/reel/b/"}


@pytest.fixture(autouse=True)
def fresh(monkeypatch):
    InstagramService.reset()
    monkeypatch.setattr(settings, "INSTAGRAM_ACCESS_TOKEN", "env-token")
    yield
    InstagramService.reset()


def fake(monkeypatch, handler):
    calls = []

    async def _get(path, params):
        calls.append((path, params["access_token"]))
        return handler(path)

    monkeypatch.setattr(InstagramService, "_get", staticmethod(_get))
    return calls


def test_posts_use_the_thumbnail_for_video_and_skip_media_without_a_picture():
    photo, reel = to_posts([PHOTO, REEL, {"id": "3", "media_type": "IMAGE", "permalink": "https://x/p"}])
    assert (photo.alt, reel.img, reel.alt) == ("Diwali hampers", "https://cdn.example/v.jpg", "Instagram post")


async def test_without_a_token_nothing_is_asked_of_instagram(client, monkeypatch):
    monkeypatch.setattr(settings, "INSTAGRAM_ACCESS_TOKEN", None)
    calls = fake(monkeypatch, lambda path: {"data": [PHOTO]})
    assert (await client.get(URL)).json() == {"live": False, "posts": []}
    assert calls == []


async def test_live_posts_are_cached_and_the_token_is_never_returned(client, monkeypatch):
    calls = fake(monkeypatch, lambda path: {"data": [PHOTO, REEL]})
    first = await client.get(URL)
    await client.get(URL)
    assert first.json()["live"] and len(first.json()["posts"]) == 2
    assert "env-token" not in first.text and len(calls) == 1


async def test_a_failure_serves_the_last_good_posts(client, monkeypatch):
    fake(monkeypatch, lambda path: {"data": [PHOTO]})
    await client.get(URL)
    InstagramService._expires = 0

    def boom(path):
        raise httpx.ConnectError("down")

    fake(monkeypatch, boom)
    res = await client.get(URL)
    assert res.status_code == 200 and res.json()["posts"][0]["id"] == "1"


async def test_an_old_token_is_renewed_and_kept(client, db_session, monkeypatch):
    calls = fake(monkeypatch, lambda path: {"access_token": "renewed"} if "refresh" in path else {"data": [PHOTO]})
    await client.get(URL)
    row = await db_session.get(InstagramToken, 1)
    row.refreshed_at -= timedelta(days=8)
    await db_session.commit()
    InstagramService._expires = 0
    await client.get(URL)
    assert calls[-2:] == [("/refresh_access_token", "env-token"), ("/me/media", "renewed")]
    assert (await db_session.get(InstagramToken, 1)).token == "renewed"
