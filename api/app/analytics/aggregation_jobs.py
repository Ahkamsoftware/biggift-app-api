"""
Analytics Aggregation Jobs

Background jobs for computing and storing pre-aggregated metrics.
These jobs should run every 15 minutes via a scheduler.
"""

import logging
from datetime import date, datetime, timedelta
from typing import Dict, Any, List, Optional
from sqlalchemy import select, func, and_, or_, desc
from sqlalchemy.ext.asyncio import AsyncSession

from celery import shared_task
from app.analytics.metrics_models import MetricsDaily, PerformanceEvent
from app.products.models import Product
from app.products.enums import ProductStatus
from app.orders.models import Order, OrderItem
from app.orders.enums import OrderStatus
from app.wallets.models import Wallet, VoucherPurchaseRequest
from app.wallets.ledger import LedgerEntry
from app.wallets.enums import TransactionReason
from app.users.models import User
from app.vendors.models import Vendor, VendorCuration
from app.customizations.models import VisualProof
from app.customizations.proof_service import ProofGenerationService
from app.customizations.enums import ProofStatus
from app.core.security_service import SecurityService
from app.cms.models import Content
from app.cms.enums import ContentStatus
from app.disputes.models import OrderDispute
from app.disputes.enums import DisputeStatus

logger = logging.getLogger(__name__)


async def batch_aggregate_product_metrics(db: AsyncSession) -> None:
    """
    Aggregate product metrics for all vendors in a single batch.
    """
    today = date.today()

    # Products are platform-owned; a client's catalogue is its curated set
    # (vendor_curations), so per-client figures join through that table.
    published = Product.status == ProductStatus.PUBLISHED

    # 1a. Active (published) products platform-wide -> admin dashboard
    total_active = (
        await db.execute(select(func.count(Product.id)).where(published))
    ).scalar() or 0
    await _save_metric(db, today, "product_active_count", None, {"count": total_active})

    # 1b. Active products per client
    active_query = (
        select(VendorCuration.vendor_id, func.count(Product.id))
        .join(Product, Product.id == VendorCuration.product_id)
        .where(published)
        .group_by(VendorCuration.vendor_id)
    )
    for v_id, count in (await db.execute(active_query)).all():
        await _save_metric(db, today, "product_active_count", v_id, {"count": count})

    # 2a. Subcategory distribution platform-wide
    platform_dist = {
        str(sub_id or "unknown"): count
        for sub_id, count in (
            await db.execute(
                select(Product.subcategory_id, func.count(Product.id)).group_by(
                    Product.subcategory_id
                )
            )
        ).all()
    }
    await _save_metric(db, today, "product_category_distribution", None, platform_dist)

    # 2b. Subcategory distribution per client
    dist_query = (
        select(VendorCuration.vendor_id, Product.subcategory_id, func.count(Product.id))
        .join(Product, Product.id == VendorCuration.product_id)
        .group_by(VendorCuration.vendor_id, Product.subcategory_id)
    )
    vendor_dist: Dict[int, Dict[str, int]] = {}
    for v_id, sub_id, count in (await db.execute(dist_query)).all():
        vendor_dist.setdefault(v_id, {})[str(sub_id or "unknown")] = count

    for v_id, dist in vendor_dist.items():
        await _save_metric(db, today, "product_category_distribution", v_id, dist)


async def batch_aggregate_order_metrics(db: AsyncSession) -> None:
    """
    Aggregate order metrics for all vendors in a single batch.
    """
    today = date.today()

    # 1. Revenue & Average Order Value per vendor for today
    stats_query = (
        select(
            Order.vendor_id,
            func.sum(Order.total_amount).label("revenue"),
            func.avg(Order.total_amount).label("aov"),
        )
        .where(func.date(Order.created_at) == today)
        .group_by(Order.vendor_id)
    )
    stats_results = (await db.execute(stats_query)).all()

    for v_id, revenue, aov in stats_results:
        await _save_metric(
            db, today, "order_revenue", v_id, {"total": float(revenue or 0)}
        )
        await _save_metric(
            db, today, "order_avg_value", v_id, {"value": float(aov or 0)}
        )

    # 2. Status distribution for today per vendor
    status_query = (
        select(Order.vendor_id, Order.status, func.count())
        .where(func.date(Order.created_at) == today)
        .group_by(Order.vendor_id, Order.status)
    )
    status_results = (await db.execute(status_query)).all()

    vendor_status = {}
    for v_id, status, count in status_results:
        if v_id not in vendor_status:
            vendor_status[v_id] = {}
        status_key = status.value if hasattr(status, "value") else str(status)
        vendor_status[v_id][status_key] = count

    for v_id, dist in vendor_status.items():
        await _save_metric(db, today, "order_status_distribution", v_id, dist)

    # 3. Funnel aggregation (Views per vendor)
    # Note: PerformanceEvent table already has vendor_id denormalized
    view_query = (
        select(PerformanceEvent.vendor_id, func.count())
        .where(
            and_(
                PerformanceEvent.event_type == "product_view",
                func.date(PerformanceEvent.created_at) == today,
            )
        )
        .group_by(PerformanceEvent.vendor_id)
    )
    view_results = (await db.execute(view_query)).all()

    # Map views for funnel calculation
    vendor_views = {v_id: count for v_id, count in view_results}

    # Get carts (Draft) and Completed orders per vendor for today
    conversion_query = (
        select(
            Order.vendor_id,
            func.count(Order.id)
            .filter(Order.status == OrderStatus.DRAFT)
            .label("carts"),
            func.count(Order.id)
            .filter(Order.status == OrderStatus.COMPLETED)
            .label("completed"),
        )
        .where(func.date(Order.created_at) == today)
        .group_by(Order.vendor_id)
    )
    conversion_results = (await db.execute(conversion_query)).all()

    for v_id, carts, completed in conversion_results:
        views = vendor_views.get(v_id, 0)
        conversion_rate = (completed / carts * 100) if carts > 0 else 0
        await _save_metric(
            db,
            today,
            "performance_funnel",
            v_id,
            {
                "views": views,
                "carts": carts,
                "completed": completed,
                "conversion_rate": conversion_rate,
            },
        )


