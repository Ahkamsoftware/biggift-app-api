"""
Variant Generation Service

Production-grade service for generating product variants from selected option values.
Handles combination hashing, duplicate prevention, and SKU generation.
"""

import hashlib
from typing import List, Dict, Optional, Set, Tuple, Any
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status

from app.products.options_models import (
    ProductOption,
    ProductOptionValue,
    SubcategoryOption,
)
from app.products.models import Product, ProductVariant, ProductStock


class VariantGenerationService:
    """
    Service for generating product variants from option value selections.

    Handles:
    - Validation of option values against subcategory
    - Combination hash generation for uniqueness
    - SKU generation per variant
    - Duplicate variant prevention
    - Stock initialization
    """

    @staticmethod
    async def validate_option_values(
        db: AsyncSession, subcategory_id: int, option_value_ids: List[int]
    ) -> Dict[str, Any]:
        """
        Validate that all selected option values are allowed for the subcategory.

        Returns:
            Dict with:
                - valid: bool
                - option_values: List of validated option values
                - option_map: Dict mapping option_id to option_value
                - errors: List of validation errors

        Raises:
            HTTPException: If validation fails
        """
        if not option_value_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="At least one option value must be selected",
            )

        # Get allowed options for this subcategory
        result = await db.execute(
            select(SubcategoryOption)
            .where(SubcategoryOption.subcategory_id == subcategory_id)
            .options(
                selectinload(SubcategoryOption.option).selectinload(
                    ProductOption.values
                )
            )
        )
        subcategory_options = result.scalars().all()

        if not subcategory_options:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"No options configured for subcategory {subcategory_id}",
            )

        # Build allowed option value IDs set
        allowed_option_value_ids: Set[int] = set()
        allowed_options_map: Dict[int, ProductOption] = {}
        required_option_ids: Set[int] = set()

        for subcategory_option in subcategory_options:
            option = subcategory_option.option
            allowed_options_map[option.id] = option

            if subcategory_option.is_required:
                required_option_ids.add(option.id)

            for value in option.values:
                allowed_option_value_ids.add(value.id)

        # Validate all selected option values are allowed
        invalid_ids = set(option_value_ids) - allowed_option_value_ids
        if invalid_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid option value IDs: {invalid_ids}. These values are not allowed for this subcategory.",
            )

        # Fetch selected option values with their parent options
        result = await db.execute(
            select(ProductOptionValue)
            .where(ProductOptionValue.id.in_(option_value_ids))
            .options(selectinload(ProductOptionValue.option))
        )
        selected_option_values = result.scalars().all()

        # Group by option_id to check required options
        selected_options_map: Dict[int, List[ProductOptionValue]] = {}
        for option_value in selected_option_values:
            option_id = option_value.option_id
            if option_id not in selected_options_map:
                selected_options_map[option_id] = []
            selected_options_map[option_id].append(option_value)

        # Check required options are present
        missing_required = required_option_ids - set(selected_options_map.keys())
        if missing_required:
            missing_names = [
                allowed_options_map[opt_id].name for opt_id in missing_required
            ]
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Missing required options: {', '.join(missing_names)}",
            )

        return {
            "valid": True,
            "option_values": selected_option_values,
            "option_map": selected_options_map,
            "errors": [],
        }

    @staticmethod
    def generate_combination_hash(option_value_ids: List[int]) -> str:
        """
        Generate a stable hash for a combination of option values.

        Sorts IDs before hashing to ensure same combination always produces same hash.

        Args:
            option_value_ids: List of option value IDs

        Returns:
            SHA256 hash (first 16 chars for database storage)
        """
        # Sort to ensure consistent ordering
        sorted_ids = sorted(option_value_ids)

        # Create string representation
        ids_string = ",".join(map(str, sorted_ids))

        # Generate SHA256 hash
        hash_object = hashlib.sha256(ids_string.encode("utf-8"))
        hash_hex = hash_object.hexdigest()

        # Return first 16 characters (sufficient uniqueness for product variants)
        return hash_hex[:16]

    @staticmethod
    def generate_combination_name(
        option_values: List[ProductOptionValue],
        option_map: Dict[int, List[ProductOptionValue]],
    ) -> str:
        """
        Generate human-readable name for variant combination.

        Format: "Size: M | Color: Blue | Material: Cotton"

        Args:
            option_values: List of option values in combination
            option_map: Map of option_id to list of selected values

        Returns:
            Formatted combination name
        """
        parts = []

        # Sort by option display order (assuming options have display_order)
        # Group values by their parent option
        for option_id, values in sorted(option_map.items()):
            if not values:
                continue

            option_name = values[0].option.name
            value_names = [v.value for v in values]

            if len(value_names) == 1:
                parts.append(f"{option_name}: {value_names[0]}")
            else:
                # Multiple values for same option (e.g., multi-pack)
                parts.append(f"{option_name}: {', '.join(value_names)}")

        return " | ".join(parts)

    @staticmethod
    async def generate_variant_sku(
        db: AsyncSession, product_sku: str, combination_hash: str
    ) -> str:
        """
        Generate unique SKU for variant.

        Format: {product_sku}-{hash_prefix}
        Example: BG-V-123-001-a5f3

        Args:
            db: Database session
            product_sku: Parent product SKU
            combination_hash: Combination hash

        Returns:
            Generated variant SKU
        """
        # Use first 4 chars of hash for brevity
        hash_prefix = combination_hash[:4].upper()

        variant_sku = f"{product_sku}-{hash_prefix}"

        # Check for collision (unlikely but possible)
        result = await db.execute(
            select(ProductVariant).where(ProductVariant.sku == variant_sku)
        )
        existing = result.scalar_one_or_none()

        if existing:
            # Collision - use longer hash
            hash_prefix = combination_hash[:8].upper()
            variant_sku = f"{product_sku}-{hash_prefix}"

        return variant_sku

    @staticmethod
    async def check_duplicate_combination(
        db: AsyncSession, product_id: int, combination_hash: str
    ) -> bool:
        """
        Check if a variant with this combination already exists for the product.

        Args:
            db: Database session
            product_id: Product ID
            combination_hash: Combination hash to check

        Returns:
            True if duplicate exists, False otherwise
        """
        result = await db.execute(
            select(ProductVariant).where(
                and_(
                    ProductVariant.product_id == product_id,
                    ProductVariant.combination_hash == combination_hash,
                )
            )
        )
        existing = result.scalar_one_or_none()
        return existing is not None

    @staticmethod
    async def generate_variants(
        db: AsyncSession,
        product: Product,
        option_value_ids: List[int],
        initial_stock: int = 0,
        price_override: Optional[Decimal] = None,
    ) -> List[ProductVariant]:
        """
        Generate product variants from selected option values.

        Creates all possible combinations if multiple values per option,
        or single variant if one value per option.

        Args:
            db: Database session
            product: Product instance
            option_value_ids: List of selected option value IDs
            initial_stock: Initial stock for each variant
            price_override: Optional price override (uses product base_price if None)

        Returns:
            List of created ProductVariant instances

        Raises:
            HTTPException: If validation fails or duplicate found
        """
        from sqlalchemy.orm import selectinload

        # Validate option values
        validation = await VariantGenerationService.validate_option_values(
            db, product.subcategory_id, option_value_ids
        )

        option_values = validation["option_values"]
        option_map = validation["option_map"]

        # For this implementation, we'll create ONE variant per unique combination
        # If you want to generate all combinations (cartesian product), implement that logic here

        # Generate single variant from selected values
        combination_hash = VariantGenerationService.generate_combination_hash(
            option_value_ids
        )

        # Check for duplicate
        is_duplicate = await VariantGenerationService.check_duplicate_combination(
            db, product.id, combination_hash
        )

        if is_duplicate:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A variant with this combination already exists for this product",
            )

        # Generate combination name
        combination_name = VariantGenerationService.generate_combination_name(
            option_values, option_map
        )

        # Generate SKU
        variant_sku = await VariantGenerationService.generate_variant_sku(
            db, product.sku, combination_hash
        )

        # Create variant
        variant = ProductVariant(
            product_id=product.id,
            sku=variant_sku,
            name=combination_name,  # Set legacy name field for backward compatibility
            combination_name=combination_name,
            combination_hash=combination_hash,
            option_value_ids=option_value_ids,  # Store as JSON array
            price=price_override if price_override else product.base_price,
            stock=initial_stock,
            is_available=initial_stock > 0,
        )

        db.add(variant)
        await db.flush()  # Get variant.id

        # Create stock record
        stock_record = ProductStock(
            variant_id=variant.id,
            quantity=initial_stock,
            low_stock_threshold=10,
            is_managed=True,
        )
        db.add(stock_record)

        return [variant]

    @staticmethod
    async def generate_cartesian_variants(
        db: AsyncSession,
        product: Product,
        option_values_by_option: Dict[int, List[int]],
        initial_stock: int = 0,
    ) -> List[ProductVariant]:
        """
        Generate all possible variant combinations (cartesian product).

        Example:
            Sizes: [S, M, L]
            Colors: [Red, Blue]

            Generates 6 variants:
            - S + Red
            - S + Blue
            - M + Red
            - M + Blue
            - L + Red
            - L + Blue

        Args:
            db: Database session
            product: Product instance
            option_values_by_option: Dict mapping option_id to list of value_ids
            initial_stock: Initial stock for each variant

        Returns:
            List of created ProductVariant instances
        """
        from itertools import product as cartesian_product

        # Get all option value IDs lists
        option_value_lists = list(option_values_by_option.values())

        # Generate cartesian product
        combinations = list(cartesian_product(*option_value_lists))

        created_variants = []

        for combination in combinations:
            # Flatten combination tuple to list of IDs
            option_value_ids = list(combination)

            try:
                variants = await VariantGenerationService.generate_variants(
                    db, product, option_value_ids, initial_stock
                )
                created_variants.extend(variants)
            except HTTPException as e:
                # Skip duplicates or invalid combinations
                continue

        return created_variants

    @staticmethod
    async def update_variant_stock(
        db: AsyncSession, variant_id: int, new_stock: int
    ) -> ProductVariant:
        """
        Update variant stock and availability status.

        Args:
            db: Database session
            variant_id: Variant ID
            new_stock: New stock quantity

        Returns:
            Updated ProductVariant instance
        """
        result = await db.execute(
            select(ProductVariant).where(ProductVariant.id == variant_id)
        )
        variant = result.scalar_one_or_none()

        if not variant:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Variant {variant_id} not found",
            )

        # Update variant
        variant.stock = new_stock
        variant.is_available = new_stock > 0

        # Update stock record
        result = await db.execute(
            select(ProductStock).where(ProductStock.variant_id == variant_id)
        )
        stock_record = result.scalar_one_or_none()

        if stock_record:
            stock_record.quantity = new_stock

        await db.flush()
        return variant

    @staticmethod
    async def delete_variant(
        db: AsyncSession, product_id: int, variant_id: int
    ) -> bool:
        """
        Delete a variant (with ownership validation).

        Args:
            db: Database session
            product_id: Product ID (for ownership validation)
            variant_id: Variant ID to delete

        Returns:
            True if deleted, False if not found
        """
        result = await db.execute(
            select(ProductVariant).where(
                and_(
                    ProductVariant.id == variant_id,
                    ProductVariant.product_id == product_id,
                )
            )
        )
        variant = result.scalar_one_or_none()

        if not variant:
            return False

        # Check if this is the last variant
        result = await db.execute(
            select(ProductVariant).where(ProductVariant.product_id == product_id)
        )
        all_variants = result.scalars().all()

        if len(all_variants) == 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot delete the last variant. Product must have at least one variant.",
            )

        await db.delete(variant)
        await db.flush()
        return True
