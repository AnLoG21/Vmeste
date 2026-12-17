"""Yandex Market routing: catalog sync/fetch must not hit Ozon; call/headers audit."""

from unittest.mock import patch

from django.test import TestCase
from rest_framework.test import APIClient

from marketplaces.clients import (
    YANDEX_ACTIONS,
    YANDEX_MARKET_BASE,
    MarketplaceError,
    normalize_marketplace_key,
    parse_yandex_offer,
    yandex_market_headers,
)
from marketplaces.health import structural_audit
from marketplaces.models import MarketplaceProductHistory, MarketplaceSettings
from users.models import User


class YandexHelpersTests(TestCase):
    def test_normalize_marketplace_key_aliases(self):
        self.assertEqual(normalize_marketplace_key("yandex"), "yandex")
        self.assertEqual(normalize_marketplace_key("ym"), "yandex")
        self.assertEqual(normalize_marketplace_key("yandex_market"), "yandex")
        self.assertEqual(normalize_marketplace_key("wb"), "wildberries")
        self.assertEqual(normalize_marketplace_key(""), "ozon")

    def test_parse_yandex_offer(self):
        product = parse_yandex_offer(
            {
                "offerId": "SKU-1",
                "status": "PUBLISHED",
                "basicPrice": {"value": 1990, "currencyId": "RUR"},
                "available": True,
            }
        )
        self.assertEqual(product["offer_id"], "SKU-1")
        self.assertEqual(product["price"], "1990")
        self.assertEqual(product["name"], "SKU-1")

    def test_yandex_headers_require_key(self):
        s = MarketplaceSettings(yandex_market_api_key="")
        with self.assertRaises(MarketplaceError):
            yandex_market_headers(s)

    def test_yandex_actions_paths(self):
        self.assertTrue(YANDEX_ACTIONS["products.list"][1].startswith(YANDEX_MARKET_BASE))
        self.assertIn("/campaigns/{campaignId}/offers", YANDEX_ACTIONS["products.list"][1])
        self.assertIn("products.prices", YANDEX_ACTIONS)
        self.assertIn("products.stocks", YANDEX_ACTIONS)
        fails = [c for c in structural_audit() if not c.get("ok") and c.get("marketplace") == "yandex"]
        self.assertEqual(fails, [])


