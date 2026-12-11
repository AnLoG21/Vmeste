"""Demo driving instructor org + lazy /w/demo-avtoinstruktor seed."""

from django.test import Client, TestCase

from users.demo import DEMO_SPHERES, ensure_demo_by_slug, login_demo, seed_sphere
from users.models import User


class DemoInstructorTests(TestCase):
    def test_demo_sphere_config(self):
        cfg = DEMO_SPHERES["driving_instructor"]
        self.assertEqual(cfg["organization_slug"], "demo-avtoinstruktor")
        self.assertEqual(cfg["label"], "Автоинструктор")

    def test_seed_and_login(self):
        provider = seed_sphere("driving_instructor", reset=True)
        self.assertEqual(provider.provider_sphere, User.ProviderSphere.DRIVING_INSTRUCTOR)
        self.assertEqual(provider.organization_slug, "demo-avtoinstruktor")
        self.assertTrue(provider.is_demo)
        tokens = login_demo("driving_instructor")
        self.assertIn("access", tokens)
        self.assertEqual(tokens["sphere"], "driving_instructor")

    def test_lazy_ensure_by_slug(self):
        self.assertFalse(
            User.objects.filter(organization_slug="demo-avtoinstruktor").exists()
        )
        provider = ensure_demo_by_slug("demo-avtoinstruktor", reset=False)
        self.assertIsNotNone(provider)
        self.assertEqual(provider.organization_slug, "demo-avtoinstruktor")

    def test_public_widget_lazy_seed(self):
        client = Client()
        res = client.get("/api/booking/public/demo-avtoinstruktor/")
        self.assertEqual(res.status_code, 200, res.content[:400])
        data = res.json()
        self.assertEqual(data.get("slug"), "demo-avtoinstruktor")
        self.assertEqual(data.get("sphere"), "driving_instructor")
        self.assertGreater(len(data.get("services") or []), 0)
