from celery import Celery
from celery.schedules import crontab
from app.core.config import settings

celery_app = Celery("biggift_worker", broker=settings.BROKER_URL)

celery_app.conf.update(
    result_backend=settings.RESULT_BACKEND,
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_routes={
        "app.tasks.email_tasks.*": {"queue": "email"},
        "app.tasks.stock_tasks.*": {"queue": "stock"},
        "app.tasks.user_tasks.*": {"queue": "default"},
        "app.tasks.order_tasks.*": {"queue": "default"},
        "app.tasks.notification_tasks.*": {"queue": "priority"},
        "app.tasks.audit_tasks.*": {"queue": "priority"},
        "app.tasks.media_tasks.*": {"queue": "priority"},
        "app.tasks.maintenance_tasks.*": {"queue": "priority"},
        "app.tasks.alert_tasks.*": {"queue": "priority"},
        "app.tasks.wallet_tasks.*": {"queue": "priority"},
        "run_analytics_aggregation": {"queue": "priority"},
    },
    beat_schedule={
        "cleanup-expired-stock-reservations": {
            "task": "cleanup_expired_reservations",
            "schedule": crontab(minute="*/5"),  # Every 5 minutes
        },
        "archive-old-audit-logs": {
            "task": "archive_old_audit_logs",
            "schedule": crontab(hour=2, minute=0),  # Daily at 2:00 AM
        },
        "cleanup-orphaned-media": {
            "task": "cleanup_orphaned_media",
            "schedule": crontab(hour=3, minute=0),  # Daily at 3:00 AM
        },
        "purge-technical-logs": {
            "task": "purge_old_technical_logs",
            "schedule": crontab(hour=4, minute=0),  # Daily at 4:00 AM
        },
        "run-analytics-aggregation": {
            "task": "run_analytics_aggregation",
            "schedule": crontab(minute="*/15"),  # Every 15 minutes
        },
        "check-vendor-wallet-thresholds": {
            "task": "app.tasks.alert_tasks.check_vendor_thresholds_task",
            "schedule": crontab(hour=0, minute=0),  # Daily at Midnight
        },
        "check-expiring-vouchers": {
            "task": "app.tasks.alert_tasks.check_expiring_vouchers_task",
            "schedule": crontab(hour=1, minute=0),  # Daily at 1:00 AM
        },
        "check-low-stock-alerts": {
            "task": "app.tasks.alert_tasks.check_low_stock_task",
            "schedule": crontab(hour=0, minute=30),  # Daily at 12:30 AM
        },
        "sync-wallet-balances": {
            "task": "app.tasks.wallet_tasks.sync_wallet_balances_task",
            "schedule": crontab(hour=4, minute=30),  # Daily at 4:30 AM
        },
    },
)

celery_app.autodiscover_tasks(
    [
        "app.tasks.email_tasks",
        "app.tasks.stock_tasks",
        "app.tasks.user_tasks",
        "app.tasks.notification_tasks",
        "app.tasks.audit_tasks",
        "app.tasks.media_tasks",
        "app.tasks.maintenance_tasks",
        "app.tasks.alert_tasks",
        "app.tasks.wallet_tasks",
        "app.analytics.aggregation_jobs",
    ]
)
