"""
Theme Business Logic Service

Core service layer for theme management.
Orchestrates validation, permissions, and business rules.
Follows Clean Architecture - no HTTP concerns, pure business logic.
"""

from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func
from sqlalchemy.orm import selectinload, joinedload
from app.core.pagination import PaginatedParams
from sqlalchemy.orm.attributes import flag_modified
from datetime import datetime

from app.themes.models import Theme, ThemeProduct, ThemeStateHistory
from app.themes.enums import ThemeStatus, ThemeType, ThemeVisibility
from app.themes.step_schemas import (
    Step1ThemeCreate,
    Step2ThemeUpdate,
    Step3ProductMapping,
    ValidationError,
)
from app.themes.visibility_service import ThemeVisibilityService
from app.themes.product_mapping_service import ThemeProductMappingService
from app.users.models import User
from app.products.models import Product, ProductVariant
from app.products.enums import ProductStatus


class ThemeService:
    """
    Theme business logic orchestration.
    
    Responsibilities:
    - Multi-step theme creation workflow
    - Permission validation
    - Slug generation
    - Draft management
    - State transition coordination
    """
    
    def __init__(self, db: AsyncSession):
        self.db = db
        self.visibility_service = ThemeVisibilityService()
    
    async def create_theme_step1(
        self,
        data: Step1ThemeCreate,
        current_user: User
    ) -> Theme:
        """
        Step 1: Create theme draft with basic details.
        
        Business Rules:
        - SUPER_ADMIN/ADMIN can create PLATFORM/CAMPAIGN themes
        - VENDOR_ADMIN can create VENDOR themes (auto-set vendor_id)
        - Slug auto-generated from theme_name and ensured unique
        - Theme created with status = DRAFT
        - wizard_completeness["step_1"] = True
        
        Args:
            data: Step 1 theme creation data
            current_user: Authenticated user
            
        Returns:
            Created theme instance
            
        Raises:
            PermissionError: If user lacks permission
            ValueError: If validation fails
        """
        # 1. Validate permissions
        await self._validate_theme_creation_permission(data.theme_type, current_user)
        
        # 2. Auto-assign vendor_id for VENDOR_ADMIN
        vendor_id = None
        if data.theme_type == ThemeType.VENDOR:
            if current_user.user_type == "VENDOR_ADMIN":
                vendor_id = current_user.profile.vendor_id if current_user.profile else None
                if not vendor_id:
                    raise ValueError("Vendor admin must have vendor profile")
            else:
                vendor_id = data.vendor_id  # Admin explicitly sets vendor
        
        # 3. Generate unique slug
        slug = await self._generate_unique_slug(data.theme_name)
        
        # 4. Validate campaign dates if CAMPAIGN theme
        if data.theme_type == ThemeType.CAMPAIGN:
            if not data.campaign_start_date or not data.campaign_end_date:
                raise ValueError("Campaign themes require start and end dates")
            if data.campaign_end_date <= data.campaign_start_date:
                raise ValueError("Campaign end date must be after start date")
        
        # 5. Create theme
        theme = Theme(
            theme_type=data.theme_type,
            vendor_id=vendor_id,
            created_by_user_id=current_user.id,
            title=data.theme_name,
            description=data.theme_description,
            slug=slug,
            meta_description=data.meta_description,
            meta_keywords=data.meta_keywords,
            og_title=data.og_title,
            og_description=data.og_description,
            key_features=data.key_features if data.key_features else [],
            is_featured=data.is_featured,
            campaign_start_date=data.campaign_start_date,
            campaign_end_date=data.campaign_end_date,
            status=ThemeStatus.DRAFT,
            wizard_completeness={
                "step_1": True,
                "step_2": False,
                "step_3": False,
            },
        )
        
        self.db.add(theme)
        await self.db.flush()
        
        # 6. Create state history
        await self._create_state_history(
            theme_id=theme.id,
            from_status=None,
            to_status=ThemeStatus.DRAFT,
            user_id=current_user.id,
            reason="Theme created via Step 1"
        )
        
        await self.db.commit()
        await self.db.refresh(theme)
        
        return theme
    
    async def update_theme_step1(
        self,
        theme_id: int,
        data: Step1ThemeCreate,
        current_user: User
    ) -> Theme:
        """
        Step 1: Update theme draft with basic details.
        
        Business Rules:
        - Theme must exist
        - User must have edit permission
        - Theme should be DRAFT or REVIEW
        - Validate permissions based on theme type
        - Slug auto-generated if title changed
        - Validate campaign dates if CAMPAIGN theme
        - wizard_completeness["step_1"] = True
        """
        # 1. Get theme
        theme = await self._get_theme_with_permission(theme_id, current_user, "edit")
        
        # 2. Validate theme is editable
        if theme.status not in [ThemeStatus.DRAFT, ThemeStatus.REVIEW]:
            raise ValueError(
                f"Cannot edit basic details for theme with status {theme.status.value}. "
                "Unpublish first to make changes."
            )
        
        # 3. Validate permissions
        await self._validate_theme_creation_permission(data.theme_type, current_user)
        
        # 4. Auto-assign vendor_id for VENDOR_ADMIN
        vendor_id = None
        if data.theme_type == ThemeType.VENDOR:
            if current_user.user_type == "VENDOR_ADMIN":
                vendor_id = current_user.profile.vendor_id if current_user.profile else None
                if not vendor_id:
                    raise ValueError("Vendor admin must have vendor profile")
            else:
                vendor_id = data.vendor_id  # Admin explicitly sets vendor
        
        # 5. Generate unique slug if title has changed
        if theme.title != data.theme_name:
            theme.slug = await self._generate_unique_slug(data.theme_name)
        
        # 6. Validate campaign dates if CAMPAIGN theme
        if data.theme_type == ThemeType.CAMPAIGN:
            if not data.campaign_start_date or not data.campaign_end_date:
                raise ValueError("Campaign themes require start and end dates")
            if data.campaign_end_date <= data.campaign_start_date:
                raise ValueError("Campaign end date must be after start date")
        
        # 7. Update fields
        theme.title = data.theme_name
        theme.description = data.theme_description
        theme.theme_type = data.theme_type
        theme.vendor_id = vendor_id
        theme.meta_description = data.meta_description
        theme.meta_keywords = data.meta_keywords
        theme.og_title = data.og_title
        theme.og_description = data.og_description
        theme.key_features = data.key_features if data.key_features else []
        theme.is_featured = data.is_featured
        theme.campaign_start_date = data.campaign_start_date
        theme.campaign_end_date = data.campaign_end_date
        
        theme.wizard_completeness["step_1"] = True
        flag_modified(theme, "wizard_completeness")
        theme.updated_at = datetime.utcnow()
        
        await self.db.commit()
        await self.db.refresh(theme)
        
        return theme

    async def update_theme_step2(
        self,
        theme_id: int,
        data: Step2ThemeUpdate,
        current_user: User
    ) -> Theme:
        """
        Step 2: Update theme media.
        
        Business Rules:
        - Theme must exist
        - User must have edit permission
        - Theme should be DRAFT (published themes blocked from product changes)
        - wizard_completeness["step_2"] = True
        
        Args:
            theme_id: Theme ID
            data: Step 2 media data
            current_user: Authenticated user
            
        Returns:
            Updated theme instance
        """
        # 1. Get theme
        theme = await self._get_theme_with_permission(theme_id, current_user, "edit")
        
        # 2. Validate theme is editable
        if theme.status not in [ThemeStatus.DRAFT, ThemeStatus.REVIEW]:
            raise ValueError(
                f"Cannot edit media for theme with status {theme.status}. "
                "Unpublish first to make changes."
            )
        
        # 3. Update media fields
        if data.thumbnail_image_url is not None:
            theme.thumbnail_image_url = data.thumbnail_image_url
        if data.banner_image_url is not None:
            theme.banner_image_url = data.banner_image_url
        if data.og_image_url is not None:
            theme.og_image_url = data.og_image_url
        
        # 4. Mark step 2 complete if thumbnail provided
        if theme.thumbnail_image_url:
            theme.wizard_completeness["step_2"] = True
            flag_modified(theme, "wizard_completeness")  # Tell SQLAlchemy JSONB changed
        
        theme.updated_at = datetime.utcnow()
        
        await self.db.commit()
        await self.db.refresh(theme)
        
        return theme
    
    async def delete_theme_thumbnail(
        self,
        theme_id: int,
        current_user: User
    ) -> Theme:
        """
        Delete theme thumbnail image.
        
        Business Rules:
        - Theme must exist
        - User must have edit permission
        - Removes thumbnail_image_url from database
        - Also deletes from Cloudinary (if present)
        - Sets wizard_completeness["step_2"] = False (step incomplete)
        
        Args:
            theme_id: Theme ID
            current_user: Authenticated user
            
        Returns:
            Updated theme instance
        """
        # 1. Get theme with edit permission
        theme = await self._get_theme_with_permission(theme_id, current_user, "edit")
        
        # 2. If thumbnail exists, try to delete from Cloudinary
        if theme.thumbnail_image_url:
            # Extract public_id from URL if needed
            # Format: https://res.cloudinary.com/{cloud}/image/upload/{public_id}.{ext}
            try:
                from app.core.media_service import MediaUploadService
                public_id = f"biggift/themes/thumbnails/theme_{theme_id}_thumbnail"
                MediaUploadService.delete_image(public_id)
            except Exception:
                # Continue even if Cloudinary delete fails
                pass
        
        # 3. Clear thumbnail URL and mark step 2 incomplete
        theme.thumbnail_image_url = None
        theme.wizard_completeness["step_2"] = False
        flag_modified(theme, "wizard_completeness")  # Track JSONB mutation
        theme.updated_at = datetime.utcnow()
        
        await self.db.commit()
        await self.db.refresh(theme)
        
        return theme
    
    async def update_theme_step3(
        self,
        theme_id: int,
        data: Step3ProductMapping,
        current_user: User
    ) -> tuple[Theme, List[Dict]]:
        """
        Step 3: Map products to theme.
        
        Business Rules:
        - Products must exist and be PUBLISHED
        - No duplicate product IDs
        - For VENDOR themes: Products must belong to vendor OR be PUBLIC
        - Replaces existing product mappings
        - wizard_completeness["step_3"] = True
        
        Args:
            theme_id: Theme ID
            data: Step 3 product mapping data
            current_user: Authenticated user
            
        Returns:
            Tuple of (updated theme, list of mapped product details)
        """
        # 1. Get theme
        theme = await self._get_theme_with_permission(theme_id, current_user, "edit")
        
        # 2. Validate theme is editable
        if theme.status not in [ThemeStatus.DRAFT, ThemeStatus.REVIEW]:
            raise ValueError(
                f"Cannot edit products for theme with status {theme.status}. "
                "Unpublish first to make changes."
            )
        
        # 3. Validate and get products
        products = await self._validate_and_get_products(
            product_ids=data.product_ids,
            theme=theme
        )
        
        # 4. Delete existing mappings
        from sqlalchemy import delete
        await self.db.execute(
            delete(ThemeProduct).where(ThemeProduct.theme_id == theme_id)
        )
        
        # 5. Create new mappings
        product_details = []
        for idx, product in enumerate(products):
            theme_product = ThemeProduct(
                theme_id=theme.id,
                product_id=product.id,
                display_order=idx,
                added_by_user_id=current_user.id,
            )
            self.db.add(theme_product)
            
            product_details.append({
                "product_id": product.id,
                "product_name": product.name,
                "sku": product.sku,
                "base_price": product.base_price,
                "status": product.status.value,
                "display_order": idx,
            })
        
        # 6. Mark step 3 complete
        theme.wizard_completeness["step_3"] = True
        flag_modified(theme, "wizard_completeness")  # Tell SQLAlchemy JSONB changed
        theme.updated_at = datetime.utcnow()
        
        await self.db.commit()
        await self.db.refresh(theme)
        
        return theme, product_details
    
    async def get_theme_progress(
        self,
        theme_id: int,
        current_user: User
    ) -> Dict:
        """
        Get current progress of theme creation.
        
        Returns wizard_completeness and next recommended action.
        """
        theme = await self._get_theme_with_permission(theme_id, current_user, "view")
        
        # Determine next action
        if not theme.wizard_completeness.get("step_1"):
            next_action = "complete_step_1"
            current_step = 0
        elif not theme.wizard_completeness.get("step_2"):
            next_action = "complete_step_2"
            current_step = 1
        elif not theme.wizard_completeness.get("step_3"):
            next_action = "complete_step_3"
            current_step = 2
        else:
            next_action = "publish"
            current_step = 3
        
        return {
            "theme_id": theme.id,
            "title": theme.title,
            "status": theme.status.value,
            "current_step": current_step,
            "wizard_completeness": theme.wizard_completeness,
            "next_action": next_action,
        }
    
    # ========================================================================
    # HELPER METHODS
    # ========================================================================
    
    async def _validate_theme_creation_permission(
        self,
        theme_type: ThemeType,
        user: User
    ):
        """
        Validate user can create theme of specified type.
        
        Super Admin Bypass:
        - Super admins can create ANY theme type (unrestricted access)
        """
        from app.users.enums import UserType
        
        # PRIORITY 1: Super admin bypass - can create ANY theme type
        if user.is_superuser or user.user_type == UserType.SUPER_ADMIN:
            return  # Bypass all validation
        
        # PRIORITY 2: Regular users - validate based on theme type
        if theme_type in [ThemeType.PLATFORM, ThemeType.CAMPAIGN]:
            if user.user_type not in ["SUPER_ADMIN", "ADMIN"]:
                raise PermissionError(
                    "Only SUPER_ADMIN or ADMIN can create PLATFORM/CAMPAIGN themes"
                )
        elif theme_type == ThemeType.VENDOR:
            if user.user_type not in ["SUPER_ADMIN", "ADMIN", "VENDOR_ADMIN"]:
                raise PermissionError(
                    "Only admins or vendor admins can create VENDOR themes"
                )
    
    async def _generate_unique_slug(self, theme_name: str) -> str:
        """
        Generate unique URL-safe slug from theme name.
        
        Pattern: summer-essentials, summer-essentials-2, etc.
        """
        import re
        
        # Convert to lowercase, replace spaces/special chars with hyphens
        base_slug = re.sub(r'[^a-z0-9]+', '-', theme_name.lower()).strip('-')
        
        # Ensure uniqueness
        slug = base_slug
        counter = 1
        
        while True:
            stmt = select(Theme).where(Theme.slug == slug)
            result = await self.db.execute(stmt)
            existing = result.scalar_one_or_none()
            
            if not existing:
                break
            
            counter += 1
            slug = f"{base_slug}-{counter}"
        
        return slug
    
    async def _get_theme_with_permission(
        self,
        theme_id: int,
        user: User,
        action: str  # "view", "edit", "publish"
    ) -> Theme:
        """
        Get theme and validate user permission.
        
        Super Admin Bypass:
        - Super admins bypass all permission checks (unrestricted access)
        - For other users, delegates to visibility_service for permission check
        
        Raises:
            NotFoundError: If theme doesn't exist
            PermissionError: If user lacks permission
        """
        from app.users.enums import UserType
        
        stmt = select(Theme).where(Theme.id == theme_id)
        result = await self.db.execute(stmt)
        theme = result.scalar_one_or_none()
        
        if not theme:
            raise ValueError(f"Theme {theme_id} not found")
        
        # PRIORITY 1: Super admin bypass - unrestricted access to ANY theme
        if user.is_superuser or user.user_type == UserType.SUPER_ADMIN:
            return theme  # Bypass all permission checks
        
        # PRIORITY 2: Regular users - check specific permissions via visibility service
        if action == "view":
            if not self.visibility_service.can_view_theme(theme, user):
                raise PermissionError("You cannot view this theme")
        elif action == "edit":
            if not self.visibility_service.can_edit_theme(theme, user):
                raise PermissionError("You cannot edit this theme")
        elif action == "publish":
            if not self.visibility_service.can_publish_theme(theme, user):
                raise PermissionError("You cannot publish this theme")
        
        return theme
    
    async def _validate_and_get_products(
        self,
        product_ids: List[int],
        theme: Theme
    ) -> List[Product]:
        """
        Validate products are eligible for theme mapping.
        
        Rules:
        - Products must exist
        - Products must be PUBLISHED
        - For VENDOR themes: Products must belong to vendor OR be PUBLIC
        
        Returns:
            List of validated Product instances
            
        Raises:
            ValueError: If validation fails
        """
        if not product_ids:
            return []
        
        # Fetch products
        stmt = select(Product).where(Product.id.in_(product_ids))
        result = await self.db.execute(stmt)
        products = list(result.scalars().all())
        
        # Check all products found
        if len(products) != len(product_ids):
            found_ids = {p.id for p in products}
            missing_ids = set(product_ids) - found_ids
            raise ValueError(f"Products not found: {missing_ids}")
        
        # Validate all products are PUBLISHED
        non_published = [
            p for p in products if p.status != ProductStatus.PUBLISHED
        ]
        if non_published:
            names = [p.name for p in non_published]
            raise ValueError(
                f"Only PUBLISHED products can be added to themes. "
                f"The following products are not published: {', '.join(names)}"
            )
        
        # Validate vendor isolation for VENDOR themes
        if theme.theme_type == ThemeType.VENDOR and theme.vendor_id:
            invalid_products = [
                p for p in products
                if p.vendor_id != theme.vendor_id and p.product_visibility != "PUBLIC"
            ]
            if invalid_products:
                names = [p.name for p in invalid_products]
                raise ValueError(
                    f"VENDOR themes can only include vendor's own products or PUBLIC products. "
                    f"Invalid products: {', '.join(names)}"
                )
        
        return products
    
    async def _create_state_history(
        self,
        theme_id: int,
        from_status: Optional[ThemeStatus],
        to_status: ThemeStatus,
        user_id: int,
        reason: Optional[str] = None
    ):
        """Create immutable state history record."""
        history = ThemeStateHistory(
            theme_id=theme_id,
            from_status=from_status,
            to_status=to_status,
            changed_by_user_id=user_id,
            reason=reason,
        )
        self.db.add(history)
        await self.db.flush()

