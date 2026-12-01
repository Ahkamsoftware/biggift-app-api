from pydantic import BaseModel, Field
from typing import Dict, Any

class ContentMetrics(BaseModel):
    """Aggregate metrics for a specific content module."""
    total_posts: int = Field(0, description="Total number of items (excluding deleted)")
    published: int = Field(0, description="Number of items with 'published' status")
    drafts: int = Field(0, description="Number of items with 'draft' status")
    total_views: int | None = Field(None, description="Sum of views for blogs/casestudies")
    total_downloads: int | None = Field(None, description="Sum of downloads for catalogue")

class MetricsResponse(BaseModel):
    """Standardized metrics API response."""
    tab: str = Field(..., description="The module tab (blogs, case_studies, catalogue)")
    metrics: ContentMetrics
