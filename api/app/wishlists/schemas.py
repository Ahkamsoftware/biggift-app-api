from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel


class WishlistItemBase(BaseModel):
    product_id: int
    variant_id: Optional[int] = None


class WishlistItemCreate(WishlistItemBase):
    pass


class WishlistItemResponse(WishlistItemBase):
    id: int
    added_at: datetime
    product_name: str
    product_thumbnail: Optional[str] = None
    variant_name: Optional[str] = None
    price: float  # Display price

    class Config:
        from_attributes = True


class WishlistBase(BaseModel):
    name: str
    is_public: bool = False


class WishlistCreate(WishlistBase):
    pass


class WishlistResponse(WishlistBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime
    items: List[WishlistItemResponse] = []

    class Config:
        from_attributes = True
