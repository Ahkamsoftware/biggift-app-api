import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.db import get_session
from app.core.models import SystemTask
from app.core.schemas import TaskResponse

router = APIRouter(prefix="/tasks", tags=["SYSTEM - TASKS"])

@router.get("/{task_id}", response_model=TaskResponse)
async def get_task_status(
    task_id: str,
    db: AsyncSession = Depends(get_session)
):
    """
    Get status of an asynchronous background task.
    """
    result = await db.execute(select(SystemTask).where(SystemTask.task_id == task_id))
    task = result.scalar_one_or_none()
    
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task {task_id} not found"
        )
    
    return task
