"""
End-to-end API test harness for the BigGift admin and client-admin (vendor) flows.

Runs against a live server (default http://localhost:8000, i.e. from inside the
`biggift_app` container). Every request is recorded; any 5xx is logged as a
server error even when the test itself expected a failure.

    docker exec -w /app biggift_app python -m pytest tests/e2e -q -o addopts=""
    E2E_BASE_URL=http://localhost:8001 pytest tests/e2e      # from the host

Prerequisites: demo accounts and roles (python -m scripts.seed_profiles) and
permissions in sync with the routes (python -m scripts.sync_permissions).

Accounts default to the demo users from scripts/seed_profiles.py and can be
overridden with E2E_<ROLE>_EMAIL / E2E_<ROLE>_PASSWORD.

Every record the suite creates carries an "E2E"/"e2e" prefix. Remove them with

    docker exec -w /app biggift_app python -m tests.e2e.cleanup_e2e --apply --orphans

The report is written to reports/e2e/report.md (+ results.json).
"""
from __future__ import annotations

import io
import json
import os
import time
import uuid
from collections import defaultdict
from datetime import datetime
from pathlib import Path

import httpx
import pytest

BASE_URL = os.getenv("E2E_BASE_URL", "http://localhost:8000").rstrip("/")
API = "/api/v1"
REPORT_DIR = Path(os.getenv("E2E_REPORT_DIR", Path(__file__).resolve().parents[2] / "reports" / "e2e"))

ACCOUNTS = {
    # role: (login path, default email, default password) — demo seed users.
    "superadmin": ("/auth/admin/login", "superadmin@biggift.com", "admin123"),
    "admin": ("/auth/admin/login", "admin@biggift.com", "admin123"),
    "vendor": ("/auth/vendor/login", "vendor@acmegifts.com", "vendor123"),
    "employee": ("/auth/employee/login", "john.doe@acmegifts.com", "employee123"),
    "customer": ("/auth/login", "customer@example.com", "user123"),
}

CASE_TYPES = ("positive", "negative", "edge", "security")

# ---------------------------------------------------------------------------
# Recording
# ---------------------------------------------------------------------------
SERVER_ERRORS: list[dict] = []
SLOW_CALLS: list[dict] = []
CALL_COUNT = defaultdict(int)
_CURRENT_TEST = {"id": None}


def _record(resp: httpx.Response, elapsed: float):
    req = resp.request
    key = f"{req.method} {req.url.path}"
    CALL_COUNT[key] += 1
    if resp.status_code >= 500:
        SERVER_ERRORS.append({
            "test": _CURRENT_TEST["id"],
            "call": key,
            "status": resp.status_code,
            "body": resp.text[:400],
        })
    if elapsed > 3.0:
        SLOW_CALLS.append({"test": _CURRENT_TEST["id"], "call": key, "seconds": round(elapsed, 2)})


class Api:
    """Thin client: `api.get("/admin/blogs/", as_="admin")` → httpx.Response."""

    def __init__(self):
        self.http = httpx.Client(base_url=BASE_URL + API, timeout=60.0)
        self.tokens: dict[str, str | None] = {}

    def login(self, path: str, payload: dict) -> httpx.Response:
        """POST to a login endpoint, waiting out the 5-per-minute rate limit."""
        for _ in range(4):
            t0 = time.perf_counter()
            r = self.http.post(path, json=payload)
            _record(r, time.perf_counter() - t0)
            if r.status_code != 429:
                return r
            time.sleep(int(r.headers.get("Retry-After", "30")) + 1)
        return r

    def token(self, role: str) -> str | None:
        if role not in self.tokens:
            path, email, password = ACCOUNTS[role]
            email = os.getenv(f"E2E_{role.upper()}_EMAIL", email)
            password = os.getenv(f"E2E_{role.upper()}_PASSWORD", password)
            r = self.login(path, {"email": email, "password": password})
            data = r.json() if r.headers.get("content-type", "").startswith("application/json") else {}
            self.tokens[role] = data.get("access_token") or (data.get("data") or {}).get("access_token")
            assert self.tokens[role], f"{role} login failed: {r.status_code} {r.text[:200]}"
        return self.tokens[role]

    def request(self, method: str, path: str, as_: str | None = "admin", token: str | None = None, **kw):
        headers = kw.pop("headers", {}) or {}
        tok = token if token is not None else (self.token(as_) if as_ else None)
        if tok:
            headers["Authorization"] = f"Bearer {tok}"
        t0 = time.perf_counter()
        try:
            r = self.http.request(method, path, headers=headers, **kw)
        except (httpx.ReadError, httpx.RemoteProtocolError):
            # After an unhandled 500 the server closes the keep-alive connection;
            # the next request on it is reset. Retry once on a fresh connection.
            r = self.http.request(method, path, headers=headers, **kw)
        _record(r, time.perf_counter() - t0)
        return r

    def get(self, path, **kw): return self.request("GET", path, **kw)
    def post(self, path, **kw): return self.request("POST", path, **kw)
    def put(self, path, **kw): return self.request("PUT", path, **kw)
    def patch(self, path, **kw): return self.request("PATCH", path, **kw)
    def delete(self, path, **kw): return self.request("DELETE", path, **kw)


