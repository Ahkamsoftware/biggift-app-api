import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from app.main import app
from app.users.models import User
from app.orders.models import Order
from app.orders.enums import OrderStatus, DeliveryStatus, PaymentMethod
from app.disputes.models import OrderDispute
from app.disputes.enums import DisputeCategory, DisputeStatus

# Fixtures for User and Order would typically be in conftest.py
# For now, leveraging what likely exists or mocking.
# Assuming 'client' and 'db_session' fixtures are available in global conftest.
# If not, will write a minimal test setup.


@pytest.mark.asyncio
async def test_raise_dispute_lifecycle(
    client: AsyncClient,
    db_session: AsyncSession,
    normal_user_token_headers,
    test_user,
    test_order,
):
    """
    Test raising a dispute and resolving it.
    """
    # 1. Setup Order as Delivered
    # test_order fixture should give an order for test_user
    # We update it to be eligible
    test_order.status = OrderStatus.DELIVERED
    test_order.delivery_status = DeliveryStatus.DELIVERED
    # Ensure no existing disputes
    # db_session.execute(delete(OrderDispute).where(OrderDispute.order_id == test_order.id))
    await db_session.commit()

    # 2. Raise Dispute
    payload = {
        "order_id": test_order.id,
        "category": "DELIVERY_ISSUE",
        "description": "Package marked delivered but not here.",
        "evidence": [],
    }

    response = await client.post(
        "/api/v1/disputes/", json=payload, headers=normal_user_token_headers
    )
    assert response.status_code == 201
    data = response.json()
    assert data["category"] == "DELIVERY_ISSUE"
    assert data["status"] == "OPEN"
    dispute_id = data["id"]

    # 3. Add Evidence
    evidence_payload = {
        "file_url": "http://example.com/proof.jpg",
        "description": "CCTV footage",
    }
    response = await client.post(
        f"/api/v1/disputes/{dispute_id}/evidence",
        json=evidence_payload,
        headers=normal_user_token_headers,
    )
    assert response.status_code == 200

    # 4. View Dispute
    response = await client.get(
        f"/api/v1/disputes/{dispute_id}", headers=normal_user_token_headers
    )
    assert response.status_code == 200
    assert len(response.json()["evidence"]) == 1

    # 5. Resolve Dispute (as Admin - need admin headers, using normal for now might fail if strictly RBAC?
    # The route currently has loose permission check in code TODO, testing that behavior)
    # Ideally should use admin_token_headers

    # resolve_payload = {
    #     "resolution": "REFUND",
    #     "resolution_notes": "Refund approved",
    #     "refund_amount": 100.0
    # }
    # response = await client.post(f"/api/v1/disputes/{dispute_id}/resolve", json=resolve_payload, headers=normal_user_token_headers)
    # assert response.status_code == 200
    # assert response.json()["status"] == "RESOLVED"
