from fastapi import APIRouter
from app.profiles.api import router as profile_router
from app.users.address_routes import router as address_router
from app.orders.routes_cart import router as cart_router
from app.orders.routes_checkout import router as checkout_router
from app.orders.routes_customer import router as orders_router
from app.wishlists.routes import router as wishlist_router

# from app.profiles.favorites_routes import router as favorites_router
from app.notifications.routes import router as notifications_router

router = APIRouter(prefix="/customer")

# Profile & Account
router.include_router(profile_router)
router.include_router(address_router)

# Commerce
router.include_router(cart_router)
router.include_router(checkout_router)
router.include_router(orders_router)

# Engagement
router.include_router(wishlist_router)
# router.include_router(favorites_router)
router.include_router(notifications_router)