def body(r: httpx.Response):
    """Unwrap the {success, data} envelope some routes use."""
    try:
        j = r.json()
    except Exception:
        return None
    if isinstance(j, dict) and "data" in j and isinstance(j["data"], (dict, list)):
        return j["data"]
    return j


def items(r: httpx.Response) -> list:
    b = body(r)
    if isinstance(b, list):
        return b
    if isinstance(b, dict):
        for k in ("items", "results", "data", "blogs", "banners", "products", "themes", "users", "vendors", "records"):
            if isinstance(b.get(k), list):
                return b[k]
    return []


def oid(r: httpx.Response):
    b = body(r)
    if isinstance(b, dict):
        for k in ("id", "product_id", "blog_id", "theme_id", "catalogue_id", "banner_id"):
            if b.get(k) is not None:
                return b[k]
        for v in b.values():
            if isinstance(v, dict) and v.get("id") is not None:
                return v["id"]
    return None


def expect(r: httpx.Response, *codes: int, msg: str = ""):
    """Assert status with a readable failure message (method, path, code, body)."""
    assert r.status_code in codes, (
        f"{r.request.method} {r.request.url.path} → {r.status_code}, expected {codes}. "
        f"{msg} Body: {r.text[:300]}"
    )
    return r


def uid(prefix: str = "E2E") -> str:
    return f"{prefix}-{uuid.uuid4().hex[:8]}"


# ---------------------------------------------------------------------------
# Sample files
# ---------------------------------------------------------------------------
def png_bytes(w: int = 64, h: int = 64, color=(218, 37, 28)) -> bytes:
    from PIL import Image
    buf = io.BytesIO()
    Image.new("RGB", (w, h), color).save(buf, "PNG")
    return buf.getvalue()


PDF_BYTES = (
    b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n"
    b"3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n"
)


@pytest.fixture(scope="session")
def api() -> Api:
    a = Api()
    for role in ACCOUNTS:  # log everyone in before negative tests use the login budget
        a.token(role)
    yield a
    a.http.close()


@pytest.fixture(scope="session")
def png():
    return png_bytes()


@pytest.fixture(scope="session")
def fake_png():
    """A text file pretending to be an image."""
    return b"this is not an image at all, just text"


# Shared catalogue fixtures used by several modules -------------------------
@pytest.fixture(scope="session")
def e2e_category(api):
    r = expect(api.post("/admin/categories", json={"name": uid("E2E-Cat"), "description": "e2e", "is_active": True}), 200, 201)
    return body(r)


@pytest.fixture(scope="session")
def e2e_subcategory(api, e2e_category):
    r = expect(api.post("/admin/categories/sub", json={"category_id": e2e_category["id"], "name": uid("E2E-Sub"), "is_active": True}), 200, 201)
    return body(r)


@pytest.fixture(scope="session")
def published_product_id(api):
    """Any existing published product (from the seeded catalogue)."""
    r = api.get("/public/products/", as_=None, params={"page": 1, "size": 1})
    its = items(r)
    assert its, "No public products — run scripts/seed_realistic_catalog.py first"
    return its[0]["id"]


@pytest.fixture(scope="session")
def vendor_info(api):
    r = expect(api.get("/vendor/me/info", as_="vendor"), 200)
    return body(r)


# ---------------------------------------------------------------------------
# Report
# ---------------------------------------------------------------------------
RESULTS: list[dict] = []


