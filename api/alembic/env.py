import asyncio
import sys
import os
from logging.config import fileConfig

# Add the project root to sys.path
sys.path.insert(0, os.getcwd())

from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import create_async_engine

from alembic import context

# Import the application settings and models
from app.core.config import settings
from app.core.db import Base

# Import all models here so Alembic can see them
from app.users.models import User
from app.auth.models import RefreshToken, OTP, JWTBlacklist
from app.rbac.models import (
    Role,
    RolePermission,
    Permission,
    UserRole,
)
from app.audit.models import AuditLog
from app.profiles.models import (
    AdminProfile,
    VendorProfile,
    EmployeeProfile,
    UserProfile,
    Address,
)
from app.vendors.models import Vendor, VendorCuration
from app.core.models import SystemSetting, SystemSettingAudit
from app.core.security_audit import SecurityAuditLog
from app.wallets.models import Wallet, VoucherPurchaseRequest, Voucher
from app.wallets.ledger import LedgerEntry
from app.notifications.models import NotificationLog
from app.newsletter.models import NewsletterSubscriber
from app.disputes.models import OrderDispute, DisputeEvidence, DisputeEvent
from app.orders.models import (
    Order,
    OrderItem,
    Cart,
    CartItem,
    OrderStateHistory,
    OrderDeliveryExtension,
    OrderPaymentRefund,
    WebhookLog,
    OrderReturnRequest,
    BulkOrderFulfillmentBatch,
)
from app.wishlists.models import Wishlist, WishlistItem
from app.themes.models import Theme, ThemeProduct, ThemeStateHistory, Kit, KitItem
from app.products.models import (
    Category,
    Subcategory,
    Product,
    ProductSpecs,
    ProductVariant,
    ProductStock,
    StockReservation,
    CatalogLead,
    UrlRedirect,
    ProductVersion,
    ProductImage,
    StockLog,
)
from app.products.options_models import (
    ProductOption,
    ProductOptionValue,
    SubcategoryOption,
)
from app.product_requests.models import ProductRequest
from app.customizations.models import (
    BrandingArea,
    Customization,
    VisualProof,
    CustomizationApproval,
    CustomizationAuditLog,
    SavedDesign,
)
from app.cms.models import (
    Content,
    ContentVersion,
    Media,
    ContentMedia,
    ContentVisibility,
    Lead,
    LeadEnquiry,
)
from app.banners.models import Banner
from app.hero.models import HeroConfig, HeroConfigRevision
from app.instagram.models import InstagramToken
from app.bulk_imports.models import BulkImport
from app.core.email.models import EmailLog, EmailDeliveryMetrics
from app.enquiries.models import Enquiry, EnquiryReply
from app.analytics.metrics_models import MetricsDaily, MetricsWeekly, MetricsMonthly, PerformanceEvent
from app.exports.export_models import ExportJob, ExportAuditLog
from app.catalogue.models import Catalogue
from app.casestudies.models import CaseStudy
from app.blogs.models import Blog

# Note: Some models are imported above but excluded from Alembic migrations
# via the include_object() function below (orders, customizations, products)
# This allows SQLAlchemy to understand relationships while preventing migration conflicts

# this is the Alembic Config object, which provides
# access to the values within the .ini file in use.
config = context.config

# Interpret the config file for Python logging.
# This line sets up loggers basically.
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Overwrite the sqlalchemy.url in the alembic.ini with the one from our settings
# Keep asyncpg for async migrations
config.set_main_option("sqlalchemy.url", settings.DATABASE_URL)

# add your model's MetaData object here
# for 'autogenerate' support
target_metadata = Base.metadata


def include_object(object, name, type_, reflected, compare_to):
    """
    Filter to determine which database objects should be included in migrations.
    Currently includes all objects - exclusions have been removed after fixing model imports.
    """
    # All tables are now included (previously excluded: orders, customizations, products, etc.)
    return True


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode.

    This configures the context with just a URL
    and not an Engine, though an Engine is acceptable
    here as well.  By skipping the Engine creation
    we don't even need a DBAPI to be available.

    Calls to context.execute() here emit the given string to the
    script output.

    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        include_object=include_object,
        render_as_batch=True,  # Enable batch mode for SQLite compatibility
    )

    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        include_object=include_object,
        render_as_batch=True,  # Enable batch mode for SQLite compatibility
    )

    with context.begin_transaction():
        context.run_migrations()


async def run_async_migrations() -> None:
    """In this scenario we need to create an Engine
    and associate a connection with the context.

    """
    # Create the async engine directly with the URL
    # For Docker environment, we need to get the URL from environment or config
    import os

    database_url = (
        os.getenv("DATABASE_URL")
        or os.getenv("DB_DATABASE_URL")
        or settings.DATABASE_URL
    ).strip()
    
    # Ensure we use the async driver
    if database_url.startswith("postgresql://"):
        database_url = database_url.replace("postgresql://", "postgresql+asyncpg://", 1)
    elif database_url.startswith("postgres://"):
        database_url = database_url.replace("postgres://", "postgresql+asyncpg://", 1)
        
    # Remove ssl parameter if present (asyncpg handles it via connect_args)
    database_url = database_url.split("?")[0]

    # Prepare engine arguments
    from typing import Any
    from urllib.parse import urlparse

    engine_kwargs: dict[str, Any] = {
        "poolclass": pool.NullPool,
    }

    _LOCAL_HOSTS = {"localhost", "127.0.0.1", "postgres", "db", "database"}

    def _is_local_postgres(url: str) -> bool:
        try:
            host = urlparse(url.replace("+asyncpg", "")).hostname or ""
            return host in _LOCAL_HOSTS or host.endswith(".railway.internal")
        except Exception:
            return False

    # Only assign SSL if not SQLite
    if not database_url.startswith("sqlite"):
        if _is_local_postgres(database_url):
            # Local Docker postgres: no SSL
            engine_kwargs["connect_args"] = {"ssl": False}
        else:
            # Cloud / Supabase via PgBouncer: insecure SSL + disable prepared statement cache
            import ssl
            ctx = ssl.create_default_context()
            ctx.check_hostname = False
            ctx.verify_mode = ssl.CERT_NONE
            engine_kwargs["connect_args"] = {
                "ssl": ctx,
                "prepared_statement_cache_size": 0,
                "statement_cache_size": 0,
            }

    connectable = create_async_engine(
        database_url,
        **engine_kwargs,
    )

    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)

    await connectable.dispose()


def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""
    asyncio.run(run_async_migrations())


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
