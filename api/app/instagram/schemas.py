from typing import List, Optional

from pydantic import BaseModel


class InstagramPost(BaseModel):
    id: str
    img: str
    alt: str
    link: str
    type: str
    caption: str = ""
    timestamp: Optional[str] = None


class InstagramFeedResponse(BaseModel):
    # False: no posts to show, the site keeps its built-in photos
    live: bool = False
    posts: List[InstagramPost] = []
