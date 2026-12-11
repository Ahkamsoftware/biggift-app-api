"""
UTC handling for timestamps, applied once for the whole API.

The database stores most timestamps in ``TIMESTAMP WITHOUT TIME ZONE`` columns,
and every writer (``datetime.utcnow()``, ``func.now()`` on a UTC server,
``datetime.now()`` in a UTC container) puts UTC in them. Two problems follow:

1. Reading: the API returned those values with no zone ("2026-12-07T18:18:51"),
   which browsers parse as *local* time, so users in India saw every time
   5h30m early.
   -> ``UTCJSONResponse`` adds "Z" to zone-less ISO datetimes in every JSON
      response, whether they came from a Pydantic schema or a hand-built
      ``.isoformat()`` string.

2. Writing: once clients receive "...Z" they may send zone-aware datetimes back,
   and asyncpg refuses to bind an aware datetime to a zone-less column
   ("can't subtract offset-naive and offset-aware datetimes").
   -> ``install_utc_timestamp_codec`` converts aware values to naive UTC on the
      way into the database. Values read back stay naive UTC, so existing
      comparisons against ``datetime.utcnow()`` keep working.

Columns declared ``DateTime(timezone=True)`` are untouched: they already carry
their offset in both directions.
"""

from __future__ import annotations

import re
from datetime import date, datetime, timedelta, timezone
from typing import Any

from fastapi.responses import JSONResponse
from sqlalchemy import event
from sqlalchemy.ext.asyncio import AsyncEngine

# ---------------------------------------------------------------------------
# Database side: TIMESTAMP WITHOUT TIME ZONE codec
# ---------------------------------------------------------------------------

_PG_EPOCH = datetime(2000, 1, 1)
_PG_INFINITY = 2**63 - 1
_PG_NEG_INFINITY = -(2**63)
_ONE_MICROSECOND = timedelta(microseconds=1)


def _encode_timestamp(value: Any) -> tuple[int]:
    if isinstance(value, datetime):
        if value.tzinfo is not None:
            value = value.astimezone(timezone.utc).replace(tzinfo=None)
    elif isinstance(value, date):
        value = datetime(value.year, value.month, value.day)
    else:
        raise TypeError(f"expected datetime or date, got {type(value).__name__}")

    if value == datetime.max:
        return (_PG_INFINITY,)
    if value == datetime.min:
        return (_PG_NEG_INFINITY,)
    return ((value - _PG_EPOCH) // _ONE_MICROSECOND,)


def _decode_timestamp(value: tuple[int]) -> datetime:
    micros = value[0]
    if micros == _PG_INFINITY:
        return datetime.max
    if micros == _PG_NEG_INFINITY:
        return datetime.min
    return _PG_EPOCH + timedelta(microseconds=micros)


def install_utc_timestamp_codec(engine: AsyncEngine) -> None:
    """Register the UTC timestamp codec on every new asyncpg connection."""
    if engine.dialect.name != "postgresql" or engine.dialect.driver != "asyncpg":
        return

    @event.listens_for(engine.sync_engine, "connect")
    def _register(dbapi_connection, _record):  # pragma: no cover - driver hook
        dbapi_connection.run_async(
            lambda conn: conn.set_type_codec(
                "timestamp",
                schema="pg_catalog",
                encoder=_encode_timestamp,
                decoder=_decode_timestamp,
                format="tuple",
            )
        )


# ---------------------------------------------------------------------------
# HTTP side: mark zone-less datetimes as UTC in JSON responses
# ---------------------------------------------------------------------------

# A full ISO-8601 date-time with no zone designator, e.g. 2026-12-07T18:18:51.375864.
# Date-only strings and values that already carry Z / +hh:mm are left alone.
_NAIVE_ISO_DATETIME = re.compile(
    r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,6})?)?$"
)


def mark_utc(content: Any) -> Any:
    """Return ``content`` with every zone-less ISO datetime string suffixed 'Z'."""
    if isinstance(content, str):
        return f"{content}Z" if _NAIVE_ISO_DATETIME.match(content) else content
    if isinstance(content, dict):
        return {key: mark_utc(value) for key, value in content.items()}
    if isinstance(content, list):
        return [mark_utc(value) for value in content]
    if isinstance(content, datetime):
        aware = content if content.tzinfo else content.replace(tzinfo=timezone.utc)
        return aware.isoformat().replace("+00:00", "Z")
    return content


class UTCJSONResponse(JSONResponse):
    """Default response class: identical to JSONResponse, but times are explicit UTC."""

    def render(self, content: Any) -> bytes:
        return super().render(mark_utc(content))