class YandexCatalogApiTests(TestCase):
    def setUp(self):
        self.api = APIClient()
        self.provider = User.objects.create_user(
            username="mp-ym-sync",
            password="x",
            role=User.Role.PROVIDER,
            provider_sphere=User.ProviderSphere.MARKETPLACES,
            organization_name="YM Sync",
            organization_slug="mp-ym-sync",
        )
        self.api.force_authenticate(self.provider)
        self.settings_obj = MarketplaceSettings.objects.create(
            provider=self.provider,
            environment="prod",
            yandex_market_api_key="ym-secret",
            yandex_market_campaign_id="555001",
            # Ozon intentionally empty — sync must not require/call Ozon
            ozon_client_id="",
            ozon_api_key="",
        )

    @patch("marketplaces.views.request_json")
    def test_sync_catalog_yandex_does_not_call_ozon(self, mocked):
        mocked.return_value = {
            "status": "OK",
            "result": {
                "paging": {},
                "offers": [
                    {"offerId": "YM-1", "basicPrice": {"value": 100}, "status": "PUBLISHED"},
                    {"offerId": "YM-2", "campaignPrice": {"value": 200}, "status": "PUBLISHED"},
                ],
            },
        }
        res = self.api.post(
            "/api/marketplaces/products/sync-catalog/",
            {"marketplace": "yandex", "limit": 50},
            format="json",
        )
        self.assertEqual(res.status_code, 200, getattr(res, "data", res.content[:300]))
        self.assertEqual(res.data.get("marketplace"), "yandex")
        self.assertEqual(res.data.get("created"), 2)
        mocked.assert_called()
        for call in mocked.call_args_list:
            kwargs = call.kwargs
            self.assertEqual(kwargs.get("marketplace"), "yandex")
            self.assertNotIn("ozon.ru", kwargs.get("url") or "")
            self.assertIn("partner.market.yandex.ru", kwargs.get("url") or "")
            headers = kwargs.get("headers") or {}
            self.assertEqual(headers.get("Api-Key"), "ym-secret")
            self.assertNotIn("Client-Id", headers)
        self.assertEqual(
            MarketplaceProductHistory.objects.filter(provider=self.provider, marketplace="yandex").count(),
            2,
        )

    def test_sync_catalog_yandex_without_key_errors_without_ozon(self):
        self.settings_obj.yandex_market_api_key = ""
        self.settings_obj.save(update_fields=["yandex_market_api_key", "updated_at"])
        with patch("marketplaces.views.request_json") as mocked:
            res = self.api.post(
                "/api/marketplaces/products/sync-catalog/",
                {"marketplace": "yandex"},
                format="json",
            )
            mocked.assert_not_called()
        self.assertEqual(res.status_code, 400)
        self.assertIn("Яндекс", str(res.data.get("detail") or ""))

    def test_sync_catalog_yandex_without_campaign_errors(self):
        self.settings_obj.yandex_market_campaign_id = ""
        self.settings_obj.save(update_fields=["yandex_market_campaign_id", "updated_at"])
        with patch("marketplaces.views.request_json") as mocked:
            res = self.api.post(
                "/api/marketplaces/products/sync-catalog/",
                {"marketplace": "yandex"},
                format="json",
            )
            mocked.assert_not_called()
        self.assertEqual(res.status_code, 400)
        self.assertIn("Campaign ID", str(res.data.get("detail") or ""))

    @patch("marketplaces.views.request_json")
    def test_fetch_product_yandex(self, mocked):
        mocked.return_value = {
            "result": {"offers": [{"offerId": "A-9", "basicPrice": {"value": 50}}]},
        }
        res = self.api.post(
            "/api/marketplaces/products/fetch/",
            {"marketplace": "yandex", "offer_id": "A-9"},
            format="json",
        )
        self.assertEqual(res.status_code, 200, getattr(res, "data", res.content[:300]))
        self.assertEqual(res.data["product"]["offer_id"], "A-9")
        kwargs = mocked.call_args.kwargs
        self.assertEqual(kwargs["marketplace"], "yandex")
        self.assertIn("/campaigns/555001/offers", kwargs["url"])
        self.assertEqual(kwargs["json_body"], {"offerIds": ["A-9"]})

    @patch("marketplaces.views.request_json")
    def test_call_products_list_strips_ozon_body_and_uses_query_limit(self, mocked):
        mocked.return_value = {"status": "OK", "result": {"offers": []}}
        res = self.api.post(
            "/api/marketplaces/call/",
            {
                "marketplace": "yandex",
                "action": "products.list",
                "payload": {"filter": {"visibility": "ALL"}, "last_id": "", "limit": 10},
            },
            format="json",
        )
        self.assertEqual(res.status_code, 200, getattr(res, "data", res.content[:300]))
        kwargs = mocked.call_args.kwargs
        self.assertEqual(kwargs["marketplace"], "yandex")
        self.assertIn("/campaigns/555001/offers", kwargs["url"])
        self.assertEqual(kwargs["json_body"], {})
        self.assertEqual((kwargs.get("params") or {}).get("limit"), 10)
        self.assertNotIn("ozon.ru", kwargs["url"])

    @patch("marketplaces.views.request_json")
    def test_call_orders_list_maps_pagesize_to_limit(self, mocked):
        mocked.return_value = {"status": "OK", "result": {"orders": []}}
        res = self.api.post(
            "/api/marketplaces/call/",
            {
                "marketplace": "yandex",
                "action": "orders.list",
                "payload": {"status": "PROCESSING", "pageSize": 25},
            },
            format="json",
        )
        self.assertEqual(res.status_code, 200, getattr(res, "data", res.content[:300]))
        kwargs = mocked.call_args.kwargs
        self.assertEqual(kwargs["method"], "GET")
        params = kwargs.get("params") or {}
        self.assertEqual(params.get("limit"), 25)
        self.assertNotIn("pageSize", params)

    def test_import_yandex_rejected_without_ozon_call(self):
        with patch("marketplaces.views.request_json") as mocked:
            res = self.api.post(
                "/api/marketplaces/products/import/",
                {
                    "marketplace": "yandex",
                    "products": [{"offer_id": "X", "name": "T", "images": [{"url": "https://cdn.example/a.jpg"}]}],
                },
                format="json",
            )
            mocked.assert_not_called()
        self.assertEqual(res.status_code, 400)
        self.assertIn("Яндекс", str(res.data.get("detail") or ""))

    @patch("marketplaces.views.request_json")
    def test_verify_yandex_autofills_campaign_id(self, mocked):
        self.settings_obj.yandex_market_campaign_id = ""
        self.settings_obj.save(update_fields=["yandex_market_campaign_id", "updated_at"])
        mocked.return_value = {
            "campaigns": [
                {"id": 777001, "domain": "shop.example", "business": {"name": "Demo"}},
            ]
        }
        res = self.api.post("/api/marketplaces/settings/verify/", {}, format="json")
        self.assertEqual(res.status_code, 200, getattr(res, "data", res.content[:300]))
        self.assertTrue(res.data.get("ok"))
        self.assertEqual(str(res.data.get("yandex_campaign_id")), "777001")
        self.settings_obj.refresh_from_db()
        self.assertEqual(self.settings_obj.yandex_market_campaign_id, "777001")
        kwargs = mocked.call_args.kwargs
        self.assertEqual(kwargs.get("marketplace"), "yandex")
        self.assertIn("/campaigns", kwargs.get("url") or "")
