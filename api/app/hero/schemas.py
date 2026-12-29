"""
Schemas for the hero section document.

Saving a draft checks types, lengths, list sizes and links. Fields that must be
filled before customers see them are checked at publish (service.publish_problems).
"""

from datetime import date, datetime
from typing import Annotated, Any, Optional

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, model_validator

from app.core.url_safety import check_link
from app.hero.enums import HeroMode, HeroVersion, IntervalUnit, RotationStrategy, SlideLayout


def _link(value: str) -> str:
    return check_link(value) or ""


def text(limit: int):
    return Annotated[str, Field(max_length=limit)]


Link = Annotated[str, Field(max_length=500), AfterValidator(_link)]
Colour = Annotated[str, Field(pattern=r"^#[0-9A-Fa-f]{6}$")]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Picture(Strict):
    image: Link


class LabelledPicture(Strict):
    label: text(24)
    image: Link


class Stat(Strict):
    value: text(8)
    label: text(24)


class CurrentContent(Strict):
    badge: text(40)
    title: text(30)
    highlight: text(30)
    description: text(220)
    primaryLabel: text(28)
    primaryLink: Link
    secondaryLabel: text(28)
    secondaryLink: Link
    image: Link
    imageAlt: text(120)
    deliveryValue: text(8)
    deliveryLabel: text(20)
    orderTitle: text(24)
    orderText: text(24)
    ratingValue: text(8)
    ratingLabel: text(16)
    ratingText: text(24)
    stats: Annotated[list[Stat], Field(min_length=3, max_length=3)]


class BoxContent(Strict):
    eyebrow: text(48)
    title: text(24)
    highlight: text(24)
    description: text(160)
    items: Annotated[list[LabelledPicture], Field(min_length=3, max_length=6)]
    placeholder: text(30)
    primaryLabel: text(30)
    secondaryLabel: text(28)
    secondaryLink: Link


class UnwrapContent(Strict):
    coverText: text(36)
    unwrapLabel: text(24)
    eyebrow: text(48)
    title: text(28)
    highlight: text(28)
    description: text(160)
    primaryLabel: text(28)
    primaryLink: Link
    secondaryLabel: text(28)
    secondaryLink: Link
    image: Link
    imageAlt: text(120)


class PressContent(Strict):
    eyebrow: text(48)
    title: text(28)
    highlight: text(28)
    description: text(120)
    placeholder: text(30)
    primaryLabel: text(28)
    primaryLink: Link
    stampText: text(10)
    badgeText: text(18)
    items: Annotated[list[Picture], Field(min_length=4, max_length=10)]


class BiggySet(Strict):
    audience: text(24)
    intro: text(80)
    items: Annotated[list[LabelledPicture], Field(min_length=1, max_length=3)]


class BiggyQuestion(Strict):
    ask: text(80)
    options: Annotated[list[text(24)], Field(min_length=2, max_length=4)]


class BiggyContent(Strict):
    title: text(32)
    highlight: text(20)
    description: text(100)
    linkLabel: text(32)
    link: Link
    greeting: text(80)
    sets: Annotated[list[BiggySet], Field(min_length=2, max_length=4)]
    followups: Annotated[list[BiggyQuestion], Field(min_length=2, max_length=2)]
    quoteLabel: text(30)
    restartLabel: text(20)


class Scene(Strict):
    word: text(16)
    image: Link


class TypeContent(Strict):
    kicker: text(24)
    word1: text(8)
    word2: text(8)
    madeFor: text(24)
    scenes: Annotated[list[Scene], Field(min_length=2, max_length=5)]
    primaryLabel: text(28)
    primaryLink: Link
    secondaryLabel: text(28)
    secondaryLink: Link


class MilestoneStop(Strict):
    when: text(8)
    title: text(28)
    text: Annotated[str, Field(max_length=80)]
    names: Annotated[str, Field(max_length=60)]
    images: Annotated[list[Picture], Field(min_length=1, max_length=3)]


class MilestonesContent(Strict):
    title: text(28)
    highlight: text(20)
    stops: Annotated[list[MilestoneStop], Field(min_length=2, max_length=6)]
    primaryLabel: text(28)
    primaryLink: Link


class SpotlightContent(Strict):
    eyebrow: text(48)
    title: text(24)
    title2: text(20)
    highlight: text(20)
    hint: text(60)
    litText: text(60)
    primaryLabel: text(28)
    primaryLink: Link
    lightsOnLabel: text(16)
    lightsOffLabel: text(16)
    items: Annotated[list[Picture], Field(min_length=3, max_length=8)]


class Versions(Strict):
    current: CurrentContent
    box: BoxContent
    unwrap: UnwrapContent
    press: PressContent
    biggy: BiggyContent
    type: TypeContent
    milestones: MilestonesContent
    spotlight: SpotlightContent


class Slide(BaseModel):
    model_config = ConfigDict(extra="forbid", populate_by_name=True)

    id: Annotated[str, Field(min_length=1, max_length=64)]
    layout: SlideLayout
    tag: text(32)
    title: text(60)
    text: Annotated[str, Field(max_length=140)]
    ctaLabel: text(32)
    link: Link
    from_: Colour = Field(alias="from")
    via: Colour
    accent: Colour
    photos: Annotated[list[Picture], Field(max_length=3)]
    desktopImage: Link
    mobileImage: Link
    alt: Annotated[str, Field(max_length=120)]


class Season(Strict):
    key: Annotated[str, Field(min_length=1, max_length=40, pattern=r"^[a-z0-9-]+$")]
    name: Annotated[str, Field(min_length=1, max_length=40)]
    enabled: bool
    allYear: bool
    start: Optional[date] = None
    end: Optional[date] = None
    slides: Annotated[list[Slide], Field(max_length=10)]

    @model_validator(mode="after")
    def check_dates(self):
        if self.start and self.end and self.end < self.start:
            raise ValueError(f"{self.name}: the end date is before the start date")
        return self


class Seasonal(Strict):
    slideSeconds: Annotated[int, Field(ge=2, le=10)]
    seasons: Annotated[list[Season], Field(max_length=20)]

    @model_validator(mode="after")
    def unique_keys(self):
        keys = [s.key for s in self.seasons]
        if len(keys) != len(set(keys)):
            raise ValueError("Two seasons have the same key")
        return self


class Single(Strict):
    version: HeroVersion


class Rotate(Strict):
    order: Annotated[list[HeroVersion], Field(max_length=len(HeroVersion))]
    strategy: RotationStrategy
    every: Annotated[int, Field(ge=1, le=90)]
    unit: IntervalUnit

    @model_validator(mode="after")
    def no_repeats(self):
        if len(self.order) != len(set(self.order)):
            raise ValueError("A version is listed twice in the rotation")
        return self


class HeroDocument(Strict):
    mode: HeroMode
    single: Single
    rotate: Rotate
    seasonal: Seasonal
    versions: Versions


# --- requests / responses ---


class RevisionIn(Strict):
    revision: int


class DraftIn(RevisionIn):
    document: HeroDocument


class PreviewIn(Strict):
    document: HeroDocument
    on: date


class Access(BaseModel):
    read: bool
    update: bool
    publish: bool


class AdminHeroResponse(BaseModel):
    draft: dict[str, Any]
    published: Optional[dict[str, Any]]
    defaults: dict[str, Any]
    revision: int
    published_at: Optional[datetime]
    has_unpublished_changes: bool
    problems: list[str]
    warnings: list[str]


class RevisionSummary(BaseModel):
    id: int
    published_at: datetime
    published_by: Optional[str]
    mode: str
