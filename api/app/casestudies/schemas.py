from datetime import datetime
from typing import Optional, List, Dict, Any, Union
from pydantic import BaseModel, Field, ConfigDict, computed_field, field_validator

from app.casestudies.enums import CaseStudyStatus
from app.casestudies.utils import parse_highlights
from app.core.pagination import PaginatedResponse


class CaseStudyBase(BaseModel):
    """
    Case Study Base Schema
    ======================
    Aligned with UI for strict structure.
    """
    title: str = Field(..., max_length=255, description="Case study title")
    slug: Optional[str] = Field(None, max_length=255, description="SEO-friendly slug")
    status: CaseStudyStatus = Field(CaseStudyStatus.DRAFT, description="Enum: draft, published, archived")
    is_featured: bool = Field(False, description="Whether to highlight in featured lists")
    
    # Client Info
    client_name: str = Field(..., max_length=255, description="Client's company name")
    industry: str = Field(..., max_length=100, description="Client's industry sector")
    employee_count: Optional[int] = Field(None, ge=0, description="Approx number of employees")
    position: Optional[str] = Field(None, max_length=100, description="Contact person's role (e.g., CTO)")
    author_name: Optional[str] = Field(None, max_length=255, description="Case study author (internal)")
    
    # Overview
    duration: Optional[str] = Field(None, max_length=100, description="Project timeline (e.g., '3 months')")
    budget: Optional[float] = Field(None, ge=0, description="Investment value")
    published_at: Optional[datetime] = Field(None, description="Official publication timestamp")
    
    # Core Content (Structured fields)
    challenge: str = Field(..., description="The problem statement")
    solution: str = Field(..., description="The implementation/approach")
    result: str = Field(..., description="The outcome and value delivered")
    implementation_process: Optional[str] = Field(None, description="Optional: Detailed step-by-step process")
    implementation_details: Optional[str] = Field(None, description="Optional: Tech stack or technical specifics")
    
    # Highlights (Can be string from textarea or list of strings)
    # We will normalize this before storage in the service layer using parse_highlights utility
    # but we store it as a list in the validated model.
    highlights: Union[str, List[str]] = Field(default_factory=list, description="Max 4 bullet points")
    
    # SEO
    meta_description: Optional[str] = Field(None, max_length=500, description="SEO meta description snippet")

    @field_validator("highlights")
    @classmethod
    def validate_and_parse_highlights(cls, v: Union[str, List[str]]) -> List[str]:
        # Reuse utility for consistent parsing
        parsed = parse_highlights(v)
        if len(parsed) > 4:
            # We strictly enforce limit of 4
            return parsed[:4]
        return parsed


class CaseStudyCreate(CaseStudyBase):
    """Schema for creation. Slug is optional as it can be auto-generated."""
    pass


class CaseStudyUpdate(BaseModel):
    """Schema for partial updates. All fields optional."""
    title: Optional[str] = Field(None, max_length=255)
    slug: Optional[str] = Field(None, max_length=255)
    status: Optional[CaseStudyStatus] = None
    is_featured: Optional[bool] = None
    
    client_name: Optional[str] = None
    industry: Optional[str] = None
    employee_count: Optional[int] = None
    position: Optional[str] = None
    author_name: Optional[str] = None
    
    duration: Optional[str] = None
    budget: Optional[float] = None
    published_at: Optional[datetime] = None
    
    challenge: Optional[str] = None
    solution: Optional[str] = None
    result: Optional[str] = None
    implementation_process: Optional[str] = None
    implementation_details: Optional[str] = None
    
    highlights: Optional[Union[str, List[str]]] = None
    meta_description: Optional[str] = None

    @field_validator("highlights")
    @classmethod
    def validate_and_parse_highlights(cls, v: Optional[Union[str, List[str]]]) -> Optional[List[str]]:
        if v is None:
            return None
        parsed = parse_highlights(v)
        return parsed[:4]


# --- Response Nested Schemas (For frontend compatibility) ---

class ClientInfo(BaseModel):
    name: str
    industry: str
    employee_count: Optional[int]
    position: Optional[str]
    author: Optional[str]


class OverviewInfo(BaseModel):
    duration: Optional[str]
    budget: Optional[float]
    published_at: Optional[datetime]
    is_featured: bool


class ContentInfo(BaseModel):
    challenge: str
    solution: str
    result: str
    implementation_process: Optional[str]
    implementation_details: Optional[str]


class MediaInfo(BaseModel):
    desktop_banner: Optional[str]
    mobile_banner: Optional[str]
    thumbnail: Optional[str]


class SEOInfo(BaseModel):
    meta_description: Optional[str]


class CaseStudyResponse(BaseModel):
    """
    Final Structured Response Schema.
    Maps from the database model to nested presentation objects.
    """
    id: int
    title: str
    slug: str
    status: CaseStudyStatus
    
    # Grouped fields for clean UI consumption
    @computed_field
    @property
    def client(self) -> ClientInfo:
        return ClientInfo(
            name=self.client_name,
            industry=self.industry,
            employee_count=self.employee_count,
            position=self.position,
            author=self.author_name
        )

    @computed_field
    @property
    def overview(self) -> OverviewInfo:
        return OverviewInfo(
            duration=self.duration,
            budget=self.budget,
            published_at=self.published_at,
            is_featured=self.is_featured
        )

    @computed_field
    @property
    def content(self) -> ContentInfo:
        return ContentInfo(
            challenge=self.challenge,
            solution=self.solution,
            result=self.result,
            implementation_process=self.implementation_process,
            implementation_details=self.implementation_details
        )

    @computed_field
    @property
    def media(self) -> MediaInfo:
        return MediaInfo(
            desktop_banner=self.desktop_banner_url,
            mobile_banner=self.mobile_banner_url,
            thumbnail=self.thumbnail_url
        )

    @computed_field
    @property
    def seo(self) -> SEOInfo:
        return SEOInfo(meta_description=self.meta_description)

    @computed_field
    @property
    def highlights_list(self) -> List[str]:
        """Provides easy access to the list of strings for frontend."""
        return self.highlights

    # Native database fields used by computed_fields (hidden in final JSON if not directly in model)
    # Actually they will show up unless we exclude them.
    # We want a CLEAN response, so we list only the computed fields above.
    
    client_name: str
    industry: str
    employee_count: Optional[int]
    position: Optional[str]
    author_name: Optional[str]
    duration: Optional[str]
    budget: Optional[float]
    published_at: Optional[datetime]
    is_featured: bool
    challenge: str
    solution: str
    result: str
    implementation_process: Optional[str]
    implementation_details: Optional[str]
    desktop_banner_url: Optional[str]
    mobile_banner_url: Optional[str]
    thumbnail_url: Optional[str]
    meta_description: Optional[str]
    highlights: List[str]

    model_config = ConfigDict(
        from_attributes=True,
        # To strictly show ONLY the grouped objects, we typically would use 
        # a separate response schema, but computed_field is powerful.
    )


class CaseStudyPaginationResponse(PaginatedResponse[CaseStudyResponse]):
    """
    Paginated Response for Case Studies.
    Used for standardized listing in both public and admin routers.
    """
    pass


class BulkDeleteRequest(BaseModel):
    ids: List[int] = Field(..., min_length=1)

class BulkStatusUpdateRequest(BaseModel):
    ids: List[int] = Field(..., min_length=1)
    status: CaseStudyStatus