def pytest_configure(config):
    for t in CASE_TYPES:
        config.addinivalue_line("markers", f"{t}: {t} test case")
    config.addinivalue_line("markers", "module(name): functional area for the report")


def pytest_runtest_setup(item):
    _CURRENT_TEST["id"] = item.nodeid


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    outcome = yield
    rep = outcome.get_result()
    if rep.when == "call" or (rep.when == "setup" and rep.outcome != "passed"):
        kind = next((t for t in CASE_TYPES if item.get_closest_marker(t)), "positive")
        mod = item.get_closest_marker("module")
        msg = ""
        if rep.outcome != "passed" and rep.longrepr is not None:
            if hasattr(rep.longrepr, "reprcrash") and rep.longrepr.reprcrash:
                msg = rep.longrepr.reprcrash.message
            else:
                msg = str(rep.longrepr)
            msg = msg.splitlines()[0][:500] if msg else ""
        if rep.outcome == "skipped" and isinstance(rep.longrepr, tuple):
            msg = rep.longrepr[2]
        RESULTS.append({
            "id": item.nodeid,
            "module": mod.args[0] if mod else item.module.__name__.split("test_", 1)[-1],
            "name": item.name,
            "doc": (item.function.__doc__ or "").strip().splitlines()[0] if item.function.__doc__ else "",
            "kind": kind,
            "outcome": "xfail" if hasattr(rep, "wasxfail") else rep.outcome,
            "phase": rep.when,
            "message": msg,
            "duration": round(rep.duration, 2),
        })


def pytest_sessionfinish(session, exitstatus):
    if not RESULTS:
        return
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y-%m-%d %H:%M")
    data = {"generated": stamp, "base_url": BASE_URL, "results": RESULTS,
            "server_errors": SERVER_ERRORS, "slow_calls": SLOW_CALLS,
            "endpoints_called": len(CALL_COUNT), "requests": sum(CALL_COUNT.values())}
    (REPORT_DIR / "results.json").write_text(json.dumps(data, indent=2))

    tot = defaultdict(lambda: defaultdict(int))
    for r in RESULTS:
        tot[r["module"]][r["outcome"]] += 1
        tot[r["module"]]["total"] += 1
    passed = sum(1 for r in RESULTS if r["outcome"] == "passed")
    failed = [r for r in RESULTS if r["outcome"] == "failed"]
    lines = [f"# BigGift E2E API report — {stamp}", "",
             f"Target: `{BASE_URL}` · {len(RESULTS)} tests · {passed} passed · {len(failed)} failed · "
             f"{sum(1 for r in RESULTS if r['outcome']=='skipped')} skipped · "
             f"{data['requests']} requests to {data['endpoints_called']} endpoints", "",
             "| Module | Total | Passed | Failed | Skipped |", "|---|---:|---:|---:|---:|"]
    for m in sorted(tot):
        t = tot[m]
        lines.append(f"| {m} | {t['total']} | {t['passed']} | {t['failed']} | {t['skipped']} |")
    kinds = defaultdict(lambda: defaultdict(int))
    for r in RESULTS:
        kinds[r["kind"]][r["outcome"]] += 1
    lines += ["", "| Case type | Passed | Failed |", "|---|---:|---:|"]
    for k in CASE_TYPES:
        lines.append(f"| {k} | {kinds[k]['passed']} | {kinds[k]['failed']} |")
    lines += ["", "## Failures", ""]
    for r in failed:
        lines.append(f"- **{r['module']} / {r['name']}** ({r['kind']}) — {r['doc']}\n  `{r['message']}`")
    if not failed:
        lines.append("None.")
    lines += ["", "## Server errors (5xx)", ""]
    for e in SERVER_ERRORS:
        lines.append(f"- `{e['call']}` → {e['status']} in `{e['test']}`: `{e['body'][:200]}`")
    if not SERVER_ERRORS:
        lines.append("None.")
    if SLOW_CALLS:
        lines += ["", "## Slow calls (> 3 s)", ""]
        lines += [f"- `{s['call']}` {s['seconds']} s" for s in SLOW_CALLS]
    lines += ["", "## All cases", "", "| Module | Test | Type | Result |", "|---|---|---|---|"]
    for r in RESULTS:
        lines.append(f"| {r['module']} | {r['doc'] or r['name']} | {r['kind']} | {r['outcome']} |")
    (REPORT_DIR / "report.md").write_text("\n".join(lines) + "\n")
