"""Content-Security-Policy violation reports (legacy report-uri and Reporting API)."""

import json
import logging

from fastapi import APIRouter, Depends, Request, Response

from app.core.ratelimit import rate_limit

logger = logging.getLogger("app.csp")
router = APIRouter(tags=["SYSTEM - HEALTH"])

MAX_BODY_BYTES = 10 * 1024
_TYPES = {"application/csp-report", "application/reports+json", "application/json"}


def _clean(value) -> str:
    """One short printable token, without query strings (they can hold tokens)."""
    text = str(value or "-").split("?")[0].split("#")[0]
    return "".join(c for c in text if c.isprintable() and c != " ")[:200] or "-"


def _violations(payload):
    items = payload if isinstance(payload, list) else [payload]
    for item in items[:10]:
        if not isinstance(item, dict):
            continue
        body = item.get("csp-report") or item.get("body")
        if isinstance(body, dict):
            yield (
                body.get("blocked-uri") or body.get("blockedURL"),
                body.get("violated-directive") or body.get("effectiveDirective"),
                body.get("source-file") or body.get("sourceFile"),
                body.get("line-number") or body.get("lineNumber"),
            )


@router.post("/api/csp-report", status_code=204, dependencies=[Depends(rate_limit(30, 60))])
async def csp_report(request: Request) -> Response:
    content_type = request.headers.get("content-type", "").split(";")[0].strip().lower()
    if content_type not in _TYPES:
        return Response(status_code=204)
    body = b""
    async for chunk in request.stream():
        body += chunk
        if len(body) > MAX_BODY_BYTES:
            return Response(status_code=413)
    try:
        payload = json.loads(body)
    except (ValueError, RecursionError):
        return Response(status_code=204)
    for blocked, directive, source, line in _violations(payload):
        logger.warning(
            "CSP violation blocked=%s directive=%s source=%s:%s",
            _clean(blocked), _clean(directive), _clean(source), _clean(line),
        )
    return Response(status_code=204)
