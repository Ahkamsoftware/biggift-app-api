import logging
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from app.products.models import Product, ProductReview
from app.products.schemas import ReviewCreate
from app.core.exceptions import BusinessRuleViolation

logger = logging.getLogger(__name__)

class ReviewService:
    @staticmethod
    async def create_review(db: AsyncSession, user_id: int, review_in: ReviewCreate):
        """
        Create a new product review and update the product's aggregate rating.
        """
        # 1. Check for existing review by this user for this product
        existing_stmt = select(ProductReview).where(
            and_(
                ProductReview.product_id == review_in.product_id,
                ProductReview.user_id == user_id
            )
        )
        res = await db.execute(existing_stmt)
        if res.scalar_one_or_none():
            raise BusinessRuleViolation("You have already reviewed this product.")

        # 2. Add review
        review = ProductReview(
            user_id=user_id,
            product_id=review_in.product_id,
            rating=review_in.rating,
            comment=review_in.comment,
            is_published=True  # Auto-published for now as per minimal completion
        )
        db.add(review)
        await db.flush()

        # 3. Recalculate Product Aggregate Rating (Atomically)
        # We lock the product row to prevent race conditions during concurrent reviews
        prod_stmt = select(Product).where(Product.id == review_in.product_id).with_for_update()
        prod_res = await db.execute(prod_stmt)
        product = prod_res.scalar_one()

        # Aggregate query
        agg_stmt = select(
            func.avg(ProductReview.rating), 
            func.count(ProductReview.id)
        ).where(
            and_(
                ProductReview.product_id == review_in.product_id,
                ProductReview.is_published == True
            )
        )
        agg_res = await db.execute(agg_stmt)
        agg_row = agg_res.fetchone()
        
        avg_rating, count = agg_row if agg_row else (Decimal("0.00"), 0)

        product.average_rating = avg_rating or Decimal("0.00")
        product.review_count = count or 0

        await db.commit()
        await db.refresh(review)
        return review

    @staticmethod
    async def get_product_reviews(db: AsyncSession, product_id: int, skip: int = 0, limit: int = 20):
        """
        Fetch published reviews for a specific product.
        """
        stmt = select(ProductReview).where(
            and_(
                ProductReview.product_id == product_id,
                ProductReview.is_published == True
            )
        ).offset(skip).limit(limit).order_by(ProductReview.created_at.desc())
        
        result = await db.execute(stmt)
        return result.scalars().all()
