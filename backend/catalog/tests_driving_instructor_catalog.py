"""driving_instructor sphere: catalog template + quick-start allowlist."""

from django.test import TestCase

from catalog.catalog_seed import BOOKING_QUICK_START_SPHERES, seed_provider_catalog
from catalog.models import Service
from catalog.sphere_templates import get_sphere_catalog, list_sphere_catalogs
from users.models import User


class DrivingInstructorCatalogTests(TestCase):
    def test_sphere_in_registry(self):
        keys = {row["sphere"] for row in list_sphere_catalogs()}
        self.assertIn("driving_instructor", keys)
        cat = get_sphere_catalog("driving_instructor")
        self.assertEqual(cat["label"], "Автоинструктор")
        self.assertGreaterEqual(len(cat["categories"]), 2)

    def test_quick_start_allowlist(self):
        self.assertIn("driving_instructor", BOOKING_QUICK_START_SPHERES)

    def test_seed_catalog(self):
        provider = User.objects.create_user(
            username="instr-seed",
            password="x",
            role=User.Role.PROVIDER,
            provider_sphere=User.ProviderSphere.DRIVING_INSTRUCTOR,
            organization_name="Инструктор Тест",
        )
        stats = seed_provider_catalog(provider, "driving_instructor")
        self.assertGreater(stats["services_created"], 0)
        self.assertTrue(Service.objects.filter(provider=provider, template_slug="drive-city-60").exists())