async def batch_aggregate_wallet_metrics(db: AsyncSession) -> None:
    """
    Aggregate wallet metrics for all vendors in a single batch.
    """
    today = date.today()

    # 1. Total balance per vendor (Sum of all ledger entries for that vendor)
    # This gives a high-level view of funds flow
    balance_query = select(
        LedgerEntry.vendor_id, func.sum(LedgerEntry.amount)
    ).group_by(LedgerEntry.vendor_id)
    balance_results = (await db.execute(balance_query)).all()

    for v_id, total in balance_results:
        await _save_metric(
            db, today, "wallet_total_funded", v_id, {"total": float(total or 0)}
        )

    # 2. Vouchers Issued per vendor today
    voucher_query = (
        select(
            VoucherPurchaseRequest.vendor_id, func.sum(VoucherPurchaseRequest.amount)
        )
        .where(
            and_(
                VoucherPurchaseRequest.status == "approved",
                func.date(VoucherPurchaseRequest.processed_at) == today,
            )
        )
        .group_by(VoucherPurchaseRequest.vendor_id)
    )
    voucher_results = (await db.execute(voucher_query)).all()

    for v_id, total in voucher_results:
        await _save_metric(
            db, today, "voucher_issued_total", v_id, {"total": float(total or 0)}
        )

    # 3. Redemptions per vendor today
    spend_query = (
        select(LedgerEntry.vendor_id, func.sum(LedgerEntry.amount))
        .where(
            and_(
                LedgerEntry.reason == TransactionReason.ORDER_PAYMENT,
                func.date(LedgerEntry.created_at) == today,
            )
        )
        .group_by(LedgerEntry.vendor_id)
    )
    spend_results = (await db.execute(spend_query)).all()

    for v_id, total in spend_results:
        await _save_metric(
            db, today, "wallet_redemption_total", v_id, {"total": float(total or 0)}
        )


async def aggregate_user_metrics(
    db: AsyncSession, tenant_id: Optional[int] = None
) -> None:
    """
    Aggregate user growth and engagement.
    - New registrations
    - Active users (simple count)
    """
    today = date.today()

    # New registrations today
    reg_query = select(func.count()).where(func.date(User.created_at) == today)
    if tenant_id:
        # For tenant-specific registrations, we'd need to link via employee profiles
        # Simplified for now
        return

    reg_count = (await db.execute(reg_query)).scalar() or 0
    await _save_metric(db, today, "user_new_registrations", None, {"count": reg_count})

    # Active users (last 30 days)
    # Definition: User has last_login_at in the last 30 days
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    active_query = select(func.count()).where(User.last_login_at >= thirty_days_ago)
    active_count = (await db.execute(active_query)).scalar() or 0

    await _save_metric(db, today, "user_active_30d", None, {"count": active_count})


async def verify_visual_proofs(db: AsyncSession):
    """
    Background job to verify integrity of visual proofs.
    Checks SHA-256 hashes against S3 storage.
    """
    proof_service = ProofGenerationService(db)
    security_service = SecurityService(db)

    # Get unverified proofs or those verified long ago
    result = await db.execute(
        select(VisualProof).where(
            or_(
                VisualProof.status == ProofStatus.GENERATED,
                and_(
                    VisualProof.status == ProofStatus.VERIFIED,
                    VisualProof.verified_at < datetime.utcnow() - timedelta(days=7),
                ),
            )
        )
    )
    proofs = result.scalars().all()

    for proof in proofs:
        try:
            is_valid = await proof_service.verify_proof_hash(proof)
            if not is_valid:
                await security_service.trigger_alert(
                    alert_type="TAMPER_DETECTED",
                    severity="CRITICAL",
                    description=f"VisualProof {proof.id} hash mismatch! S3 content does not match DB hash.",
                    metadata={
                        "proof_id": proof.id,
                        "customization_id": proof.customization_id,
                        "file_path": proof.proof_file_path,
                    },
                )
        except Exception as e:
            logger.error(f"Failed to verify proof {proof.id}: {e}")


