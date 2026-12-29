"""
Hero section rules: reading and writing the document, and working out what a
customer should see. Never commits; routes own the transaction.
"""

import copy
import json
from datetime import date, datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path
from typing import Any, Optional

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.hero.enums import HeroMode, HeroVersion, RotationStrategy, SlideLayout
from app.hero.models import CONFIG_ID, HeroConfig, HeroConfigRevision
from app.hero.schemas import HeroDocument, Versions
from app.users.models import User

# India has no daylight saving, so a fixed offset is exact
IST = timezone(timedelta(hours=5, minutes=30))
KEEP_REVISIONS = 20
VERSION_IDS = [v.value for v in HeroVersion]


@lru_cache(maxsize=1)
def _defaults() -> dict:
    return json.loads((Path(__file__).parent / "defaults.json").read_text())


def default_document() -> dict:
    return copy.deepcopy(_defaults())


def utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def ist(moment: datetime) -> datetime:
    """A naive UTC timestamp as India time."""
    return moment.replace(tzinfo=timezone.utc).astimezone(IST)


def dump(document: HeroDocument) -> dict:
    return document.model_dump(mode="json", by_alias=True)


def load_document(raw: Optional[dict]) -> dict:
    """
    A stored document made safe to use. Parts that no longer validate (for
    example after a field is added) fall back to the default for that part.
    """
    base = default_document()
    if not raw:
        return base
    try:
        return dump(HeroDocument.model_validate(raw))
    except ValidationError:
        pass
    merged = base
    for part in ("mode", "single", "rotate", "seasonal"):
        candidate = {**merged, part: raw.get(part, merged[part])}
        if part == "rotate" and isinstance(candidate[part], dict):
            order = candidate[part].get("order", [])
            candidate[part] = {**candidate[part], "order": [v for v in order if v in VERSION_IDS]}
        try:
            HeroDocument.model_validate(candidate)
            merged = candidate
        except ValidationError:
            pass
    stored = raw.get("versions") or {}
    for key, field in Versions.model_fields.items():
        if key not in stored:
            continue
        try:
            # keys added since the save take their default value
            candidate = {**merged["versions"][key], **{k: v for k, v in stored[key].items() if k in merged["versions"][key]}}
            field.annotation.model_validate(candidate)
            merged["versions"][key] = candidate
        except (ValidationError, AttributeError):
            pass
    return dump(HeroDocument.model_validate(merged))


# --- what is showing ---


def season_slides(document: dict, today: date) -> list[dict]:
    """A running dated season wins (the first in the list); otherwise all-year slides."""
    seasons = [s for s in document["seasonal"]["seasons"] if s["enabled"]]
    for season in seasons:
        if season["allYear"] or not (season["start"] and season["end"]):
            continue
        if date.fromisoformat(season["start"]) <= today <= date.fromisoformat(season["end"]):
            slides = [s for s in season["slides"] if _slide_ready(s)]
            if slides:
                return slides
    return [slide for s in seasons if s["allYear"] for slide in s["slides"] if _slide_ready(slide)]


def _slide_ready(slide: dict) -> bool:
    if slide["layout"] == SlideLayout.ARTWORK.value:
        return bool(slide["desktopImage"])
    return bool(slide["title"].strip())


