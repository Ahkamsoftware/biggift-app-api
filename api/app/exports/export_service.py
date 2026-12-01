"""
Export Service

Handles data exports with tenant isolation, audit logging,
and async processing for large datasets.
"""

import logging
import io
import uuid
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional, Tuple, Type
from sqlalchemy import select, func
from sqlalchemy.orm import DeclarativeMeta
from sqlalchemy.ext.asyncio import AsyncSession

from app.exports.export_models import ExportJob, ExportAuditLog, ExportStatus
from app.exports.export_generators import CSVGenerator, ExcelGenerator
from app.search.models import SearchableEntity, get_domain_config
from app.search.filter_schemas import FilterRequest, PaginationParams
from app.search.query_builder import TenantAwareQueryBuilder
from app.core.tenant_context import TenantContext
from app.core.exceptions import ValidationError

logger = logging.getLogger(__name__)


class ExportService:
    """Service for managing data exports"""

    def __init__(
        self,
        db: AsyncSession,
        user_id: int,
        tenant_context: Optional[TenantContext] = None,
        is_admin_bypass: bool = False,
    ):
        """
        Initialize export service.

        Args:
            db: Database session
            user_id: ID of user requesting export
            tenant_context: Current tenant context
            is_admin_bypass: Whether admin is bypassing tenant filter
        """
        self.db = db
        self.user_id = user_id
        self.tenant_context = tenant_context
        self.is_admin_bypass = is_admin_bypass

    async def export_to_stream(
        self,
        domain: SearchableEntity,
        model: Type[DeclarativeMeta],
        filter_request: FilterRequest,
        format: str = "csv",
    ) -> Tuple[io.BytesIO, str, str]:
        """
        Export data to a stream for immediate download (Sync).
        Only recommended for datasets < 10,000 rows.

        Returns:
            Tuple of (stream, filename, mime_type)
        """
        config = get_domain_config(domain)

        # 1. Build and execute query (without pagination to get all matching records)
        query_builder = TenantAwareQueryBuilder(
            domain=domain,
            model=model,
            tenant_context=self.tenant_context,
            is_admin_bypass=self.is_admin_bypass,
        )

        # Build query without pagination limit
        query = query_builder.build_query(filter_request)

        # Execute query
        result = await self.db.execute(query)
        items = result.scalars().all()

        if len(items) > 10000:
            raise ValidationError(
                "Dataset too large for immediate download. Please use async export.",
                details={"row_count": len(items)},
            )

        # 2. Convert models to dicts
        data = [self._model_to_dict(item) for item in items]

        # 3. Generate file content
        headers = self._get_headers_for_domain(domain, data[0] if data else {})
        metadata = {
            "Domain": domain.value,
            "Export Date": datetime.utcnow().isoformat(),
            "Exported By": str(self.user_id),
            "Tenant": (
                str(self.tenant_context.vendor_id) if self.tenant_context else "Global"
            ),
            "Record Count": len(data),
        }

        if format.lower() == "excel":
            stream = ExcelGenerator.generate(data, headers, metadata)
            filename = (
                f"export_{domain.value}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
            )
            mime_type = (
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            )
        else:
            stream = CSVGenerator.generate(data, headers, metadata)
            filename = (
                f"export_{domain.value}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
            )
            mime_type = "text/csv"

        # 4. Audit log
        await self._create_audit_log(
            domain=domain.value,
            filters=filter_request.dict(),
            row_count=len(data),
            file_size_bytes=stream.getbuffer().nbytes,
        )

        stream.seek(0)
        return stream, filename, mime_type

    async def request_async_export(
        self,
        domain: SearchableEntity,
        filter_request: FilterRequest,
        format: str = "csv",
    ) -> int:
        """
        Request an asynchronous export job for large datasets.

        Returns:
            Job ID
        """
        job = ExportJob(
            user_id=self.user_id,
            domain=domain.value,
            filters=filter_request.dict(),
            format=format,
            status=ExportStatus.PENDING,
            expires_at=datetime.utcnow() + timedelta(hours=24),
        )
        self.db.add(job)
        await self.db.commit()
        await self.db.refresh(job)

        # In a real system, you'd trigger a Celery task here
        # logger.info(f"Triggering async export job {job.id}")

        return job.id

    def _model_to_dict(self, model: Any) -> Dict[str, Any]:
        """Convert SQLAlchemy model to flat dictionary for export"""
        d = {}
        for column in model.__table__.columns:
            value = getattr(model, column.name)
            # Handle special types if needed
            d[column.name] = value
        return d

    def _get_headers_for_domain(
        self, domain: SearchableEntity, sample_row: Dict[str, Any]
    ) -> List[str]:
        """Get ordered headers for a domain, or use keys from data"""
        # Define preferred header orders for important domains
        preferred_orders = {
            SearchableEntity.ORDERS: [
                "id",
                "order_number",
                "created_at",
                "status",
                "payment_status",
                "total_amount",
                "user_id",
                "vendor_id",
            ],
            SearchableEntity.PRODUCTS: [
                "id",
                "name",
                "sku",
                "base_price",
                "status",
                "vendor_id",
                "created_at",
            ],
        }

        if domain in preferred_orders:
            domain_headers = preferred_orders[domain]
            # Add any extra columns found in sample_row but not in preferred list
            for key in sample_row.keys():
                if key not in domain_headers:
                    domain_headers.append(key)
            return [h for h in domain_headers if h in sample_row]

        return list(sample_row.keys())

    async def _create_audit_log(
        self,
        domain: str,
        filters: Dict[str, Any],
        row_count: int,
        file_size_bytes: int,
        export_job_id: Optional[int] = None,
    ) -> None:
        """Create audit log entry for data access"""
        audit = ExportAuditLog(
            user_id=self.user_id,
            tenant_id=self.tenant_context.vendor_id if self.tenant_context else None,
            domain=domain,
            filters=filters,
            row_count=row_count,
            file_size_bytes=file_size_bytes,
            export_job_id=export_job_id,
        )
        self.db.add(audit)
        await self.db.commit()
