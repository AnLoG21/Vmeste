"""SSR /api/users/seo/o/<slug>/ must not 500 on Decimal coordinates."""

from decimal import Decimal

from django.test import Client, TestCase

from users.models import User
from users.seo_html import _json_ld_dumps, _org_json_ld
from users.public_org import build_public_org_payload


class SeoOrgHtmlTests(TestCase):
    def setUp(self):
        self.client = Client()
        self.provider = User.objects.create_user(
            username="demo-cafe-seo",
            password="x",
            role=User.Role.PROVIDER,
            provider_sphere=User.ProviderSphere.CAFE_RESTAURANT,
            organization_name="Кафе «Вместе»",
            organization_slug="demo-cafe-seo",
            organization_address="Москва, Пятницкая ул., 18",
            organization_latitude=Decimal("55.741920"),
            organization_longitude=Decimal("37.628110"),
            is_demo=True,
            is_active=True,
            map_hidden=False,
        )

    def test_json_ld_dumps_decimal(self):
        raw = _json_ld_dumps({"latitude": Decimal("55.74"), "nested": {"x": Decimal("1.5")}})
        self.assertIn("55.74", raw)
        self.assertIn("1.5", raw)

    def test_org_json_ld_serializes(self):
        payload = build_public_org_payload(self.provider, request=None)
        self.assertIsInstance(payload["organization_latitude"], float)
        dumped = _json_ld_dumps(_org_json_ld(payload))
        self.assertIn("GeoCoordinates", dumped)
        self.assertIn("55.74192", dumped)

    def test_seo_org_html_200(self):
        res = self.client.get("/api/users/seo/o/demo-cafe-seo/")
        self.assertEqual(res.status_code, 200, res.content[:500])
        self.assertContains(res, "Кафе «Вместе»")
        self.assertContains(res, "application/ld+json")
