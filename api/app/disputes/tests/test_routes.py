"""Dispute lifecycle through the real API (fixtures in the root conftest.py)."""

from httpx import AsyncClient

BASE = "/api/v1/admin/disputes"


async def test_raise_dispute_lifecycle(
    client: AsyncClient,
    normal_user_token_headers,
    admin_token_headers,
    test_order,
):
    # 1. The order owner raises a dispute on their delivered order.
    payload = {
        "order_id": test_order.id,
        "category": "DELIVERY_ISSUE",
        "description": "Package marked delivered but not here.",
        "evidence": [],
    }
    response = await client.post(f"{BASE}/", json=payload, headers=normal_user_token_headers)
    assert response.status_code == 201, response.text
    data = response.json()
    assert data["category"] == "DELIVERY_ISSUE"
    assert data["status"] == "OPEN"
    dispute_id = data["id"]

    # A second active dispute on the same order is refused.
    response = await client.post(f"{BASE}/", json=payload, headers=normal_user_token_headers)
    assert response.status_code >= 400

    # 2. The owner adds evidence.
    evidence = {"file_url": "http://example.com/proof.jpg", "description": "CCTV footage"}
    response = await client.post(
        f"{BASE}/{dispute_id}/evidence", json=evidence, headers=normal_user_token_headers
    )
    assert response.status_code == 200, response.text

    # 3. The owner can view it, evidence included.
    response = await client.get(f"{BASE}/{dispute_id}", headers=normal_user_token_headers)
    assert response.status_code == 200, response.text
    assert len(response.json()["evidence"]) == 1

    # 4. The customer cannot resolve their own dispute.
    resolution = {
        "resolution": "REFUND",
        "resolution_notes": "Refund approved",
        "refund_amount": 118.0,
    }
    response = await client.post(
        f"{BASE}/{dispute_id}/resolve", json=resolution, headers=normal_user_token_headers
    )
    assert response.status_code == 403

    # 5. An admin can view and resolve it.
    response = await client.get(f"{BASE}/{dispute_id}", headers=admin_token_headers)
    assert response.status_code == 200
    response = await client.post(
        f"{BASE}/{dispute_id}/resolve", json=resolution, headers=admin_token_headers
    )
    assert response.status_code == 200, response.text
    assert response.json()["status"] == "RESOLVED"


async def test_dispute_hidden_from_other_customers(
    client: AsyncClient, db_session, normal_user_token_headers, test_order
):
    from conftest import _headers_for, _make_user
    from app.users.enums import UserType

    payload = {
        "order_id": test_order.id,
        "category": "DELIVERY_ISSUE",
        "description": "Package marked delivered but not here.",
    }
    response = await client.post(f"{BASE}/", json=payload, headers=normal_user_token_headers)
    assert response.status_code == 201, response.text
    dispute_id = response.json()["id"]

    stranger = _headers_for(await _make_user(db_session, UserType.NORMAL_USER))
    assert (await client.get(f"{BASE}/{dispute_id}", headers=stranger)).status_code == 403
    response = await client.post(
        f"{BASE}/{dispute_id}/evidence",
        json={"file_url": "http://example.com/x.jpg", "description": "not mine"},
        headers=stranger,
    )
    assert response.status_code == 403
    # Nor can they open a dispute on someone else's order.
    assert (await client.post(f"{BASE}/", json=payload, headers=stranger)).status_code >= 400
