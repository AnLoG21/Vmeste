"""Me payload includes barrier hub flags."""

from django.contrib.auth import get_user_model
from rest_framework.test import APIClient, APITestCase

from barrier.models import Barrier, BarrierGrant

User = get_user_model()


class BarrierMeFlagsTests(APITestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            username="a.loginov150", email="owner@example.com", password="x"
        )
        self.guest = User.objects.create_user(
            username="guest1", email="guest@example.com", password="x"
        )
        self.owner_api = APIClient()
        self.owner_api.force_authenticate(self.owner)
        self.guest_api = APIClient()
        self.guest_api.force_authenticate(self.guest)

    def test_owner_flags(self):
        res = self.owner_api.get("/api/users/me/")
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data["barrier_is_owner"])
        self.assertTrue(res.data["barrier_can_access"])

    def test_guest_after_grant(self):
        before = self.guest_api.get("/api/users/me/")
        self.assertFalse(before.data["barrier_can_access"])
        barrier = Barrier.objects.create(owner=self.owner, dial_number="+79001234567")
        BarrierGrant.objects.create(
            barrier=barrier, user=self.guest, email="guest@example.com", granted_by=self.owner
        )
        after = self.guest_api.get("/api/users/me/")
        self.assertTrue(after.data["barrier_can_access"])
        self.assertFalse(after.data["barrier_is_owner"])
