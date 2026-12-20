import pytest

pytestmark = pytest.mark.asyncio

PARCEL = {
    "sender_name": "Nina",
    "receiver_name": "Lee",
    "destination": "Phuket",
}


async def create_parcel(client):
    response = await client.post("/api/parcels", json=PARCEL)
    assert response.status_code == 201
    return response.json()["data"]


async def test_get_parcels(client):
    parcel = await create_parcel(client)
    response = await client.get("/api/parcels", params={"page": 1, "size": 10})
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["data"]["total"] == 1
    assert body["data"]["items"][0]["id"] == parcel["id"]

    for params in ({"page": -1}, {"size": -1}):
        response = await client.get("/api/parcels", params=params)
        assert response.status_code == 422
        assert response.json()["error"]["code"] == "VALIDATION_ERROR"


async def test_create_parcel(client):
    response = await client.post("/api/parcels", json=PARCEL)
    assert response.status_code == 201
    body = response.json()
    assert body["success"] is True
    parcel = body["data"]
    assert all(parcel[key] == value for key, value in PARCEL.items())
    assert parcel["status"] == "PENDING"
    assert parcel["tracking_number"] == f"PKG{parcel['id']:06d}"


async def test_get_parcel_detail(client):
    parcel = await create_parcel(client)
    response = await client.get(f"/api/parcels/{parcel['id']}")
    assert response.status_code == 200
    assert response.json()["success"] is True
    assert response.json()["data"] == parcel


async def test_patch_parcel_status(client):
    parcel = await create_parcel(client)
    response = await client.patch(
        f"/api/parcels/{parcel['id']}/status", json={"status": "PACKED"}
    )
    assert response.status_code == 200
    assert response.json()["success"] is True
    assert response.json()["data"]["status"] == "PACKED"
    detail = await client.get(f"/api/parcels/{parcel['id']}")
    assert detail.json()["data"]["status"] == "PACKED"


async def test_patch_rejects_invalid_status_transition(client):
    parcel = await create_parcel(client)
    response = await client.patch(
        f"/api/parcels/{parcel['id']}/status", json={"status": "DELIVERED"}
    )
    assert response.status_code == 409
    assert response.json()["success"] is False
    assert response.json()["error"]["code"] == "INVALID_STATUS_TRANSITION"
    detail = await client.get(f"/api/parcels/{parcel['id']}")
    assert detail.json()["data"]["status"] == "PENDING"
