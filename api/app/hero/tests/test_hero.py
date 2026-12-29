"""Hero section: validation, what shows when, publishing and access."""

import io
from datetime import date, datetime

import pytest
from PIL import Image
from pydantic import ValidationError

from app.hero.models import HeroConfig, HeroConfigRevision
from app.hero.schemas import HeroDocument
from app.hero.service import (
    default_document,
    interval_index,
    load_document,
    publish_problems,
    resolve,
    season_slides,
    warnings_for,
)

ADMIN = "/api/v1/admin/hero"
PUBLIC = "/api/v1/public/hero"
TODAY = date(2027, 11, 5)


@pytest.fixture(autouse=True)
async def empty_hero(db_session):
    """Start from nothing published; the test transaction is rolled back afterwards."""
    from sqlalchemy import delete

    await db_session.execute(delete(HeroConfigRevision))
    await db_session.execute(delete(HeroConfig))
    await db_session.flush()


def seasonal(**diwali):
    doc = default_document()
    doc["mode"] = "seasonal"
    doc["seasonal"]["seasons"][0].update(diwali)
    return doc


# --- the document ---


def test_default_document_is_valid_and_publishable():
    doc = default_document()
    HeroDocument.model_validate(doc)
    assert publish_problems(doc, TODAY) == []
    assert publish_problems({**doc, "mode": "rotate"}, TODAY) == []
    assert publish_problems({**doc, "mode": "seasonal"}, TODAY) == []


@pytest.mark.parametrize(
    "change",
    [
        lambda d: d["versions"]["current"].update(primaryLink="javascript:alert(1)"),
        lambda d: d["versions"]["current"].update(image="data:text/html,x"),
        lambda d: d["versions"]["current"].update(title="x" * 31),
        lambda d: d["versions"]["box"].update(items=d["versions"]["box"]["items"][:2]),
        lambda d: d["versions"]["current"].update(unknown="x"),
        lambda d: d["rotate"].update(order=["box", "box"]),
        lambda d: d["rotate"].update(order=["board"]),
        lambda d: d["rotate"].update(every=0),
        lambda d: d["seasonal"].update(slideSeconds=1),
        lambda d: d["seasonal"]["seasons"][0].update(start="2027-11-10", end="2027-11-01"),
        lambda d: d["seasonal"]["seasons"][0]["slides"][0].update({"from": "red"}),
    ],
)
def test_invalid_documents_are_refused(change):
    doc = default_document()
    change(doc)
    with pytest.raises(ValidationError):
        HeroDocument.model_validate(doc)


def test_stored_document_that_no_longer_fits_keeps_the_good_parts():
    doc = default_document()
    doc["versions"]["box"]["title"] = "Kept"
    del doc["versions"]["box"]["placeholder"]  # a field added after this was saved
    doc["versions"]["press"] = {"nonsense": True}
    doc["rotate"]["order"] = ["box", "gone", "type"]
    loaded = load_document(doc)
    assert loaded["versions"]["box"]["title"] == "Kept"
    assert loaded["versions"]["box"]["placeholder"] == "Your company name"
    assert loaded["versions"]["press"] == default_document()["versions"]["press"]
    assert loaded["rotate"]["order"] == ["box", "type"]


def test_publish_needs_required_fields_only_for_versions_in_use():
    doc = default_document()
    doc["versions"]["box"]["title"] = " "
    doc["versions"]["current"]["badge"] = ""  # optional
    assert publish_problems(doc, TODAY) == []
    doc["single"]["version"] = "box"
    assert publish_problems(doc, TODAY) == ["box.title is empty"]


def test_rotation_needs_two_versions():
    doc = default_document()
    doc["mode"] = "rotate"
    doc["rotate"]["order"] = ["box"]
    assert "Rotation needs at least two versions" in publish_problems(doc, TODAY)


# --- what shows ---