def interval_index(published_at: datetime, now: datetime, every: int, unit: str) -> int:
    """How many rotation steps have passed. Days switch at midnight India time."""
    start, current = ist(published_at), ist(now)
    if unit == "days":
        steps = (current.date() - start.date()).days
    else:
        steps = int((current - start).total_seconds() // 3600)
    return max(0, steps) // every


def resolve(document: dict, published_at: Optional[datetime], now: datetime) -> dict:
    """The part of the document a visitor needs right now."""
    mode = document["mode"]

    def show(versions: list[str], strategy: Optional[str] = None) -> dict:
        return {
            "mode": mode if versions else HeroMode.SINGLE.value,
            "strategy": strategy,
            "versions": versions,
            "content": {v: document["versions"][v] for v in versions},
        }

    if mode == HeroMode.SEASONAL.value:
        slides = season_slides(document, ist(now).date())
        if slides:
            return {"mode": mode, "slideSeconds": document["seasonal"]["slideSeconds"], "slides": slides}
        return {**show([HeroVersion.CURRENT.value]), "mode": HeroMode.SINGLE.value}

    if mode == HeroMode.ROTATE.value:
        rotate = document["rotate"]
        order = [v for v in rotate["order"] if v in VERSION_IDS] or [HeroVersion.CURRENT.value]
        if rotate["strategy"] == RotationStrategy.PER_VISIT.value:
            return show(order, rotate["strategy"])
        step = interval_index(published_at or now, now, rotate["every"], rotate["unit"])
        return show([order[step % len(order)]], rotate["strategy"])

    return show([document["single"]["version"]])


# --- publish checks ---

# fields that may be left empty; the page hides the element
OPTIONAL = {
    "badge", "eyebrow", "highlight", "title2", "description", "imageAlt", "secondaryLabel", "secondaryLink",
    "deliveryValue", "deliveryLabel", "orderTitle", "orderText", "ratingValue", "ratingLabel", "ratingText",
    "coverText", "kicker", "word2", "madeFor", "linkLabel", "link", "text", "names", "hint", "litText",
    "badgeText", "stampText", "value", "label", "intro", "description",
}


def _empty_required(value: Any, path: str, problems: list[str]) -> None:
    if isinstance(value, dict):
        for key, item in value.items():
            if key in OPTIONAL and isinstance(item, str):
                continue
            _empty_required(item, f"{path}.{key}", problems)
    elif isinstance(value, list):
        for i, item in enumerate(value):
            _empty_required(item, f"{path}[{i + 1}]", problems)
    elif isinstance(value, str) and not value.strip():
        problems.append(f"{path} is empty")


def versions_in_use(document: dict) -> list[str]:
    if document["mode"] == HeroMode.SINGLE.value:
        return [document["single"]["version"]]
    if document["mode"] == HeroMode.ROTATE.value:
        return document["rotate"]["order"]
    return []


def publish_problems(document: dict, today: date) -> list[str]:
    """Reasons the draft can't go live yet."""
    problems: list[str] = []
    if document["mode"] == HeroMode.ROTATE.value and len(document["rotate"]["order"]) < 2:
        problems.append("Rotation needs at least two versions")
    for version in versions_in_use(document):
        _empty_required(document["versions"][version], version, problems)

    if document["mode"] == HeroMode.SEASONAL.value:
        for season in document["seasonal"]["seasons"]:
            if not season["enabled"]:
                continue
            for i, slide in enumerate(season["slides"], 1):
                where = f"{season['name']}, slide {i}"
                if slide["layout"] == SlideLayout.ARTWORK.value:
                    if not slide["desktopImage"]:
                        problems.append(f"{where}: add the desktop banner image")
                    if not slide["alt"].strip():
                        problems.append(f"{where}: describe the banner image (alt text)")
                else:
                    if not slide["title"].strip():
                        problems.append(f"{where}: add a headline")
                    if not [p for p in slide["photos"] if p["image"]]:
                        problems.append(f"{where}: add at least one photo")
                    if slide["ctaLabel"].strip() and not slide["link"]:
                        problems.append(f"{where}: the button needs a link")
        if not season_slides(document, today):
            problems.append("No slides would show today: add all-year slides or a season that is running")
    return problems


def warnings_for(document: dict, today: date) -> list[str]:
    warnings: list[str] = []
    if document["mode"] != HeroMode.SEASONAL.value:
        return warnings
    dated = [s for s in document["seasonal"]["seasons"] if s["enabled"] and not s["allYear"]]
    for season in dated:
        if not (season["start"] and season["end"]):
            warnings.append(f"{season['name']} has no dates, so it will not run")
        elif date.fromisoformat(season["end"]) < today:
            warnings.append(f"{season['name']} has ended: set new dates for this year")
    running = [s for s in dated if s["start"] and s["end"]]
    for i, first in enumerate(running):
        for second in running[i + 1:]:
            if first["start"] <= second["end"] and second["start"] <= first["end"]:
                warnings.append(f"{first['name']} and {second['name']} overlap: {first['name']} is higher in the list and wins")
    if not any(s["enabled"] and s["allYear"] and s["slides"] for s in document["seasonal"]["seasons"]):
        warnings.append("There are no all-year slides: between seasons the first version (V1) will show")
    return warnings


# --- storage ---


class HeroService:
    @staticmethod
    async def get_published(db: AsyncSession) -> tuple[dict, Optional[datetime]]:
        row = await db.get(HeroConfig, CONFIG_ID)
        if not row or not row.published:
            return default_document(), None
        return load_document(row.published), row.published_at

    @staticmethod
    async def get_config(db: AsyncSession, lock: bool = False) -> HeroConfig:
        """The single row, created on first use."""
        await db.execute(
            insert(HeroConfig).values(id=CONFIG_ID, draft=default_document(), revision=1).on_conflict_do_nothing()
        )
        query = select(HeroConfig).where(HeroConfig.id == CONFIG_ID)
        if lock:
            query = query.with_for_update()
        return (await db.execute(query.execution_options(populate_existing=True))).scalar_one()

    @classmethod
    async def _for_write(cls, db: AsyncSession, revision: int) -> HeroConfig:
        row = await cls.get_config(db, lock=True)
        if row.revision != revision:
            raise HTTPException(409, "Someone else changed the hero section. Reload the page to get their changes.")
        return row

    @staticmethod
    def _touch(row: HeroConfig, user_id: int) -> None:
        row.revision += 1
        row.updated_by_id = user_id

    @classmethod
    async def save_draft(cls, db: AsyncSession, document: HeroDocument, revision: int, user_id: int) -> HeroConfig:
        row = await cls._for_write(db, revision)
        row.draft = dump(document)
        cls._touch(row, user_id)
        return row

    @classmethod
    async def publish(cls, db: AsyncSession, revision: int, user_id: int) -> HeroConfig:
        row = await cls._for_write(db, revision)
        document = load_document(row.draft)
        now = utcnow()
        problems = publish_problems(document, ist(now).date())
        if problems:
            raise HTTPException(400, "Cannot publish yet: " + "; ".join(problems[:6]))
        row.published = document
        row.published_at = now
        cls._touch(row, user_id)
        db.add(HeroConfigRevision(document=document, published_at=now, published_by_id=user_id))
        await db.flush()
        old = (await db.execute(
            select(HeroConfigRevision.id).order_by(HeroConfigRevision.id.desc()).offset(KEEP_REVISIONS)
        )).scalars().all()
        if old:
            await db.execute(delete(HeroConfigRevision).where(HeroConfigRevision.id.in_(old)))
        return row

    @classmethod
    async def discard(cls, db: AsyncSession, revision: int, user_id: int) -> HeroConfig:
        row = await cls._for_write(db, revision)
        row.draft = load_document(row.published)
        cls._touch(row, user_id)
        return row

    @classmethod
    async def restore(cls, db: AsyncSession, snapshot_id: int, revision: int, user_id: int) -> HeroConfig:
        """Puts an earlier published document into the draft; publish to make it live."""
        snapshot = await db.get(HeroConfigRevision, snapshot_id)
        if not snapshot:
            raise HTTPException(404, "That version is no longer in the history")
        row = await cls._for_write(db, revision)
        row.draft = load_document(snapshot.document)
        cls._touch(row, user_id)
        return row

    @staticmethod
    async def history(db: AsyncSession) -> list[dict]:
        rows = await db.execute(
            select(HeroConfigRevision, User.email)
            .outerjoin(User, User.id == HeroConfigRevision.published_by_id)
            .order_by(HeroConfigRevision.id.desc())
        )
        return [
            {"id": r.id, "published_at": r.published_at, "published_by": email, "mode": r.document.get("mode", "")}
            for r, email in rows.all()
        ]

    @staticmethod
    def admin_view(row: HeroConfig) -> dict:
        draft = load_document(row.draft)
        published = load_document(row.published) if row.published else None
        today = ist(utcnow()).date()
        return {
            "draft": draft,
            "published": published,
            "defaults": default_document(),
            "revision": row.revision,
            "published_at": row.published_at,
            "has_unpublished_changes": draft != (published or default_document()),
            "problems": publish_problems(draft, today),
            "warnings": warnings_for(draft, today),
        }
