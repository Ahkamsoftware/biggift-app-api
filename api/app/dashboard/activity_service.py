from typing import List, Optional
from sqlalchemy import select, desc
from sqlalchemy.ext.asyncio import AsyncSession
from app.audit.models import AuditLog
from app.dashboard.schemas import RecentActivity


class ActivityService:
    @staticmethod
    async def get_recent_activities(
        db: AsyncSession,
        vendor_id: Optional[int] = None,
        limit: int = 10
    ) -> List[RecentActivity]:
        # Query latest activities
        query = select(AuditLog).order_by(desc(AuditLog.created_at)).limit(limit)
        
        # Apply vendor filter for multi-tenant isolation
        if vendor_id:
            query = query.where(AuditLog.vendor_id == vendor_id)
            
        result = await db.execute(query)
        logs = result.scalars().all()
        
        activities = []
        for log in logs:
            activities.append(RecentActivity(
                id=log.id,
                type=str(log.entity_type),
                title=f"{log.action} on {log.entity_type}",
                description=f"User {log.user_email} performed {log.action} on {log.entity_type} {log.entity_id or ''}",
                timestamp=log.created_at,
                metadata=log.changes
            ))
            
        return activities
