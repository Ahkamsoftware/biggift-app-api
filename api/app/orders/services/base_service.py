from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.orders.state_machine import OrderStateMachine

class BaseOrderService:
    """
    Base class for all order-related services.
    Provides common access to database and state machine.
    """
    def __init__(self, db: AsyncSession):
        self.db = db
        self.state_machine = OrderStateMachine(db)
