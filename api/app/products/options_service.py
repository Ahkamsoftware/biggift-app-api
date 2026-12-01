"""
Product Options Service Layer

Business logic for managing dynamic product options and validation.
"""

import logging
from typing import List, Dict, Optional, Set
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status

from app.products.options_models import (
    ProductOption,
    ProductOptionValue,
    SubcategoryOption,
)
from app.products.models import Subcategory
from app.products.options_schemas import (
    ProductOptionCreate,
    ProductOptionValueCreate,
    SubcategoryOptionCreate,
    SubcategoryOptionsResponse,
    OptionWithValues,
    OptionValueSimple,
)

logger = logging.getLogger(__name__)


class ProductOptionsService:
    """
    Service for managing product options system.
    
    Responsibilities:
    - CRUD operations on ProductOption, ProductOptionValue, SubcategoryOption
    - Validation of variant attributes against subcategory options
    - Public API for fetching available options
    """
    
    # ========================================================================
    # ProductOption Management (Admin)
    # ========================================================================
    
    @staticmethod
    async def create_option(
        db: AsyncSession, option_data: ProductOptionCreate
    ) -> ProductOption:
        """
        Create a new product option (e.g., Size, Color).
        
        Args:
            db: Database session
            option_data: Option creation data
            
        Returns:
            Created ProductOption instance
            
        Raises:
            HTTPException(400): If option name already exists
        """
        # Check if option with same name exists
        result = await db.execute(
            select(ProductOption).where(ProductOption.name == option_data.name)
        )
        existing = result.scalar_one_or_none()
        
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Option with name '{option_data.name}' already exists"
            )
        
        option = ProductOption(
            name=option_data.name,
            display_order=option_data.display_order
        )
        
        db.add(option)
        await db.commit()
        
        # Eagerly load values relationship to avoid lazy loading issues
        result = await db.execute(
            select(ProductOption)
            .where(ProductOption.id == option.id)
            .options(selectinload(ProductOption.values))
        )
        option = result.scalar_one()
        
        logger.info(f"Created product option: {option.name} (id={option.id})")
        return option
    
    @staticmethod
    async def get_all_options(db: AsyncSession) -> List[ProductOption]:
        """
        Get all product options with their values.
        
        Args:
            db: Database session
            
        Returns:
            List of ProductOption instances with values loaded
        """
        result = await db.execute(
            select(ProductOption)
            .options(selectinload(ProductOption.values))
            .order_by(ProductOption.display_order, ProductOption.name)
        )
        return list(result.scalars().all())
    
    @staticmethod
    async def get_option_by_id(
        db: AsyncSession, option_id: int
    ) -> Optional[ProductOption]:
        """Get option by ID with values loaded"""
        result = await db.execute(
            select(ProductOption)
            .where(ProductOption.id == option_id)
            .options(selectinload(ProductOption.values))
        )
        return result.scalar_one_or_none()
    
    @staticmethod
    async def delete_option(db: AsyncSession, option_id: int) -> bool:
        """
        Delete a product option.
        
        Note: This will also remove all SubcategoryOption links due to cascade.
        
        Args:
            db: Database session
            option_id: ID of option to delete
            
        Returns:
            True if deleted, False if not found
        """
        option = await ProductOptionsService.get_option_by_id(db, option_id)
        
        if not option:
            return False
        
        await db.delete(option)
        await db.commit()
        
        logger.info(f"Deleted product option: {option.name} (id={option_id})")
        return True
    
    # ========================================================================
    # ProductOptionValue Management (Admin)
    # ========================================================================
    
    @staticmethod
    async def add_option_value(
        db: AsyncSession, option_id: int, value_data: ProductOptionValueCreate
    ) -> ProductOptionValue:
        """
        Add a new value to an existing option.
        
        Args:
            db: Database session
            option_id: ID of the parent option
            value_data: Value creation data
            
        Returns:
            Created ProductOptionValue instance
            
        Raises:
            HTTPException(404): If option not found
            HTTPException(400): If value already exists for this option
        """
        # Verify option exists
        option = await ProductOptionsService.get_option_by_id(db, option_id)
        if not option:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Option with id {option_id} not found"
            )
        
        # Check if value already exists
        result = await db.execute(
            select(ProductOptionValue).where(
                ProductOptionValue.option_id == option_id,
                ProductOptionValue.value == value_data.value
            )
        )
        existing = result.scalar_one_or_none()
        
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Value '{value_data.value}' already exists for option '{option.name}'"
            )
        
        option_value = ProductOptionValue(
            option_id=option_id,
            value=value_data.value,
            display_order=value_data.display_order
        )
        
        db.add(option_value)
        await db.commit()
        await db.refresh(option_value)
        
        logger.info(f"Added value '{value_data.value}' to option '{option.name}'")
        return option_value
    
    @staticmethod
    async def bulk_add_option_values(
        db: AsyncSession, option_id: int, values: List[str]
    ) -> List[ProductOptionValue]:
        """
        Bulk add multiple values to an option.
        
        Args:
            db: Database session
            option_id: ID of the parent option
            values: List of value strings
            
        Returns:
            List of created ProductOptionValue instances
        """
        # Verify option exists
        option = await ProductOptionsService.get_option_by_id(db, option_id)
        if not option:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Option with id {option_id} not found"
            )
        
        # Get existing values
        result = await db.execute(
            select(ProductOptionValue.value).where(
                ProductOptionValue.option_id == option_id
            )
        )
        existing_values = set(result.scalars().all())
        
        # Filter out duplicates
        unique_values = [v for v in values if v not in existing_values]
        
        if not unique_values:
            return []
        
        # Create new values
        option_values = [
            ProductOptionValue(
                option_id=option_id,
                value=value,
                display_order=idx
            )
            for idx, value in enumerate(unique_values)
        ]
        
        db.add_all(option_values)
        await db.commit()
        
        for ov in option_values:
            await db.refresh(ov)
        
        logger.info(f"Bulk added {len(option_values)} values to option '{option.name}'")
        return option_values
    
    @staticmethod
    async def delete_option_value(db: AsyncSession, value_id: int) -> bool:
        """Delete an option value"""
        result = await db.execute(
            select(ProductOptionValue).where(ProductOptionValue.id == value_id)
        )
        value = result.scalar_one_or_none()
        
        if not value:
            return False
        
        await db.delete(value)
        await db.commit()
        
        logger.info(f"Deleted option value: {value.value} (id={value_id})")
        return True
    
    # ========================================================================
    # SubcategoryOption Management (Admin)
    # ========================================================================
    
    @staticmethod
    async def attach_option_to_subcategory(
        db: AsyncSession, subcategory_id: int, option_data: SubcategoryOptionCreate
    ) -> SubcategoryOption:
        """
        Attach an option to a subcategory.
        
        Args:
            db: Database session
            subcategory_id: ID of the subcategory
            option_data: Configuration for the option attachment
            
        Returns:
            Created SubcategoryOption instance
            
        Raises:
            HTTPException(404): If subcategory or option not found
            HTTPException(400): If option already attached
        """
        # Verify subcategory exists
        result = await db.execute(
            select(Subcategory).where(Subcategory.id == subcategory_id)
        )
        subcategory = result.scalar_one_or_none()
        
        if not subcategory:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Subcategory with id {subcategory_id} not found"
            )
        
        # Verify option exists
        option = await ProductOptionsService.get_option_by_id(db, option_data.option_id)
        if not option:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Option with id {option_data.option_id} not found"
            )
        
        # Check if already attached
        result = await db.execute(
            select(SubcategoryOption).where(
                SubcategoryOption.subcategory_id == subcategory_id,
                SubcategoryOption.option_id == option_data.option_id
            )
        )
        existing = result.scalar_one_or_none()
        
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Option '{option.name}' is already attached to subcategory '{subcategory.name}'"
            )
        
        subcategory_option = SubcategoryOption(
            subcategory_id=subcategory_id,
            option_id=option_data.option_id,
            is_required=option_data.is_required,
            display_order=option_data.display_order
        )
        
        db.add(subcategory_option)
        await db.commit()
        
        # Eagerly load relationships to avoid lazy loading issues
        result = await db.execute(
            select(SubcategoryOption)
            .where(SubcategoryOption.id == subcategory_option.id)
            .options(
                selectinload(SubcategoryOption.option).selectinload(ProductOption.values)
            )
        )
        subcategory_option = result.scalar_one()
        
        logger.info(
            f"Attached option '{option.name}' to subcategory '{subcategory.name}' "
            f"(required={option_data.is_required})"
        )
        return subcategory_option
    
    @staticmethod
    async def detach_option_from_subcategory(
        db: AsyncSession, subcategory_id: int, option_id: int
    ) -> bool:
        """
        Remove an option from a subcategory.
        
        Args:
            db: Database session
            subcategory_id: ID of the subcategory
            option_id: ID of the option to remove
            
        Returns:
            True if removed, False if not found
        """
        result = await db.execute(
            select(SubcategoryOption).where(
                SubcategoryOption.subcategory_id == subcategory_id,
                SubcategoryOption.option_id == option_id
            )
        )
        subcategory_option = result.scalar_one_or_none()
        
        if not subcategory_option:
            return False
        
        await db.delete(subcategory_option)
        await db.commit()
        
        logger.info(
            f"Detached option (id={option_id}) from subcategory (id={subcategory_id})"
        )
        return True
    
    @staticmethod
    async def get_subcategory_options(
        db: AsyncSession, subcategory_id: int
    ) -> List[SubcategoryOption]:
        """
        Get all options configured for a subcategory.
        
        Args:
            db: Database session
            subcategory_id: ID of the subcategory
            
        Returns:
            List of SubcategoryOption instances with option and values loaded
        """
        result = await db.execute(
            select(SubcategoryOption)
            .where(SubcategoryOption.subcategory_id == subcategory_id)
            .options(
                selectinload(SubcategoryOption.option).selectinload(ProductOption.values)
            )
            .order_by(SubcategoryOption.display_order)
        )
        return list(result.scalars().all())
    
    # ========================================================================
    # Public API (for vendors/frontend)
    # ========================================================================
    
    @staticmethod
    async def get_subcategory_options_public(
        db: AsyncSession, subcategory_id: int
    ) -> SubcategoryOptionsResponse:
        """
        Get available options for a subcategory (public API).
        
        This is used by frontend to render dynamic option dropdowns
        when creating/editing products.
        
        Args:
            db: Database session
            subcategory_id: ID of the subcategory
            
        Returns:
            SubcategoryOptionsResponse with formatted options
            
        Raises:
            HTTPException(404): If subcategory not found
        """
        # Get subcategory
        result = await db.execute(
            select(Subcategory).where(Subcategory.id == subcategory_id)
        )
        subcategory = result.scalar_one_or_none()
        
        if not subcategory:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Subcategory with id {subcategory_id} not found"
            )
        
        # Get options
        subcategory_options = await ProductOptionsService.get_subcategory_options(
            db, subcategory_id
        )
        
        # Format response
        options_list = [
            OptionWithValues(
                option_id=so.option.id,
                name=so.option.name,
                is_required=so.is_required,
                values=[
                    OptionValueSimple(id=v.id, value=v.value)
                    for v in sorted(so.option.values, key=lambda x: x.display_order)
                ]
            )
            for so in subcategory_options
        ]
        
        return SubcategoryOptionsResponse(
            subcategory_id=subcategory_id,
            subcategory_name=subcategory.name,
            options=options_list
        )
    
    # ========================================================================
    # Validation Logic
    # ========================================================================
    
    @staticmethod
    async def validate_variant_attributes(
        db: AsyncSession, subcategory_id: int, variant_attributes: Dict[str, str]
    ) -> None:
        """
        Validate variant attributes against subcategory's configured options.
        
        Validation rules:
        1. All required options must be present
        2. All attribute keys must be valid option names
        3. All attribute values must exist in ProductOptionValue
        
        Args:
            db: Database session
            subcategory_id: ID of the product's subcategory
            variant_attributes: Dictionary of option_name -> value (e.g., {"Size": "M", "Color": "Blue"})
            
        Raises:
            HTTPException(400): If validation fails
        """
        # Get configured options for this subcategory
        subcategory_options = await ProductOptionsService.get_subcategory_options(
            db, subcategory_id
        )
        
        if not subcategory_options:
            # No options configured, skip validation
            return
        
        # Build validation data structures
        allowed_options: Dict[str, ProductOption] = {}  # name -> ProductOption
        required_options: Set[str] = set()
        option_values_map: Dict[str, Set[str]] = {}  # option_name -> set of valid values
        
        for so in subcategory_options:
            option_name = so.option.name
            allowed_options[option_name] = so.option
            
            if so.is_required:
                required_options.add(option_name)
            
            # Collect valid values
            option_values_map[option_name] = {v.value for v in so.option.values}
        
        # Validate: Check all required options are present
        missing_required = required_options - set(variant_attributes.keys())
        if missing_required:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Missing required options: {', '.join(sorted(missing_required))}"
            )
        
        # Validate: Check all provided attribute keys are allowed
        invalid_keys = set(variant_attributes.keys()) - set(allowed_options.keys())
        if invalid_keys:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Invalid option names: {', '.join(sorted(invalid_keys))}. "
                    f"Allowed options: {', '.join(sorted(allowed_options.keys()))}"
                )
            )
        
        # Validate: Check all values are valid for their respective options
        invalid_values = []
        for option_name, value in variant_attributes.items():
            valid_values = option_values_map[option_name]
            if value not in valid_values:
                invalid_values.append(
                    f"{option_name}='{value}' (valid: {', '.join(sorted(valid_values))})"
                )
        
        if invalid_values:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid option values: {'; '.join(invalid_values)}"
            )
        
        logger.debug(
            f"Validated variant attributes for subcategory {subcategory_id}: {variant_attributes}"
        )
