import re
from typing import List, Union


def generate_slug(text: str) -> str:
    """
    Standard URL-friendly slug generator.
    Converts string to lowercase, removes non-alphanumeric chars,
    and replaces spaces with hyphens.
    """
    # Lowercase and strip
    slug = text.lower().strip()
    # Remove all special characters except spaces, hyphens, and underscores
    slug = re.sub(r"[^\w\s-]", "", slug)
    # Replace whitespace and repeated hyphens/underscores with a single hyphen
    slug = re.sub(r"[\s_-]+", "-", slug)
    return slug


def parse_highlights(input_data: Union[str, List[str]]) -> List[str]:
    """
    Parses textarea input (newline-separated) or a list of strings
    into a clean list of strings (max 4).
    """
    if isinstance(input_data, list):
        # Clean existing list
        highlights = [h.strip() for h in input_data if h.strip()]
    elif isinstance(input_data, str):
        # Split by newlines, clean, and filter empty strings
        highlights = [h.strip() for h in input_data.split("\n") if h.strip()]
    else:
        return []

    return highlights[:4]