def test_dated_season_runs_on_its_dates_only():
    doc = seasonal(start="2027-11-01", end="2027-11-05")
    for day in (date(2027, 11, 1), date(2027, 11, 5)):
        assert [s["id"] for s in season_slides(doc, day)] == ["diwali-1"]
    for day in (date(2027, 10, 31), date(2027, 11, 6)):
        assert [s["id"] for s in season_slides(doc, day)] == ["welcome-1", "onboarding-1", "apparel-1"]


def test_overlapping_seasons_first_in_list_wins_and_warns():
    doc = seasonal(start="2027-11-01", end="2027-11-30")
    doc["seasonal"]["seasons"][1].update(start="2027-11-10", end="2027-12-31")
    assert season_slides(doc, date(2027, 11, 15))[0]["id"] == "diwali-1"
    assert any("overlap" in w for w in warnings_for(doc, TODAY))


def test_season_date_changes_at_midnight_in_india():
    doc = seasonal(start="2027-11-05", end="2027-11-05")
    before = resolve(doc, None, datetime(2027, 11, 4, 18, 29))  # 23:59 IST on the 4th
    after = resolve(doc, None, datetime(2027, 11, 4, 18, 30))  # 00:00 IST on the 5th
    assert before["slides"][0]["id"] == "welcome-1"
    assert after["slides"][0]["id"] == "diwali-1"


def test_no_slides_falls_back_to_first_version():
    doc = seasonal()
    for season in doc["seasonal"]["seasons"]:
        season["enabled"] = False
    shown = resolve(doc, None, datetime(2027, 11, 5))
    assert shown["mode"] == "single" and shown["versions"] == ["current"]
    assert any("No slides" in p for p in publish_problems(doc, TODAY))


def test_day_rotation_switches_at_midnight_in_india():
    published = datetime(2027, 1, 1, 10, 0)  # 15:30 IST
    assert interval_index(published, datetime(2027, 1, 1, 18, 29), 1, "days") == 0
    assert interval_index(published, datetime(2027, 1, 1, 18, 30), 1, "days") == 1
    assert interval_index(published, datetime(2027, 1, 4, 10, 0), 2, "days") == 1


def test_hour_rotation():
    published = datetime(2027, 1, 1, 10, 0)
    assert interval_index(published, datetime(2027, 1, 1, 15, 59), 6, "hours") == 0
    assert interval_index(published, datetime(2027, 1, 1, 16, 1), 6, "hours") == 1


def test_resolve_returns_only_what_is_needed():
    doc = default_document()
    assert resolve(doc, None, datetime(2027, 1, 1))["content"].keys() == {"current"}
    doc["mode"] = "rotate"
    doc["rotate"].update(order=["box", "type"])
    visit = resolve(doc, None, datetime(2027, 1, 1))
    assert visit["versions"] == ["box", "type"] and visit["strategy"] == "per_visit"
    doc["rotate"]["strategy"] = "interval"
    timed = resolve(doc, datetime(2027, 1, 1), datetime(2027, 1, 2, 12))
    assert timed["versions"] == ["type"] and timed["content"].keys() == {"type"}


# --- the API ---


async def get(client, headers):
    res = await client.get(ADMIN, headers=headers)
    assert res.status_code == 200, res.text
    return res.json().get("data", res.json())


async def save(client, headers, document, revision):
    return await client.put(f"{ADMIN}/draft", headers=headers, json={"document": document, "revision": revision})


async def public(client):
    res = await client.get(PUBLIC)
    assert res.status_code == 200, res.text
    return res.json().get("data", res.json())


async def test_public_shows_defaults_before_anything_is_published(client):
    body = await public(client)
    assert body["mode"] == "single" and body["versions"] == ["current"]


