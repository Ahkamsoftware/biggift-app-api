from fastapi import APIRouter
from app.products.routes_public import router as products_router
from app.banners.public_routes import router as banners_router
from app.newsletter.routes import router as newsletter_router
from app.enquiries.routes import public_router as enquiries_router
from app.products.options_routes import public_router as product_options_router
from app.themes.routes_public import router as themes_router
from app.catalogue.routes_public import router as catalogue_router
from app.casestudies.routes_public import router as casestudies_public_router
from app.blogs.public_routes import router as blogs_public_router
from app.reviews.public_routes import router as google_reviews_router
from app.hero.public_routes import router as hero_public_router
from app.instagram.public_routes import router as instagram_public_router

router = APIRouter(prefix="/public")

router.include_router(products_router)
router.include_router(banners_router)
router.include_router(newsletter_router)
router.include_router(enquiries_router)
router.include_router(product_options_router)
router.include_router(themes_router)
router.include_router(catalogue_router)
router.include_router(casestudies_public_router)
router.include_router(blogs_public_router)
router.include_router(google_reviews_router)
router.include_router(hero_public_router)
router.include_router(instagram_public_router)
