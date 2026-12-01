from fastapi import APIRouter

from app.core.health_routes import router as health_router
from app.search.api import router as search_router
from app.core.task_routes import router as tasks_router

router = APIRouter(prefix="/system")

router.include_router(health_router)
router.include_router(search_router)
router.include_router(tasks_router)
