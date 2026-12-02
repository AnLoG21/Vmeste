from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from .models import Barrier, BarrierGrant, BarrierOpenRequest

User = get_user_model()


class BarrierApiTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            username="a.loginov150", email="owner@example.com", password="x"
        )
        self.guest = User.objects.create_user(
            username="guest1", email="guest@example.com", password="x"
        )
        self.stranger = User.objects.create_user(
            username="stranger", email="stranger@example.com", password="x"
        )
        self.owner_api = APIClient()
        self.owner_api.force_authenticate(self.owner)
        self.guest_api = APIClient()
        self.guest_api.force_authenticate(self.guest)
        self.stranger_api = APIClient()
        self.stranger_api.force_authenticate(self.stranger)

    def test_access_hidden_until_grant(self):
        r = self.guest_api.get("/api/barrier/access/")
        self.assertEqual(r.status_code, 200)
        self.assertFalse(r.data["can_access"])
        self.assertFalse(r.data["is_owner"])

        barrier = Barrier.objects.create(owner=self.owner, dial_number="+79001234567")
        BarrierGrant.objects.create(
            barrier=barrier, user=self.guest, email="guest@example.com", granted_by=self.owner
        )
        r2 = self.guest_api.get("/api/barrier/access/")
        self.assertTrue(r2.data["can_access"])

    def test_only_owner_creates_and_grants(self):
        denied = self.guest_api.post(
            "/api/barrier/", {"name": "X", "dial_number": "+79001234567"}, format="json"
        )
        self.assertEqual(denied.status_code, 403)

        created = self.owner_api.post(
            "/api/barrier/", {"name": "Двор", "dial_number": "89001234567"}, format="json"
        )
        self.assertEqual(created.status_code, 201)
        self.assertTrue(created.data["dial_number"].startswith("+7"))
        pk = created.data["id"]

        grant = self.owner_api.post(
            f"/api/barrier/{pk}/grants/", {"email": "guest@example.com"}, format="json"
        )
        self.assertEqual(grant.status_code, 201)

        guest_denied = self.guest_api.post(
            f"/api/barrier/{pk}/grants/", {"email": "stranger@example.com"}, format="json"
        )
        self.assertEqual(guest_denied.status_code, 403)

    def test_owner_can_delete_barrier(self):
        created = self.owner_api.post(
            "/api/barrier/", {"name": "Временный", "dial_number": "+79001112233"}, format="json"
        )
        self.assertEqual(created.status_code, 201)
        pk = created.data["id"]
        gone = self.owner_api.delete(f"/api/barrier/{pk}/")
        self.assertEqual(gone.status_code, 204)
        listed = self.owner_api.get("/api/barrier/")
        self.assertEqual(listed.status_code, 200)
        self.assertFalse(any(row["id"] == pk for row in listed.data))

    def test_open_queue_claim_ack(self):
        barrier = Barrier.objects.create(owner=self.owner, dial_number="+79007654321")
        BarrierGrant.objects.create(
            barrier=barrier, user=self.guest, email="guest@example.com", granted_by=self.owner
        )

        blocked = self.stranger_api.post(f"/api/barrier/{barrier.id}/open/", {}, format="json")
        self.assertEqual(blocked.status_code, 403)

        opened = self.guest_api.post(f"/api/barrier/{barrier.id}/open/", {}, format="json")
        self.assertEqual(opened.status_code, 201)
        self.assertEqual(opened.data["status"], BarrierOpenRequest.STATUS_PENDING)

        nxt = self.owner_api.get("/api/barrier/open/next/")
        self.assertEqual(nxt.status_code, 200)
        self.assertEqual(nxt.data["job"]["id"], opened.data["id"])
        self.assertEqual(nxt.data["job"]["status"], BarrierOpenRequest.STATUS_CLAIMED)
        self.assertEqual(nxt.data["job"]["dial_number"], "+79007654321")

        ack = self.owner_api.post(
            f"/api/barrier/open/{opened.data['id']}/ack/", {"ok": True}, format="json"
        )
        self.assertEqual(ack.status_code, 200)
        self.assertEqual(ack.data["status"], BarrierOpenRequest.STATUS_DONE)
