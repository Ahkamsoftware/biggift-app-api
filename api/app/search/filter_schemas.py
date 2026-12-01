"""
Filter Schemas

Pydantic models for search filtering, sorting, and pagination.
"""

from enum import Enum
from typing import Any, List, Optional, Dict
from datetime import datetime
from pydantic import BaseModel, Field, validator


class FilterOperator(str, Enum):
    """Supported filter operators"""

    EQ = "eq"  # Equal
    IN = "in"  # In list
    RANGE = "range"  # Between min and max
    CONTAINS = "contains"  # String contains (case-insensitive)
    GT = "gt"  # Greater than
    LT = "lt"  # Less than
    GTE = "gte"  # Greater than or equal
    LTE = "lte"  # Less than or equal


class SortDirection(str, Enum):
    """Sort direction"""

    ASC = "asc"
    DESC = "desc"


class FilterCriteria(BaseModel):
    """
    Individual filter condition.

    Examples:
        - {"field": "status", "operator": "eq", "value": "PUBLISHED"}
        - {"field": "price", "operator": "range", "value": {"min": 100, "max": 500}}
        - {"field": "category", "operator": "in", "value": ["electronics", "gadgets"]}
    """

    field: str = Field(..., description="Field name to filter on")
    operator: FilterOperator = Field(..., description="Filter operator")
    value: Any = Field(..., description="Filter value (type depends on operator)")

    @validator("value")
    def validate_value(cls, v, values):
        """Validate value based on operator"""
        operator = values.get("operator")

        if operator == FilterOperator.RANGE:
            if not isinstance(v, dict) or "min" not in v or "max" not in v:
                raise ValueError(
                    "RANGE operator requires dict with 'min' and 'max' keys"
                )

        elif operator == FilterOperator.IN:
            if not isinstance(v, list):
                raise ValueError("IN operator requires list value")

        return v


class SortCriteria(BaseModel):
    """Sorting criteria"""

    field: str = Field(..., description="Field name to sort by")
    direction: SortDirection = Field(
        default=SortDirection.DESC, description="Sort direction"
    )


class PaginationParams(BaseModel):
    """Pagination parameters (offset-based)"""

    page: int = Field(default=1, ge=1, description="Page number (1-indexed)")
    page_size: int = Field(
        default=20, ge=1, le=100, description="Items per page (max 100)"
    )

    @property
    def offset(self) -> int:
        """Calculate offset for SQL query"""
        return (self.page - 1) * self.page_size

    @property
    def limit(self) -> int:
        """Limit for SQL query"""
        return self.page_size


class CursorPaginationParams(BaseModel):
    """Cursor-based pagination (for large datasets)"""

    cursor: Optional[str] = Field(default=None, description="Cursor from previous page")
    page_size: int = Field(
        default=20, ge=1, le=100, description="Items per page (max 100)"
    )


class FilterRequest(BaseModel):
    """
    Complete filter request.

    Example:
        {
            "filters": [
                {"field": "status", "operator": "eq", "value": "PUBLISHED"},
                {"field": "price", "operator": "range", "value": {"min": 100, "max": 500}}
            ],
            "sort": {"field": "created_at", "direction": "desc"},
            "pagination": {"page": 1, "page_size": 20}
        }
    """

    filters: List[FilterCriteria] = Field(
        default_factory=list, description="List of filter conditions"
    )
    sort: Optional[SortCriteria] = Field(
        default=None, description="Sort criteria (uses domain default if not provided)"
    )
    pagination: PaginationParams = Field(
        default_factory=PaginationParams, description="Pagination parameters"
    )
    search_query: Optional[str] = Field(
        default=None, description="Full-text search query"
    )


class FilterMetadata(BaseModel):
    """Metadata about filter results"""

    total_count: int = Field(..., description="Total number of results")
    page: int = Field(..., description="Current page number")
    page_size: int = Field(..., description="Items per page")
    total_pages: int = Field(..., description="Total number of pages")
    has_next: bool = Field(..., description="Whether there are more pages")
    has_previous: bool = Field(..., description="Whether there are previous pages")
    as_of: datetime = Field(..., description="Timestamp of data freshness")
    is_realtime: bool = Field(
        default=True, description="Whether data is real-time or cached"
    )
    cache_ttl: Optional[int] = Field(
        default=None, description="Cache TTL in seconds (if cached)"
    )


class FilterResponse(BaseModel):
    """
    Standardized filter response.

    Generic type T represents the result item type.
    """

    data: List[Any] = Field(..., description="Result items")
    meta: FilterMetadata = Field(..., description="Response metadata")


class AvailableFilter(BaseModel):
    """Available filter for a field"""

    field: str = Field(..., description="Field name")
    operators: List[FilterOperator] = Field(..., description="Supported operators")
    field_type: str = Field(..., description="Field data type")
    description: Optional[str] = Field(None, description="Field description")


class DomainFiltersResponse(BaseModel):
    """Available filters for a domain"""

    domain: str = Field(..., description="Domain name")
    filterable_fields: List[AvailableFilter] = Field(
        ..., description="Available filters"
    )
    sortable_fields: List[str] = Field(..., description="Sortable fields")
    searchable_fields: List[str] = Field(..., description="Full-text searchable fields")
    default_sort: str = Field(..., description="Default sort field")
