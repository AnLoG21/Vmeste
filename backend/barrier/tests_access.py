from django.contrib.auth import get_user_model
from django.test import TestCase

from .access import user_can_see_barrier_app, user_is_barrier_owner
from .models import Barrier, BarrierGrant

User = get_user_model()


class BarrierAccessTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(
            username="a.loginov150", email="owner@example.com", password="x"
        )
        self.guest = User.objects.create_user(
            username="guest1", email="guest@example.com", password="x"
        )

    def test_owner_flag(self):
        self.assertTrue(user_is_barrier_owner(self.owner))
        self.assertFalse(user_is_barrier_owner(self.guest))

    def test_grant_unlocks_app(self):
        self.assertFalse(user_can_see_barrier_app(self.guest))
        barrier = Barrier.objects.create(owner=self.owner, dial_number="+79001234567")
        BarrierGrant.objects.create(
            barrier=barrier, user=self.guest, email="guest@example.com", granted_by=self.owner
        )
        self.assertTrue(user_can_see_barrier_app(self.guest))