async def test_draft_stays_private_until_published_and_can_be_restored(client, admin_token_headers):
    state = await get(client, admin_token_headers)
    doc = state["draft"]
    doc["versions"]["current"]["title"] = "First title"
    saved = await save(client, admin_token_headers, doc, state["revision"])
    assert saved.status_code == 200, saved.text
    assert (await public(client))["content"]["current"]["title"] == "Premium Custom"

    state = await get(client, admin_token_headers)
    assert state["has_unpublished_changes"]
    res = await client.post(f"{ADMIN}/publish", headers=admin_token_headers, json={"revision": state["revision"]})
    assert res.status_code == 200, res.text
    assert (await public(client))["content"]["current"]["title"] == "First title"

    state = await get(client, admin_token_headers)
    doc["versions"]["current"]["title"] = "Second title"
    await save(client, admin_token_headers, doc, state["revision"])
    state = await get(client, admin_token_headers)
    await client.post(f"{ADMIN}/publish", headers=admin_token_headers, json={"revision": state["revision"]})

    history = (await client.get(f"{ADMIN}/revisions", headers=admin_token_headers)).json()
    history = history.get("data", history) if isinstance(history, dict) else history
    assert len(history) == 2
    state = await get(client, admin_token_headers)
    res = await client.post(f"{ADMIN}/revisions/{history[1]['id']}/restore", headers=admin_token_headers, json={"revision": state["revision"]})
    assert res.status_code == 200, res.text
    state = await get(client, admin_token_headers)
    assert state["draft"]["versions"]["current"]["title"] == "First title"
    assert (await public(client))["content"]["current"]["title"] == "Second title"


async def test_stale_revision_is_refused(client, admin_token_headers):
    state = await get(client, admin_token_headers)
    assert (await save(client, admin_token_headers, state["draft"], state["revision"])).status_code == 200
    assert (await save(client, admin_token_headers, state["draft"], state["revision"])).status_code == 409


async def test_publish_with_missing_fields_is_refused(client, admin_token_headers):
    state = await get(client, admin_token_headers)
    state["draft"]["versions"]["current"]["title"] = ""
    await save(client, admin_token_headers, state["draft"], state["revision"])
    state = await get(client, admin_token_headers)
    res = await client.post(f"{ADMIN}/publish", headers=admin_token_headers, json={"revision": state["revision"]})
    assert res.status_code == 400 and "current.title" in res.text


@pytest.mark.parametrize("method,path", [("get", ""), ("put", "/draft"), ("post", "/publish"), ("get", "/revisions"), ("post", "/images")])
async def test_customers_and_visitors_are_refused(client, normal_user_token_headers, method, path):
    assert (await getattr(client, method)(ADMIN + path)).status_code in (401, 403)
    assert (await getattr(client, method)(ADMIN + path, headers=normal_user_token_headers)).status_code in (403, 422)
    access = await client.get(f"{ADMIN}/access", headers=normal_user_token_headers)
    assert access.status_code == 403


def picture(fmt, size=(40, 30)):
    out = io.BytesIO()
    Image.new("RGBA" if fmt == "PNG" else "RGB", size).save(out, format=fmt)
    return out.getvalue()


async def test_image_upload_checks_content_and_size(client, admin_token_headers, monkeypatch):
    stored = {}

    async def fake_upload(file_bytes, folder, public_id, resource_type="auto"):
        stored.update(bytes=file_bytes, folder=folder, name=public_id)
        return {"url": f"http://localhost/media/{folder}/{public_id}"}

    from app.core.media_service import MediaUploadService

    monkeypatch.setattr(MediaUploadService._get_provider(), "upload_raw_bytes", fake_upload)
    send = lambda name, data: client.post(f"{ADMIN}/images", headers=admin_token_headers, files={"file": (name, data, "image/png")})

    ok = await send("a.png", picture("PNG", (3000, 100)))
    assert ok.status_code == 201, ok.text
    saved = Image.open(io.BytesIO(stored["bytes"]))
    assert saved.format == "WEBP" and saved.width == 2400 and saved.mode == "RGBA"
    assert (await send("a.gif", picture("GIF"))).status_code == 400
    assert (await send("a.svg", b"<svg xmlns='http://www.w3.org/2000/svg'/>")).status_code == 400
    assert (await send("big.png", b"0" * (5 * 1024 * 1024 + 1))).status_code == 413
