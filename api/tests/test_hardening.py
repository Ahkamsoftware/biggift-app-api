"""Security behaviour added by the hardening work."""

import logging

import pytest
from fastapi import FastAPI, HTTPException
from httpx import ASGITransport, AsyncClient

from app.core import csp_report
from app.core.config import settings
from app.core.exception_handlers import register_exception_handlers
from app.core.logging import StripQueryString
from app.core.middleware_setup import configure_middleware

ORIGIN = "http://localhost:5173"


def make_client() -> AsyncClient:
    app = FastAPI()
    configure_middleware(app)
    register_exception_handlers(app)
    app.include_router(csp_report.router)

    @app.get("/boom")
    async def boom():
        raise HTTPException(500, detail="S3 failed: AccessDenied secret-bucket")

    @app.get("/busy")
    async def busy():
        raise HTTPException(503, detail="Payment gateway is not configured")

    return AsyncClient(transport=ASGITransport(app=app), base_url="http://localhost")


@pytest.fixture(autouse=True)
def cors(monkeypatch):
    monkeypatch.setattr(settings, "BACKEND_CORS_ORIGINS", [ORIGIN])


def preflight(origin=ORIGIN, method="POST", headers="authorization,content-type,x-idempotency-key"):
    return {"Origin": origin, "Access-Control-Request-Method": method, "Access-Control-Request-Headers": headers}


async def test_cors_allows_the_app_origin():
    async with make_client() as c:
        res = await c.options("/boom", headers=preflight())
    assert res.status_code == 200
    assert res.headers["access-control-allow-origin"] == ORIGIN


@pytest.mark.parametrize(
    "request_headers",
    [preflight(origin="https://evil.example"), preflight(method="TRACE"), preflight(headers="x-evil")],
)
async def test_cors_rejects_foreign_origin_method_and_header(request_headers):
    async with make_client() as c:
        res = await c.options("/boom", headers=request_headers)
    assert res.status_code == 400


async def test_500_detail_is_not_disclosed_but_503_is_kept():
    async with make_client() as c:
        boom, busy = await c.get("/boom"), await c.get("/busy")
    assert boom.status_code == 500 and "secret-bucket" not in boom.text
    assert busy.json()["error"] == "Payment gateway is not configured"


@pytest.mark.parametrize(
    "content_type,payload",
    [
        ("application/csp-report", '{"csp-report":{"blocked-uri":"https://x.test/a?token=s3cret","violated-directive":"script-src"}}'),
        ("application/reports+json", '[{"type":"csp-violation","body":{"blockedURL":"https://x.test/a?token=s3cret","effectiveDirective":"script-src"}}]'),
    ],
)
async def test_csp_report_logs_one_line_without_query(content_type, payload, monkeypatch):
    seen = []
    monkeypatch.setattr(csp_report.logger, "warning", lambda msg, *a: seen.append(msg % a))
    async with make_client() as c:
        res = await c.post("/api/csp-report", content=payload, headers={"Content-Type": content_type})
    assert res.status_code == 204
    assert len(seen) == 1 and "directive=script-src" in seen[0] and "s3cret" not in seen[0]


@pytest.mark.parametrize(
    "content_type,payload,status",
    [
        ("application/csp-report", "not json", 204),
        ("application/csp-report", "[" * 5000, 204),
        ("application/csp-report", '"just a string"', 204),
        ("text/plain", "{}", 204),
        ("application/csp-report", "x" * 20000, 413),
    ],
)
async def test_csp_report_rejects_garbage(content_type, payload, status):
    async with make_client() as c:
        res = await c.post("/api/csp-report", content=payload, headers={"Content-Type": content_type})
    assert res.status_code == status


def test_access_log_drops_query_string():
    record = logging.LogRecord("uvicorn.access", 20, "", 0, '%s - "%s %s HTTP/%s" %d',
                               ("1.1.1.1", "GET", "/setup-password?token=abc", "1.1", 200), None)
    assert StripQueryString().filter(record)
    assert "token" not in record.getMessage()


async def test_cloudinary_health_is_disabled_when_storage_is_s3(monkeypatch):
    from app.core.health import check_cloudinary_health

    monkeypatch.setattr(settings, "STORAGE_PROVIDER", "s3")
    assert (await check_cloudinary_health())["status"] == "disabled"
