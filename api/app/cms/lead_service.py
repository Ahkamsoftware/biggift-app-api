"""
Lead Service
Handles lead capture, enrichment, and enquiry management
"""

from typing import Optional, List, Dict, Any, Union
from datetime import datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import and_, or_, select

from app.cms.models import Lead, LeadEnquiry
from app.cms.enums import LeadStatus, LeadEnquiryStatus, LeadEnquiryType
from app.users.models import User
from app.users.enums import UserType, UserStatus
from app.profiles.models import UserProfile
from app.core.security import get_password_hash


class LeadService:
    """
    Service for managing leads and enquiries.
    """

    @staticmethod
    async def capture_lead(
        db: AsyncSession,
        source: str,
        name: str,
        email: str,
        phone: str,
        consent_given: bool,
        content_id: Optional[int] = None,
        user_id: Optional[int] = None,
        company: Optional[str] = None,
        designation: Optional[str] = None,
        message: Optional[str] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        referrer: Optional[str] = None,
        utm_params: Optional[Dict[str, str]] = None,
    ) -> Lead:
        """
        Capture a new lead with deduplication.

        Args:
            db: Database session
            source: Lead source (catalogue_download, blog_subscribe, etc.)
            name: Lead name
            email: Lead email
            phone: Lead phone
            consent_given: GDPR consent
            content_id: Optional content ID
            user_id: Optional user ID (if logged in)
            company: Optional company name
            designation: Optional designation
            message: Optional message
            ip_address: Optional IP address
            user_agent: Optional user agent
            referrer: Optional referrer URL
            utm_params: Optional UTM parameters

        Returns:
            Created or updated Lead instance

        Raises:
            ValueError: If validation fails
        """
        # Validate required fields
        if not consent_given:
            raise ValueError("User consent is required")

        if not LeadService._validate_email(email):
            raise ValueError(f"Invalid email: {email}")

        if not LeadService._validate_phone(phone):
            raise ValueError(f"Invalid phone: {phone}")

        # Check for duplicate (same email within 24 hours)
        cutoff = datetime.utcnow() - timedelta(hours=24)
        stmt = select(Lead).where(and_(Lead.email == email, Lead.created_at >= cutoff))
        result = await db.execute(stmt)
        existing = result.scalar_one_or_none()

        if existing:
            # Update existing lead instead of creating duplicate
            existing.phone = phone  # Update phone in case it changed
            if message:
                existing.message = message
            if company:
                existing.company = company
            if designation:
                existing.designation = designation

            await db.commit()
            await db.refresh(existing)
            return existing

        # Create new lead
        lead = Lead(
            source=source,
            content_id=content_id,
            user_id=user_id,
            name=name,
            email=email,
            phone=phone,
            company=company,
            designation=designation,
            message=message,
            consent_given=consent_given,
            ip_address=ip_address,
            user_agent=user_agent,
            referrer=referrer,
            status=LeadStatus.NEW,
        )

        # Add UTM parameters
        if utm_params:
            lead.utm_source = utm_params.get("utm_source")
            lead.utm_medium = utm_params.get("utm_medium")
            lead.utm_campaign = utm_params.get("utm_campaign")
            lead.utm_term = utm_params.get("utm_term")
            lead.utm_content = utm_params.get("utm_content")

        db.add(lead)
        await db.commit()
        await db.refresh(lead)

        # Enrich lead asynchronously (TODO: move to background job)
        await LeadService._enrich_lead(db, lead)

        return lead

    @staticmethod
    async def capture_catalogue_request(
        db: AsyncSession,
        content_id: int,
        name: str,
        email: str,
        phone: str,
        consent_given: bool,
        **kwargs,
    ) -> str:
        """
        Capture lead and return the catalogue URL.
        """
        from app.cms.models import Content, ContentMedia, Media

        lead = await LeadService.capture_lead(
            db=db,
            source="catalogue_download",
            name=name,
            email=email,
            phone=phone,
            consent_given=consent_given,
            content_id=content_id,
            **kwargs,
        )

        # Fetch Content to get the PDF URL
        stmt = select(Content).where(Content.id == content_id)
        result = await db.execute(stmt)
        content = result.scalar_one_or_none()
        if not content:
            raise ValueError("Catalogue not found")

        # Find the PDF media attachment
        stmt = select(ContentMedia).where(
            and_(
                ContentMedia.content_id == content_id,
                ContentMedia.role.in_(["attachment", "pdf"]),
            )
        )
        result = await db.execute(stmt)
        media_assoc = result.scalar_one_or_none()

        if not media_assoc:
            raise ValueError("Catalogue file not found")

        stmt = select(Media).where(Media.id == media_assoc.media_id)
        result = await db.execute(stmt)
        media = result.scalar_one_or_none()
        if not media:
            raise ValueError("Media file not found")

        return media.file_path

    @staticmethod
    async def create_lead_enquiry(
        db: AsyncSession,
        lead_id: int,
        enquiry_type: LeadEnquiryType,
        subject: str,
        message: str,
        budget_range: Optional[str] = None,
        timeline: Optional[datetime] = None,
        attachments: Optional[List[str]] = None,
    ) -> LeadEnquiry:
        """
        Create lead enquiry from lead.

        Args:
            db: Database session
            lead_id: Lead ID
            enquiry_type: Type of enquiry
            subject: Enquiry subject
            message: Enquiry message
            budget_range: Optional budget range
            timeline: Optional timeline
            attachments: Optional attachment file paths

        Returns:
            Created LeadEnquiry instance

        Raises:
            ValueError: If lead not found
        """
        # Verify lead exists
        stmt = select(Lead).where(Lead.id == lead_id)
        result = await db.execute(stmt)
        lead = result.scalar_one_or_none()
        if not lead:
            raise ValueError(f"Lead {lead_id} not found")

        # Create lead enquiry
        lead_enquiry = LeadEnquiry(
            lead_id=lead_id,
            enquiry_type=enquiry_type,
            subject=subject,
            message=message,
            budget_range=budget_range,
            timeline=timeline,
            attachments=attachments,
            status=LeadEnquiryStatus.NEW,
        )

        db.add(lead_enquiry)

        # Update lead status
        if lead.status == LeadStatus.NEW:
            lead.status = LeadStatus.CONTACTED

        await db.commit()
        await db.refresh(lead_enquiry)

        return lead_enquiry

    @staticmethod
    async def assign_lead(db: AsyncSession, lead: Lead, assignee: User) -> Lead:
        """
        Assign lead to user.

        Args:
            db: Database session
            lead: Lead to assign
            assignee: User to assign to

        Returns:
            Updated Lead instance
        """
        lead.assigned_to = assignee.id

        if lead.status == LeadStatus.NEW:
            lead.status = LeadStatus.CONTACTED

        await db.commit()
        await db.refresh(lead)

        return lead

    @staticmethod
    async def assign_lead_enquiry(
        db: AsyncSession, lead_enquiry: LeadEnquiry, assignee: User
    ) -> LeadEnquiry:
        """
        Assign lead enquiry to user.

        Args:
            db: Database session
            lead_enquiry: Lead enquiry to assign
            assignee: User to assign to

        Returns:
            Updated LeadEnquiry instance
        """
        lead_enquiry.assigned_to = assignee.id

        if lead_enquiry.status == LeadEnquiryStatus.NEW:
            lead_enquiry.status = LeadEnquiryStatus.ASSIGNED

        await db.commit()
        await db.refresh(lead_enquiry)

        return lead_enquiry

    @staticmethod
    async def update_lead_status(
        db: AsyncSession, lead: Lead, status: LeadStatus
    ) -> Lead:
        """
        Update lead status.

        Args:
            db: Database session
            lead: Lead to update
            status: New status

        Returns:
            Updated Lead instance
        """
        lead.status = status

        await db.commit()
        await db.refresh(lead)

        return lead

    @staticmethod
    async def update_lead_enquiry_status(
        db: AsyncSession, lead_enquiry: LeadEnquiry, status: LeadEnquiryStatus
    ) -> LeadEnquiry:
        """
        Update lead enquiry status.

        Args:
            db: Database session
            lead_enquiry: Lead enquiry to update
            status: New status

        Returns:
            Updated LeadEnquiry instance
        """
        lead_enquiry.status = status

        await db.commit()
        await db.refresh(lead_enquiry)

        return lead_enquiry

    @staticmethod
    async def record_lead_enquiry_response(db: AsyncSession, lead_enquiry: LeadEnquiry) -> LeadEnquiry:
        """
        Record that lead enquiry was responded to.

        Args:
            db: Database session
            lead_enquiry: Lead enquiry that was responded to

        Returns:
            Updated LeadEnquiry instance
        """
        lead_enquiry.response_count += 1
        lead_enquiry.last_response_at = datetime.utcnow()

        if lead_enquiry.status == LeadEnquiryStatus.NEW:
            lead_enquiry.status = LeadEnquiryStatus.IN_PROGRESS

        await db.commit()
        await db.refresh(lead_enquiry)

        return lead_enquiry

    @staticmethod
    async def get_leads(
        db: AsyncSession,
        status: Optional[LeadStatus] = None,
        source: Optional[str] = None,
        assigned_to: Optional[int] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> List[Lead]:
        """
        Get leads with filtering.

        Args:
            db: Database session
            status: Optional status filter
            source: Optional source filter
            assigned_to: Optional assignee filter
            limit: Maximum results
            offset: Pagination offset

        Returns:
            List of Lead instances
        """
        stmt = select(Lead)

        if status:
            stmt = stmt.where(Lead.status == status)

        if source:
            stmt = stmt.where(Lead.source == source)

        if assigned_to:
            stmt = stmt.where(Lead.assigned_to == assigned_to)

        stmt = stmt.order_by(Lead.created_at.desc()).limit(limit).offset(offset)
        result = await db.execute(stmt)

        return list(result.scalars().all())

    @staticmethod
    async def get_lead_enquiries(
        db: AsyncSession,
        status: Optional[LeadEnquiryStatus] = None,
        enquiry_type: Optional[LeadEnquiryType] = None,
        assigned_to: Optional[int] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> List[LeadEnquiry]:
        """
        Get lead enquiries with filtering.

        Args:
            db: Database session
            status: Optional status filter
            enquiry_type: Optional type filter
            assigned_to: Optional assignee filter
            limit: Maximum results
            offset: Pagination offset

        Returns:
            List of LeadEnquiry instances
        """
        stmt = select(LeadEnquiry)

        if status:
            stmt = stmt.where(LeadEnquiry.status == status)

        if enquiry_type:
            stmt = stmt.where(LeadEnquiry.enquiry_type == enquiry_type)

        if assigned_to:
            stmt = stmt.where(LeadEnquiry.assigned_to == assigned_to)

        stmt = stmt.order_by(LeadEnquiry.created_at.desc()).limit(limit).offset(offset)
        result = await db.execute(stmt)

        return list(result.scalars().all())

    @staticmethod
    def _validate_email(email: str) -> bool:
        """Validate email format and check for disposable domains."""
        import re

        # Basic email format validation
        pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(pattern, email):
            return False

        # Check for disposable email domains
        disposable_domains = [
            "tempmail.com",
            "guerrillamail.com",
            "10minutemail.com",
            "mailinator.com",
            "throwaway.email",
        ]

        domain = email.split("@")[1].lower()
        if domain in disposable_domains:
            return False

        return True

    @staticmethod
    def _validate_phone(phone: str) -> bool:
        """Validate phone number format."""
        import re

        # Accept E.164 format or Indian mobile
        # E.164: +[country code][number]
        # Indian: +91[10 digits] or just 10 digits

        pattern = r"^(\+\d{1,3}[- ]?)?\d{10}$"
        return bool(re.match(pattern, phone.replace(" ", "").replace("-", "")))

    @staticmethod
    async def _enrich_lead(db: AsyncSession, lead: Lead) -> None:
        """
        Enrich lead with additional data.

        This is a placeholder for future enrichment logic:
        - IP geolocation
        - Company lookup (Clearbit, etc.)
        - Lead scoring
        """
        enrichment_data = {}

        # TODO: IP geolocation
        if lead.ip_address:
            # enrichment_data["location"] = get_location_from_ip(lead.ip_address)
            pass

        # TODO: Company lookup
        if lead.company:
            # enrichment_data["company_info"] = lookup_company(lead.company)
            pass

        # Simple lead scoring
        score = 0
        if lead.company:
            score += 20
        if lead.designation:
            score += 10
        if lead.message:
            score += 15
        if lead.utm_source:
            score += 5

        lead.lead_score = score
        lead.enrichment_data = enrichment_data if enrichment_data else None

        await db.commit()

    @staticmethod
    async def convert_lead_to_user(db: AsyncSession, lead_id: int) -> Dict[str, Any]:
        """
        Convert a lead into a registered User and UserProfile.
        """
        import secrets
        from app.cms.models import LeadEnquiry

        # 1. Fetch Lead
        stmt = select(Lead).where(Lead.id == lead_id)
        result = await db.execute(stmt)
        lead = result.scalar_one_or_none()
        if not lead:
            raise ValueError(f"Lead {lead_id} not found")

        if lead.status == LeadStatus.CONVERTED:
            raise ValueError(f"Lead {lead_id} is already converted")

        # 2. Check if user already exists
        stmt = select(User).where(User.email == lead.email)
        result = await db.execute(stmt)
        if result.scalar_one_or_none():
            raise ValueError(f"User with email {lead.email} already exists")

        # 3. Create User
        temp_password = secrets.token_urlsafe(12)
        user = User(
            email=lead.email,
            password_hash=get_password_hash(temp_password),
            user_type=UserType.NORMAL_USER,
            status=UserStatus.ACTIVE,
            is_superuser=False,
            permissions_version=1,
        )
        db.add(user)
        await db.flush()  # Get user.id

        # 4. Create UserProfile
        profile = UserProfile(
            user_id=user.id,
            full_name=lead.name,
            phone_number=lead.phone,
            corporate_affiliation=lead.company,  # UserProfile has no company_name column
            # Add other relevant fields if available in UserProfile model
        )
        db.add(profile)

        # 5. Update Lead
        lead.status = LeadStatus.CONVERTED
        lead.user_id = user.id

        # 6. Re-associate lead enquiries
        stmt = select(LeadEnquiry).where(LeadEnquiry.lead_id == lead_id)
        result = await db.execute(stmt)
        lead_enquiries = result.scalars().all()
        for lead_enquiry in lead_enquiries:
            lead_enquiry.user_id = user.id

        await db.commit()
        await db.refresh(user)
        await db.refresh(lead)

        return {
            "lead_id": lead.id,
            "user_id": user.id,
            "email": user.email,
            "temporary_password": temp_password,
            "message": "Lead successfully converted to user.",
        }
