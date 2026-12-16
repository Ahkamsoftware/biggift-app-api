"""
Make the permissions table match the code.

Routes check permissions with require_permission(...), require_any_permission(...),
require_all_permissions(...) and PermissionChecker(...). Any code a route checks that
is missing from the `permissions` table can never be granted, so every non-super
admin gets 403 on that screen. This script:

  1. scans app/ for those calls and resolves constants from app.core.permissions,
  2. creates every missing permission,
  3. grants all of them to the PLATFORM_ADMIN role (bumping holders' permissions_version
     so their tokens pick up the change).

Idempotent. Run:  docker exec -w /app biggift_app python scripts/sync_permissions.py
       or check only:  ... python scripts/sync_permissions.py --check   (exit 1 if out of sync)
"""
import asyncio
import importlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

CALL = re.compile(r"(?:require_permission|require_any_permission|require_all_permissions|PermissionChecker)\(([^)]*)\)")
FULL_ACCESS_ROLE = "PLATFORM_ADMIN"


def _module_name(path: Path) -> str:
    return ".".join(path.relative_to(ROOT).with_suffix("").parts)


def referenced_permission_codes() -> set[str]:
    """Every permission code a route checks, with constants resolved."""
    perms = importlib.import_module("app.core.permissions")
    codes: set[str] = set()
    for path in (ROOT / "app").rglob("*.py"):
        if "tests" in path.parts:
            continue
        text = path.read_text(encoding="utf-8")
        for call in CALL.finditer(text):
            for arg in (a.strip() for a in call.group(1).split(",")):
                if not arg or arg.startswith("*") or ":" in arg and not arg[0] in "\"'":
                    continue  # *args, or a parameter annotation like `code: str`
                if arg[0] in "\"'":
                    codes.add(arg.strip("\"'"))
                    continue
                name = arg.split(".")[-1]
                if not name.isupper():
                    continue
                value = getattr(perms, name, None)
                if value is None:  # constant defined/imported in the route module itself
                    value = getattr(importlib.import_module(_module_name(path)), name, None)
                if isinstance(value, str):
                    codes.add(value)
    return codes


def split_code(code: str) -> tuple[str, str]:
    for sep in (":", ".", "_"):
        if sep in code:
            module, action = code.rsplit(sep, 1) if sep != ":" else code.split(sep, 1)
            return module.upper()[:50], action.upper()[:50]
    return code.upper()[:50], "ACCESS"


async def main(check_only: bool) -> int:
    from sqlalchemy import select
    from app.core.db import AsyncSessionLocal
    import app.main  # noqa: F401  (registers every model so relationships resolve)
    from app.users.models import User
    from app.rbac.models import Permission, Role, RolePermission, UserRole

    codes = referenced_permission_codes()
    async with AsyncSessionLocal() as db:
        existing = {p.code: p for p in (await db.execute(select(Permission))).scalars()}
        missing = sorted(codes - existing.keys())
        role = (await db.execute(select(Role).where(Role.code == FULL_ACCESS_ROLE))).scalar_one_or_none()
        granted = set()
        if role:
            granted = {r for (r,) in (await db.execute(
                select(Permission.code).join(RolePermission, RolePermission.permission_id == Permission.id)
                .where(RolePermission.role_id == role.id)))}
        ungranted = sorted(codes - granted)

        print(f"Routes check {len(codes)} permission codes; {len(missing)} missing from DB; "
              f"{len(ungranted)} not granted to {FULL_ACCESS_ROLE}.")
        for c in missing:
            print(f"  missing: {c}")
        if check_only:
            return 1 if (missing or ungranted) else 0
        if not role:
            print(f"Role {FULL_ACCESS_ROLE} not found — run scripts/seed_rbac_fixed.py first.")
            return 1

        for code in missing:
            module, action = split_code(code)
            p = Permission(code=code, module=module, action=action, description=f"{module.title()} {action.lower()}")
            db.add(p)
            await db.flush()
            existing[code] = p
        for code in ungranted:
            db.add(RolePermission(role_id=role.id, permission_id=existing[code].id))
        if missing or ungranted:
            holders = (await db.execute(
                select(User).join(UserRole, UserRole.user_id == User.id).where(UserRole.role_id == role.id))).scalars()
            for u in holders:
                u.permissions_version = (u.permissions_version or 0) + 1
        await db.commit()
        print(f"Created {len(missing)} permissions; granted {len(ungranted)} to {FULL_ACCESS_ROLE}.")
    return 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main("--check" in sys.argv)))
