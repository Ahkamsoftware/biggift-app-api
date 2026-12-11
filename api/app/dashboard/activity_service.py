from typing import Dict, List, Optional

from sqlalchemy import desc, not_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.audit.enums import AuditAction, AuditEntity
from app.audit.models import AuditLog
from app.dashboard.schemas import RecentActivity
from app.profiles.models import EmployeeProfile, VendorProfile
from app.users.models import User

# Past-tense verb shown for each audited action.
_VERBS: Dict[AuditAction, str] = {
    AuditAction.CREATE: "created",
    AuditAction.UPDATE: "updated",
    AuditAction.DELETE: "deleted",
    AuditAction.LOGIN: "signed in to",
    AuditAction.EXPORT: "exported",
    AuditAction.IMPORT: "imported",
    AuditAction.APPROVE: "approved",
    AuditAction.REJECT: "rejected",
    AuditAction.STOCK_ADJUST: "adjusted stock for",
    AuditAction.TOP_UP: "topped up",
    AuditAction.TRANSFER: "transferred",
    AuditAction.REDEEM: "redeemed",
}

# Human label for each entity, and the icon bucket the dashboard UI understands
# (user | product | approval | orders | content | wallet | settings).
_ENTITIES: Dict[AuditEntity, tuple[str, str]] = {
    AuditEntity.PRODUCT: ("a product", "product"),
    AuditEntity.ORDER: ("an order", "orders"),
    AuditEntity.USER: ("a user", "user"),
    AuditEntity.VENDOR: ("a client", "approval"),
    AuditEntity.BANNER: ("a banner", "content"),
    AuditEntity.CONFIGURATION: ("a platform setting", "settings"),
    AuditEntity.SYSTEM: ("platform data", "settings"),
    AuditEntity.RBAC: ("a role", "settings"),
    AuditEntity.ENQUIRY: ("an enquiry", "content"),
    AuditEntity.WALLET: ("a wallet", "wallet"),
    AuditEntity.VOUCHER: ("a voucher", "wallet"),
    AuditEntity.LEDGER: ("a ledger entry", "wallet"),
    AuditEntity.CATEGORY: ("a category", "product"),
}

# Rows that are audit-worthy but are not "activity" an admin wants to read:
# permission checks, and shoppers' own cart / wishlist clicks.
_HIDDEN_ACTIONS = (AuditAction.AUTHORIZATION_SUCCESS, AuditAction.AUTHORIZATION_FAILURE)
_HIDDEN_ENDPOINT_PATTERNS = (
    "/api/v1/customer/cart%",
    "/api/v1/customer/wishlist%",
    "/api/v1/auth/%",
)


# More specific wording keyed on a URL segment, checked from the end of the path.
_SEGMENT_LABELS: Dict[str, tuple[str, str]] = {
    "addresses": ("an address", "user"),
    "employees": ("an employee", "user"),
    "sub": ("a subcategory", "product"),
    "subcategories": ("a subcategory", "product"),
    "categories": ("a category", "product"),
    "product-requests": ("a product request", "product"),
    "brandstore": ("a brand store", "approval"),
    "themes": ("a theme", "content"),
    "blogs": ("a blog post", "content"),
    "casestudies": ("a case study", "content"),
    "content": ("site content", "content"),
    "banners": ("a banner", "content"),
    "settings": ("a platform setting", "settings"),
    "roles": ("a role", "settings"),
    "enquiries": ("an enquiry", "content"),
    "orders": ("an order", "orders"),
    "vouchers": ("a voucher", "wallet"),
    "wallet": ("a wallet", "wallet"),
}


def _label_from_endpoint(endpoint: Optional[str]) -> Optional[tuple[str, str]]:
    if not endpoint:
        return None
    segments = [seg for seg in endpoint.lower().split("/") if seg]
    for seg in reversed(segments):
        if seg in _SEGMENT_LABELS:
            return _SEGMENT_LABELS[seg]
    return None


def _enum(value, enum_cls):
    """Audit columns may come back as enum members or raw strings."""
    if isinstance(value, enum_cls):
        return value
    try:
        return enum_cls(str(value).split(".")[-1])
    except ValueError:
        return None


def _humanize(raw: str) -> str:
    return str(raw).split(".")[-1].replace("_", " ").lower()


def describe(log: AuditLog, actor: Optional[str]) -> tuple[str, str, str]:
    """Return (type, title, description) for one audit row."""
    action = _enum(log.action, AuditAction)
    entity = _enum(log.entity_type, AuditEntity)

    verb = _VERBS.get(action) if action else None
    verb = verb or _humanize(log.action)
    label, icon_type = _label_from_endpoint(log.endpoint) or _ENTITIES.get(
        entity, (_humanize(log.entity_type), "settings")
    )

    target = label
    if log.entity_id:
        # "a product" -> "product #42"
        target = f"{label.split(' ', 1)[-1]} #{log.entity_id}"

    who = actor or "Someone"
    title = f"{verb[0].upper()}{verb[1:]} {target}"
    return icon_type, title, f"{who} {verb} {target}"


class ActivityService:
    @staticmethod
    async def get_recent_activities(
        db: AsyncSession,
        vendor_id: Optional[int] = None,
        limit: int = 10,
    ) -> List[RecentActivity]:
        query = (
            select(AuditLog)
            .where(AuditLog.user_id.is_not(None))
            .where(AuditLog.action.not_in(_HIDDEN_ACTIONS))
            .where(
                or_(
                    AuditLog.endpoint.is_(None),
                    not_(or_(*(AuditLog.endpoint.like(p) for p in _HIDDEN_ENDPOINT_PATTERNS))),
                )
            )
            .order_by(desc(AuditLog.created_at))
            .limit(limit)
        )

        # Multi-tenant isolation: a client admin only sees activity tagged with
        # their vendor, or performed by their own admins and employees.
        if vendor_id:
            vendor_users = (
                select(VendorProfile.user_id).where(VendorProfile.vendor_id == vendor_id)
            ).union(
                select(EmployeeProfile.user_id).where(EmployeeProfile.vendor_id == vendor_id)
            )
            query = query.where(
                or_(AuditLog.vendor_id == vendor_id, AuditLog.user_id.in_(vendor_users))
            )

        logs = (await db.execute(query)).scalars().all()

        # Resolve display names in one query.
        user_ids = {log.user_id for log in logs if log.user_id}
        names: Dict[int, str] = {}
        if user_ids:
            users = (
                await db.execute(
                    select(User)
                    .where(User.id.in_(user_ids))
                    .options(
                        selectinload(User.vendor_profile),
                        selectinload(User.user_profile),
                    )
                )
            ).unique().scalars().all()
            names = {u.id: u.full_name for u in users}

        activities = []
        for log in logs:
            actor = names.get(log.user_id) or log.user_email
            icon_type, title, description = describe(log, actor)
            activities.append(
                RecentActivity(
                    id=log.id,
                    type=icon_type,
                    title=title,
                    description=description,
                    timestamp=log.created_at,  # UTCDatetime marks it as UTC
                    metadata=log.changes,
                )
            )

        return activities
