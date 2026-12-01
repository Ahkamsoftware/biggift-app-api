from enum import Enum


class CatalogueStatus(str, Enum):
    """
    Status of a catalogue.

    DRAFT: Currently being edited, not visible to customers
    PUBLISHED: Ready for viewing, visible to customers
    ARCHIVED: No longer active, but kept for historical records
    """

    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"
    ARCHIVED = "ARCHIVED"
