"""RBAC integrity: every permission a route checks must exist, and demo accounts must hold a role."""
import importlib.util
from pathlib import Path
import pytest
from .conftest import expect, body, items

pytestmark = pytest.mark.module("rbac-integrity")
ROOT = Path(__file__).resolve().parents[2]


def _referenced_codes():
    spec = importlib.util.spec_from_file_location("sync_permissions", ROOT / "scripts" / "sync_permissions.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.referenced_permission_codes()


@pytest.mark.positive
def test_every_route_permission_exists(api):
    """Every permission code checked by a route exists in the permissions table"""
    codes = _referenced_codes()
    r = expect(api.get("/admin/rbac/permissions", as_="superadmin", params={"page_size": 1000, "limit": 1000}), 200)
    have = {p["code"] for p in (items(r) or body(r) or [])}
    missing = sorted(codes - have)
    assert not missing, f"{len(missing)} permission codes used by routes are missing (run scripts/sync_permissions.py): {missing}"


@pytest.mark.positive
@pytest.mark.parametrize("role", ["admin", "vendor"])
def test_demo_accounts_have_a_role(api, role):
    """Admin and client-admin demo accounts hold a role (otherwise every RBAC check is 403)"""
    import base64, json
    claims = api.token(role).split(".")[1]
    uid_ = json.loads(base64.urlsafe_b64decode(claims + "=" * (-len(claims) % 4)))["user_id"]
    roles = expect(api.get(f"/admin/rbac/users/{uid_}/roles", as_=role), 200)  # own roles
    assert items(roles) or body(roles), f"{role} has no roles"


@pytest.mark.security
def test_debug_backdoor_removed(api):
    """The unauthenticated /auth/temp-fix-user-8 role-escalation endpoint is gone"""
    assert api.get("/auth/temp-fix-user-8", as_=None).status_code == 404