async def batch_aggregate_admin_task_metrics(db: AsyncSession) -> None:
    """
    Aggregate pending administrative tasks for the global dashboard.
    """
    today = date.today()

    # 1. Customization Approvals
    cust_query = select(func.count(Order.id)).where(
        Order.status == OrderStatus.CUSTOMIZATION_PENDING_APPROVAL
    )
    cust_count = (await db.execute(cust_query)).scalar() or 0

    # 2. Content Review Queue
    content_query = select(func.count(Content.id)).where(
        Content.status == ContentStatus.REVIEW
    )
    content_count = (await db.execute(content_query)).scalar() or 0

    # 3. Product Review Queue
    product_query = select(func.count(Product.id)).where(
        Product.status == ProductStatus.PENDING_REVIEW
    )
    product_count = (await db.execute(product_query)).scalar() or 0

    # 4. Open Disputes
    dispute_query = select(func.count(OrderDispute.id)).where(
        OrderDispute.status.in_([DisputeStatus.OPEN, DisputeStatus.UNDER_REVIEW])
    )
    dispute_count = (await db.execute(dispute_query)).scalar() or 0

    metrics = {
        "customization_pending": cust_count,
        "content_review_pending": content_count,
        "product_review_pending": product_count,
        "disputes_open": dispute_count,
    }

    await _save_metric(db, today, "admin_pending_tasks", None, metrics)


async def batch_aggregate_top_products(db: AsyncSession, limit: int = 10) -> None:
    """
    Aggregate top products globally by order frequency.
    """
    today = date.today()

    query = (
        select(
            Product.id,
            Product.name,
            func.count(OrderItem.id).label("order_count"),
            func.sum(OrderItem.quantity).label("total_quantity"),
        )
        .join(OrderItem, OrderItem.product_id == Product.id)
        .group_by(Product.id, Product.name)
        .order_by(desc("order_count"))
        .limit(limit)
    )

    result = await db.execute(query)
    top_products = []
    for row in result.all():
        top_products.append(
            {
                "id": row[0],
                "name": row[1],
                "order_count": row[2],
                "total_quantity": int(row[3]),
            }
        )

    await _save_metric(
        db, today, "top_products_global", None, {"products": top_products}
    )


async def _save_metric(
    db: AsyncSession,
    metric_date: date,
    metric_type: str,
    tenant_id: Optional[int],
    data: Dict[str, Any],
) -> None:
    """Upsert a metric record"""

    # Check if exists
    query = select(MetricsDaily).where(
        and_(
            MetricsDaily.metric_date == metric_date,
            MetricsDaily.metric_type == metric_type,
            MetricsDaily.tenant_id == tenant_id,
        )
    )
    result = await db.execute(query)
    metric = result.scalar_one_or_none()

    if metric:
        metric.metric_data = data
        metric.updated_at = datetime.utcnow()
    else:
        metric = MetricsDaily(
            metric_date=metric_date,
            metric_type=metric_type,
            tenant_id=tenant_id,
            metric_data=data,
        )
        db.add(metric)

    await db.commit()


@shared_task(name="run_analytics_aggregation")
def run_all_aggregations_task():
    """
    Celery task wrapper for run_all_aggregations.
    """
    import asyncio
    from app.core.db import AsyncSessionLocal
    
    async def _process():
        async with AsyncSessionLocal() as db:
            await run_all_aggregations(db)
            
    try:
        loop = asyncio.get_running_loop()
        loop.create_task(_process())
    except RuntimeError:
        asyncio.run(_process())
    
    return "Analytics aggregation completed."


async def run_all_aggregations(db: AsyncSession) -> None:
    """Run all aggregation jobs for all tenants and global scope"""

    logger.info("Starting batch analytics aggregation jobs...")

    # 1. Global User metrics
    await aggregate_user_metrics(db, None)

    # 2. Batch Aggregations for all tenants (O(1) approach)
    await batch_aggregate_product_metrics(db)
    await batch_aggregate_order_metrics(db)
    await batch_aggregate_wallet_metrics(db)

    # 3. Global Admin Specific Aggregations
    await batch_aggregate_admin_task_metrics(db)
    await batch_aggregate_top_products(db)

    logger.info("Batch aggregation jobs completed successfully.")
