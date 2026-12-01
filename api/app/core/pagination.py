import math
from typing import Any, Dict, Generic, List, Optional, TypeVar, Type
from pydantic import BaseModel, Field
from sqlalchemy import select, func, or_, desc, asc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import Select
from sqlalchemy.orm import Session, Query

T = TypeVar("T")


class PaginationMeta(BaseModel):
    total_count: int
    total_pages: int
    current_page: int
    page_size: int


class PaginatedResponse(BaseModel, Generic[T]):
    data: List[T]
    meta: PaginationMeta


class PaginatedParams(BaseModel):
    page: int = Field(1, ge=1)
    page_size: int = Field(20, ge=1, le=100)
    search: Optional[str] = None
    sort_by: Optional[str] = None
    sort_order: str = Field("desc", pattern="^(asc|desc)$")
    # filters: Optional[Dict[str, Any]] = None


async def paginate_query(
    db: AsyncSession,
    query: Select,
    model: Type[Any],
    params: PaginatedParams,
    search_fields: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """
    Applies pagination, searching, sorting, and filtering to an ASYNC SQLAlchemy query.
    """
    # 1. Apply Search
    if params.search and search_fields:
        search_filters = [
            getattr(model, field).ilike(f"%{params.search}%")
            for field in search_fields
            if hasattr(model, field)
        ]
        if search_filters:
            query = query.where(or_(*search_filters))

    # 2. Apply Filters
    # if params.filters:
    #     for field, value in params.filters.items():
    #         if hasattr(model, field) and value is not None:
    #             query = query.where(getattr(model, field) == value)

    # 3. Get Total Count
    count_query = select(func.count()).select_from(query.subquery())
    result = await db.execute(count_query)
    total_count = result.scalar() or 0

    # 4. Apply Sorting
    if params.sort_by and hasattr(model, params.sort_by):
        sort_attr = getattr(model, params.sort_by)
        if params.sort_order == "desc":
            query = query.order_by(desc(sort_attr))
        else:
            query = query.order_by(asc(sort_attr))
    else:
        if hasattr(model, "created_at"):
            query = query.order_by(desc(model.created_at))

    # 5. Apply Pagination
    offset = (params.page - 1) * params.page_size
    query = query.offset(offset).limit(params.page_size)

    # 6. Execute Query
    result = await db.execute(query)
    items = result.scalars().all()

    total_pages = math.ceil(total_count / params.page_size) if total_count > 0 else 0
    data_list = list(items)

    return {
        "items": data_list,  # Legacy matching
        "data": data_list,
        "total": total_count,  # Legacy matching
        "meta": {
            "total_count": total_count,
            "total_pages": total_pages,
            "current_page": params.page,
            "page_size": params.page_size,
        },
    }


def paginate_query_sync(
    db: Session,
    query: Query,
    model: Type[Any],
    params: PaginatedParams,
    search_fields: Optional[List[str]] = None,
) -> Dict[str, Any]:
    """
    Applies pagination, searching, sorting, and filtering to a SYNC SQLAlchemy query.
    """
    # 1. Apply Search
    if params.search and search_fields:
        search_filters = [
            getattr(model, field).ilike(f"%{params.search}%")
            for field in search_fields
            if hasattr(model, field)
        ]
        if search_filters:
            query = query.filter(or_(*search_filters))

    # # 2. Apply Filters
    # if params.filters:
    #     for field, value in params.filters.items():
    #         if hasattr(model, field) and value is not None:
    #             query = query.filter(getattr(model, field) == value)

    # 3. Get Total Count
    total_count = query.count()

    # 4. Apply Sorting
    if params.sort_by and hasattr(model, params.sort_by):
        sort_attr = getattr(model, params.sort_by)
        if params.sort_order == "desc":
            query = query.order_by(desc(sort_attr))
        else:
            query = query.order_by(asc(sort_attr))
    else:
        if hasattr(model, "created_at"):
            query = query.order_by(desc(model.created_at))

    # 5. Apply Pagination
    offset = (params.page - 1) * params.page_size
    query = query.offset(offset).limit(params.page_size)

    # 6. Execute Query
    items = query.all()

    total_pages = math.ceil(total_count / params.page_size) if total_count > 0 else 0
    data_list = list(items)

    return {
        "items": data_list,
        "data": data_list,
        "total": total_count,
        "meta": {
            "total_count": total_count,
            "total_pages": total_pages,
            "current_page": params.page,
            "page_size": params.page_size,
        },
    }
