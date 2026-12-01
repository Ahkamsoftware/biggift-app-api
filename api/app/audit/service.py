from typing import Optional, Any, Dict, List
from sqlalchemy import select, and_, or_, desc
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import Request

from app.audit.models import AuditLog
from app.audit.enums import AuditAction, AuditEntity
from app.audit.schemas import AuditLogQuery


import logging

logger = logging.getLogger(__name__)


class AuditService:
    @staticmethod
    async def log_action(
        db: AsyncSession,
        user_id: Optional[int],
        action: AuditAction,
        entity_type: AuditEntity,
        entity_id: Optional[str] = None,
        changes: Optional[Dict[str, Any]] = None,
        request: Optional[Request] = None,
        ip_address: Optional[str] = None,
        vendor_id: Optional[int] = None,
        **kwargs,
    ):
        """
        Generic action logging (CRUD, etc.)
        """
        try:
            ip = ip_address
            ua = None
            if request:
                if not ip:
                    ip = request.client.host if request.client else None
                    forwarded = request.headers.get("X-Forwarded-For")
                    if forwarded:
                        ip = forwarded.split(",")[0]
                ua = request.headers.get("User-Agent")

            log = AuditLog(
                user_id=user_id,
                vendor_id=vendor_id,
                action=action,
                entity_type=entity_type,
                entity_id=str(entity_id) if entity_id else None,
                changes=changes,
                ip_address=ip,
                user_agent=ua,
                endpoint=kwargs.get("endpoint"),
                request_id=kwargs.get("request_id"),
                user_email=kwargs.get("user_email"),
            )
            db.add(log)
        except Exception as e:
            logger.error(f"CRITICAL: Failed to queue audit log: {e}")
            # In a production environment, we should log to a secondary sink here.

    @staticmethod
    async def log_authorization_event(
        db: AsyncSession,
        user_id: Optional[int],
        action: AuditAction,
        required_permission: str,
        user_permissions: Optional[list] = None,
        endpoint: Optional[str] = None,
        resource_type: Optional[str] = None,
        resource_id: Optional[str] = None,
        request: Optional[Request] = None,
        request_id: Optional[str] = None,
        user_email: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        vendor_id: Optional[int] = None,
    ):
        """
        Log success/failure authorization events.
        """
        try:
            ip = ip_address
            ua = user_agent
            if request:
                if not ip:
                    ip = request.client.host if request.client else None
                if not ua:
                    ua = request.headers.get("User-Agent")

            log = AuditLog(
                user_id=user_id,
                vendor_id=vendor_id,
                user_email=user_email,
                action=action,
                entity_type=AuditEntity.RBAC,
                required_permission=required_permission,
                user_permissions=user_permissions,
                resource_type=resource_type,
                resource_id=resource_id,
                endpoint=endpoint,
                ip_address=ip,
                user_agent=ua,
                request_id=request_id,
            )
            db.add(log)
        except Exception as e:
            logger.error(f"CRITICAL: Failed to queue authorization audit log: {e}")

    @staticmethod
    async def query_audit_logs(
        db: AsyncSession, params: AuditLogQuery
    ) -> List[AuditLog]:
        """
        Query audit logs with filters using cursor pagination for O(1) page loading.
        """
        query = select(AuditLog).order_by(desc(AuditLog.id))

        if params.cursor is not None:
            query = query.where(AuditLog.id < params.cursor)

        if params.user_id:
            query = query.where(AuditLog.user_id == params.user_id)
        if params.vendor_id:
            query = query.where(AuditLog.vendor_id == params.vendor_id)
        if params.event:
            query = query.where(AuditLog.action == params.event)
        if params.required_permission:
            query = query.where(
                AuditLog.required_permission == params.required_permission
            )
        if params.start_date:
            query = query.where(AuditLog.created_at >= params.start_date)
        if params.end_date:
            query = query.where(AuditLog.created_at <= params.end_date)

        query = query.limit(params.limit)

        result = await db.execute(query)
        return list(result.scalars().all())


audit_service = AuditService()