# ============================================================================
# PUBLIC THEME SERVICE
# ============================================================================


class ThemePublicService:
    """Service for public theme catalog operations."""

    @staticmethod
    async def get_published_themes(
        db: AsyncSession,
        params: PaginatedParams,
        theme_type: Optional[ThemeType] = None,
        current_user: Optional[User] = None,
    ) -> Dict[str, Any]:
        """
        Retrieve published themes with pagination and search.
        Enforces visibility rules based on user role (including guest).
        """
        from app.themes.visibility_service import ThemeVisibilityService
        from app.core.pagination import paginate_query

        # 1. Get base visibility query
        # For public API, if current_user is None, it defaults to public published themes
        stmt = ThemeVisibilityService.get_visible_themes_stmt(
            user=current_user,
            status_filter=ThemeStatus.PUBLISHED
        )

        # 2. Apply theme type filter if provided
        if theme_type:
            stmt = stmt.where(Theme.theme_type == theme_type)

        # 3. Paginate and Search
        # We search in title and description
        search_fields = ["title", "description"]
        
        result = await paginate_query(
            db=db,
            query=stmt,
            model=Theme,
            params=params,
            search_fields=search_fields
        )

        return result

    @staticmethod
    async def get_theme_by_slug(
        db: AsyncSession,
        slug: str,
        current_user: Optional[User] = None,
    ) -> Optional[Theme]:
        """
        Fetch a single theme by slug, enforcing visibility.
        """
        from app.themes.visibility_service import ThemeVisibilityService

        stmt = (
            select(Theme)
            .where(Theme.slug == slug)
            .options(
                selectinload(Theme.theme_products)
                .joinedload(ThemeProduct.product)
                .selectinload(Product.variants)
                .selectinload(ProductVariant.stock_record)
            )
        )
        result = await db.execute(stmt)
        theme = result.scalar_one_or_none()

        if not theme:
            return None

        # Enforce visibility
        if not ThemeVisibilityService.can_view_theme(theme, current_user):
            return None

        return theme
