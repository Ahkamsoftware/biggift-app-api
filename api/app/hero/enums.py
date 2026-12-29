"""Hero section enums. Version ids must match app/src/components/HomeHero/registry."""

from enum import Enum


class HeroMode(str, Enum):
    SINGLE = "single"
    ROTATE = "rotate"
    SEASONAL = "seasonal"


class HeroVersion(str, Enum):
    """The designs that can be chosen or rotated, in display order."""

    CURRENT = "current"
    BOX = "box"
    UNWRAP = "unwrap"
    PRESS = "press"
    BIGGY = "biggy"
    TYPE = "type"
    MILESTONES = "milestones"
    SPOTLIGHT = "spotlight"


class RotationStrategy(str, Enum):
    PER_VISIT = "per_visit"
    INTERVAL = "interval"


class IntervalUnit(str, Enum):
    HOURS = "hours"
    DAYS = "days"


class SlideLayout(str, Enum):
    COMPOSED = "composed"
    ARTWORK = "artwork"
