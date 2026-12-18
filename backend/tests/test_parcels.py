import os
import unittest
from datetime import datetime
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from sqlalchemy.pool import StaticPool

with patch.dict(os.environ, {"DATABASE_URL": "sqlite://"}):
    from app.database import Base, get_db
    from app.main import app
    from app.models.parcel import Parcel, ParcelStatus
    from app.schemas.parcel import ParcelCreateRequest
    from app.services import parcel_service


class ParcelEndpointTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine("sqlite://", connect_args={"check_same_thread": False},
                                    poolclass=StaticPool)
        Base.metadata.create_all(self.engine)
        with Session(self.engine) as db:
            for number, sender, status in [(101, "Alice", ParcelStatus.PENDING),
                                           (102, "Bob", ParcelStatus.SHIPPED),
                                           (103, "ALICE", ParcelStatus.DELIVERED)]:
                db.add(Parcel(tracking_number=f"PKG{number:06d}", sender_name=sender, receiver_name="Sam",
                              destination="Bangkok", status=status,
                              created_at=datetime(2026, 1, number - 100),
                              updated_at=datetime(2026, 1, number - 100)))
            db.commit()

        def override_db():
            with Session(self.engine) as db:
                yield db

        app.dependency_overrides[get_db] = override_db
        self.client = TestClient(app)

    def tearDown(self):
        self.client.close()
        app.dependency_overrides.clear()
        self.engine.dispose()

    def test_filter_and_paginate(self):
        response = self.client.get("/api/parcels", params={"sender_name": "alice", "size": 1, "page": 2})
        self.assertEqual(response.status_code, 200)
        data = response.json()["data"]
        self.assertEqual((data["total"], data["total_pages"], data["page"]), (2, 2, 2))
        self.assertEqual(data["items"][0]["tracking_number"], "PKG000101")

    def test_status_and_date_filters(self):
        response = self.client.get("/api/parcels", params=[("status", "Shipped"),
            ("status", "Delivered"), ("from_created_at", "2026-01-03T00:00:00")])
        self.assertEqual(response.status_code, 200)
        self.assertEqual([item["tracking_number"] for item in response.json()["data"]["items"]], ["PKG000103"])

    def test_empty_page_and_invalid_parameters(self):
        data = self.client.get("/api/parcels", params={"page": 10}).json()["data"]
        self.assertEqual(data["items"], [])
        for params in ({"page": 0}, {"size": 101}, {"status": "Unknown"},
                       {"from_created_at": "2026-02-01", "to_created_at": "2026-01-01"}):
            with self.subTest(params=params):
                self.assertEqual(self.client.get("/api/parcels", params=params).status_code, 422)

    def test_database_error(self):
        with patch("app.services.parcel_service.get_parcels", side_effect=SQLAlchemyError("unavailable")):
            response = self.client.get("/api/parcels")
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json()["error"]["code"], "DATABASE_ERROR")
        self.assertFalse(response.json()["success"])

    def test_create_and_patch_parcel(self):
        request = ParcelCreateRequest(sender_name="Nina", receiver_name="Lee", destination="Phuket")
        with Session(self.engine) as db:
            created = parcel_service.create_parcel(db, request)
            self.assertEqual(created.status, ParcelStatus.PENDING)
            self.assertEqual(created.tracking_number, f"PKG{created.id:06d}")
            updated = parcel_service.patch_parcel(db, created.id, ParcelStatus.SHIPPED)
            self.assertEqual(updated.status, ParcelStatus.SHIPPED)
            self.assertIsNone(parcel_service.patch_parcel(db, -1, ParcelStatus.PACKED))
        with Session(self.engine) as db:
            self.assertEqual(db.get(Parcel, created.id).status, ParcelStatus.SHIPPED)

    def test_patch_rolls_back_on_failure(self):
        with Session(self.engine) as db:
            with patch.object(db, "commit", side_effect=SQLAlchemyError("unavailable")):
                with self.assertRaises(SQLAlchemyError):
                    parcel_service.patch_parcel(db, 1, ParcelStatus.PACKED)
            self.assertEqual(db.get(Parcel, 1).status, ParcelStatus.PENDING)

    def test_post_and_patch_api(self):
        payload = {"sender_name": "Nina", "receiver_name": "Lee", "destination": "Phuket"}
        response = self.client.post("/api/parcels", json=payload)
        self.assertEqual(response.status_code, 201)
        parcel = response.json()["data"]
        self.assertEqual(parcel["status"], "Pending")
        self.assertEqual(parcel["tracking_number"], f"PKG{parcel['id']:06d}")
        updated = self.client.patch(f"/api/parcels/{parcel['id']}", json={"status": "Shipped"})
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json()["data"]["status"], "Shipped")
        self.assertEqual(self.client.get("/api/parcels", params={"tracking_number": parcel["tracking_number"]}).json()["data"]["total"], 1)

    def test_write_api_errors(self):
        missing = self.client.patch("/api/parcels/9999", json={"status": "Packed"})
        self.assertEqual(missing.status_code, 404)
        self.assertEqual(missing.json()["error"]["code"], "PARCEL_NOT_FOUND")
        self.assertEqual(self.client.patch("/api/parcels/1", json={"status": "Unknown"}).status_code, 422)
        self.assertEqual(self.client.post("/api/parcels", json={}).status_code, 422)
        with patch("app.services.parcel_service.patch_parcel", side_effect=SQLAlchemyError("unavailable")):
            response = self.client.patch("/api/parcels/1", json={"status": "Packed"})
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json()["error"]["code"], "DATABASE_ERROR")

    def test_startup_creates_tables(self):
        engine = create_engine("sqlite://", connect_args={"check_same_thread": False},
                               poolclass=StaticPool)
        try:
            self.assertFalse(inspect(engine).has_table("parcels"))
            with patch("app.main.engine", engine):
                with TestClient(app):
                    self.assertTrue(inspect(engine).has_table("parcels"))
                with TestClient(app):
                    self.assertTrue(inspect(engine).has_table("parcels"))
        finally:
            engine.dispose()


if __name__ == "__main__":
    unittest.main()
