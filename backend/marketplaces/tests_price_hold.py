"""Tests for auto price hold: planning, apply, logs, email alerts, API drift."""

from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import SimpleTestCase, TestCase, override_settings
from rest_framework.test import APIRequestFactory, force_authenticate

from marketplaces.clients import MarketplaceError, OZON_ACTIONS, WB_ACTIONS, parse_wb_card
from marketplaces.health import REQUIRED_OZON_PATHS, REQUIRED_WB_PATHS, structural_audit
from marketplaces.models import MarketplaceApiLog, MarketplaceProductHistory, MarketplaceRepriceLog, MarketplaceSettings
from marketplaces.price_hold import (
    _active_rules,
    _split_rules_by_marketplace,
    collect_price_hold_failures,
    plan_and_apply_ozon_hold,
    plan_and_apply_wb_hold,
    run_price_hold_all,
    run_price_hold_for_settings,
    send_price_hold_failure_email,
    structural_price_hold_failures,
)
from marketplaces.views import MarketplaceSppPlanView


User = get_user_model()


class ParseWbCardTests(SimpleTestCase):
    def test_flat_card_with_photos(self):
        product = parse_wb_card(
            {
                "nmID": 111,
                "imtID": 222,
                "vendorCode": "SKU-RED",
                "title": "Футболка",
                "photos": [{"big": "https://cdn.example/a.jpg"}],
                "sizes": [{"price": 1500, "skus": ["4600000000001"]}],
            }
        )
        self.assertEqual(product["offer_id"], "SKU-RED")
        self.assertEqual(product["nm_id"], 111)
        self.assertEqual(product["imt_id"], 222)
        self.assertEqual(product["variant_group_id"], "222")
        self.assertTrue(product["images"][0]["url"].startswith("https://"))


class SplitRulesByMarketplaceTests(SimpleTestCase):
    def test_explicit_marketplace_and_skips_yandex(self):
        provider = MagicMock()
        settings_obj = MagicMock()
        settings_obj.has_wb.return_value = True
        settings_obj.has_ozon.return_value = True
        settings_obj.has_yandex_market.return_value = True
        active = [
            {"offer_id": "O1", "marketplace": "ozon", "target_buyer_price": 100, "enabled": True},
            {"offer_id": "W1", "nm_id": "11", "marketplace": "wildberries", "target_buyer_price": 200, "enabled": True},
            {"offer_id": "Y1", "marketplace": "yandex", "target_buyer_price": 300, "enabled": True},
        ]
        with patch("marketplaces.price_hold.MarketplaceProductHistory.objects") as hist:
            hist.filter.return_value.exists.return_value = False
            wb_only, ozon_only = _split_rules_by_marketplace(provider, settings_obj, active)
        self.assertEqual([r["offer_id"] for r in ozon_only], ["O1"])
        self.assertEqual([r["offer_id"] for r in wb_only], ["W1"])


class ActiveRulesTests(SimpleTestCase):
    def test_filters_disabled_and_zero_target(self):
        s = MagicMock()
        s.spp_rules = [
            {"offer_id": "A", "target_buyer_price": 100, "enabled": True},
            {"offer_id": "B", "target_buyer_price": 0, "enabled": True},
            {"offer_id": "C", "target_buyer_price": 200, "enabled": False},
            {"offer_id": "D", "target_buyer_price": "bad"},
        ]
        rules = _active_rules(s)
        self.assertEqual([r["offer_id"] for r in rules], ["A"])


class StructuralPriceHoldPathsTests(SimpleTestCase):
    def test_required_paths_present(self):
        self.assertIn("products.prices", REQUIRED_OZON_PATHS)
        self.assertIn("products.moveNm", REQUIRED_WB_PATHS)
        self.assertIn("products.prices_list", REQUIRED_WB_PATHS)
        self.assertIn("products.moveNm", WB_ACTIONS)
        self.assertIn("/content/v2/cards/moveNm", WB_ACTIONS["products.moveNm"][1])
        self.assertIn("/v1/product/import/prices", OZON_ACTIONS["products.prices"][1])

    def test_structural_audit_includes_price_hold_paths(self):
        fails = [c for c in structural_audit() if not c.get("ok")]
        self.assertEqual(fails, [], fails)

    def test_structural_price_hold_failures_empty_when_ok(self):
        self.assertEqual(structural_price_hold_failures(), [])


class CollectFailuresTests(SimpleTestCase):
    def test_collects_push_and_crash(self):
        failures = collect_price_hold_failures(
            [
                {"ok": False, "provider_id": 1, "error": "boom"},
                {
                    "ok": True,
                    "provider_id": 2,
                    "errors": 1,
                    "details": {
                        "wb": {"applied": [{"offer_id": "X", "error": "401"}]},
                        "ozon": {"applied": [{"applied": True}]},
                    },
                },
            ]
        )
        self.assertEqual(len(failures), 2)
        self.assertEqual(failures[0]["check"], "price_hold_crash")
        self.assertEqual(failures[1]["marketplace"], "wildberries")


class PriceHoldEmailTests(SimpleTestCase):
    def setUp(self):
        cache.clear()

    @override_settings(MARKETPLACE_HEALTH_EMAIL="ops@example.com")
    @patch("users.email_service._send_branded", return_value=True)
    def test_sends_email_once_then_dedups(self, send_mock):
        failures = [{"marketplace": "wildberries", "check": "price_hold_push", "detail": "403 forbidden"}]
        self.assertTrue(send_price_hold_failure_email(failures, meta={"accounts": 1}))
        self.assertFalse(send_price_hold_failure_email(failures, meta={"accounts": 1}))
        self.assertEqual(send_mock.call_count, 1)
        self.assertIn("ops@example.com", send_mock.call_args.kwargs["to"])
        self.assertIn("Удержание цены", send_mock.call_args.kwargs["subject"])

    def test_no_email_without_failures(self):
        self.assertFalse(send_price_hold_failure_email([]))


class PriceHoldWbApplyTests(TestCase):
    def setUp(self):
        self.provider = User.objects.create_user(
            username="mp_hold_wb",
            email="hold_wb@example.com",
            password="test-pass-123",
            role=User.Role.PROVIDER,
            provider_sphere=User.ProviderSphere.MARKETPLACES,
        )
        self.settings = MarketplaceSettings.objects.create(
            provider=self.provider,
            environment="prod",
            wb_api_key="wb-test-key",
            spp_reprice_enabled=True,
            spp_rules=[
                {
                    "offer_id": "SKU-1",
                    "nm_id": "123",
                    "target_buyer_price": 800,
                    "spp_percent": 20,
                    "enabled": True,
                }
            ],
        )
        MarketplaceProductHistory.objects.create(
            provider=self.provider,
            marketplace="wildberries",
            offer_id="SKU-1",
            product_data={"offer_id": "SKU-1", "nm_id": 123, "price": "900"},
            status="synced",
        )

    @patch("marketplaces.price_hold.request_json")
    def test_wb_plan_and_apply_pushes_price(self, mock_req):
        mock_req.side_effect = [
            {"data": {"listGoods": [{"nmID": 123, "price": 900, "discount": 0}]}},
            {"ok": True},
        ]
        result = plan_and_apply_wb_hold(self.provider, self.settings, apply=True)
        self.assertTrue(any(p.get("needs_change") for p in result["plans"]))
        self.assertTrue(any(a.get("applied") for a in result["applied"]))
        self.assertTrue(MarketplaceRepriceLog.objects.filter(provider=self.provider, applied=True).exists())
        # Second call is products.prices upload
        self.assertEqual(mock_req.call_count, 2)
        upload = mock_req.call_args_list[1]
        self.assertEqual(upload.kwargs["json_body"]["data"][0]["price"], 1000)

    @patch("marketplaces.price_hold.request_json", side_effect=MarketplaceError("obsolete method", status_code=400))
    def test_wb_prices_list_error_writes_api_log(self, _mock_req):
        plan_and_apply_wb_hold(self.provider, self.settings, apply=False)
        self.assertTrue(
            MarketplaceApiLog.objects.filter(
                provider=self.provider, marketplace="wildberries", error_message__icontains="obsolete"
            ).exists()
        )

    @patch("marketplaces.price_hold.request_json")
    def test_wb_push_error_logs_and_marks_reprice(self, mock_req):
        mock_req.side_effect = [
            {"data": {"listGoods": [{"nmID": 123, "price": 900}]}},
            MarketplaceError("API changed", status_code=404),
        ]
        result = plan_and_apply_wb_hold(self.provider, self.settings, apply=True)
        self.assertTrue(any(a.get("error") for a in result["applied"]))
        self.assertTrue(
            MarketplaceApiLog.objects.filter(provider=self.provider, error_message__icontains="API changed").exists()
        )
        self.assertTrue(
            MarketplaceRepriceLog.objects.filter(provider=self.provider, applied=False).exists()
        )


class PriceHoldOzonApplyTests(TestCase):
    def setUp(self):
        self.provider = User.objects.create_user(
            username="mp_hold_oz",
            email="hold_oz@example.com",
            password="test-pass-123",
            role=User.Role.PROVIDER,
            provider_sphere=User.ProviderSphere.MARKETPLACES,
        )
        self.settings = MarketplaceSettings.objects.create(
            provider=self.provider,
            environment="prod",
            ozon_client_id="1",
            ozon_api_key="oz-key",
            spp_reprice_enabled=True,
            price_protect_enabled=True,
            ozon_disable_auto_actions=True,
            spp_rules=[{"offer_id": "OZ-1", "target_buyer_price": 1290, "enabled": True}],
        )
        MarketplaceProductHistory.objects.create(
            provider=self.provider,
            marketplace="ozon",
            offer_id="OZ-1",
            product_data={"offer_id": "OZ-1", "product_id": 55, "price": "1100"},
            status="synced",
        )

    @patch("marketplaces.price_hold.request_json", return_value={"result": []})
    def test_ozon_apply_sets_min_price_and_disables_auto(self, mock_req):
        result = plan_and_apply_ozon_hold(self.provider, self.settings, apply=True)
        self.assertTrue(any(a.get("applied") for a in result["applied"]))
        payload = mock_req.call_args.kwargs["json_body"]["prices"][0]
        self.assertEqual(payload["price"], "1290")
        self.assertEqual(payload["auto_action_enabled"], "DISABLED")
        self.assertIn("min_price", payload)


class RunPriceHoldSettingsTests(TestCase):
    def setUp(self):
        self.provider = User.objects.create_user(
            username="mp_hold_run",
            email="hold_run@example.com",
            password="test-pass-123",
            role=User.Role.PROVIDER,
            provider_sphere=User.ProviderSphere.MARKETPLACES,
        )

    def test_skips_when_disabled(self):
        s = MarketplaceSettings.objects.create(
            provider=self.provider, environment="prod", spp_reprice_enabled=False
        )
        self.assertEqual(run_price_hold_for_settings(s)["skipped"], "disabled")

    def test_skips_sandbox(self):
        s = MarketplaceSettings.objects.create(
            provider=self.provider, environment="sandbox", spp_reprice_enabled=True
        )
        self.assertEqual(run_price_hold_for_settings(s)["skipped"], "sandbox")


class RunPriceHoldAllAlertTests(TestCase):
    def setUp(self):
        cache.clear()
        self.provider = User.objects.create_user(
            username="mp_hold_all",
            email="hold_all@example.com",
            password="test-pass-123",
            role=User.Role.PROVIDER,
            provider_sphere=User.ProviderSphere.MARKETPLACES,
        )
        MarketplaceSettings.objects.create(
            provider=self.provider,
            environment="prod",
            wb_api_key="wb",
            spp_reprice_enabled=True,
            spp_rules=[
                {"offer_id": "S", "nm_id": "9", "target_buyer_price": 500, "spp_percent": 10, "enabled": True}
            ],
        )
        MarketplaceProductHistory.objects.create(
            provider=self.provider,
            marketplace="wildberries",
            offer_id="S",
            product_data={"nm_id": 9, "price": "400"},
            status="synced",
        )

    @override_settings(MARKETPLACE_HEALTH_EMAIL="ops@example.com")
    @patch("users.email_service._send_branded", return_value=True)
    @patch("marketplaces.price_hold.request_json")
    def test_tick_emails_on_push_failure(self, mock_req, send_mock):
        mock_req.side_effect = [
            {"data": {"listGoods": [{"nmID": 9, "price": 400}]}},
            MarketplaceError("method deprecated", status_code=400),
        ]
        result = run_price_hold_all(apply=True, limit=10)
        self.assertFalse(result["ok"])
        self.assertTrue(result["emailed"])
        self.assertGreaterEqual(len(result["failures"]), 1)
        send_mock.assert_called_once()
        self.assertIn("Удержание цены", send_mock.call_args.kwargs["subject"])


class PriceHoldApiViewTests(TestCase):
    def setUp(self):
        self.factory = APIRequestFactory()
        self.provider = User.objects.create_user(
            username="mp_hold_api",
            email="hold_api@example.com",
            password="test-pass-123",
            role=User.Role.PROVIDER,
            provider_sphere=User.ProviderSphere.MARKETPLACES,
        )
        MarketplaceSettings.objects.create(
            provider=self.provider,
            environment="sandbox",
            spp_reprice_enabled=True,
            spp_rules=[{"offer_id": "A", "nm_id": "1", "target_buyer_price": 100, "spp_percent": 0, "enabled": True}],
        )

    @patch("marketplaces.price_hold.plan_and_apply_wb_hold")
    @patch("marketplaces.price_hold.plan_and_apply_ozon_hold")
    def test_spp_plan_view_returns_combined(self, oz_mock, wb_mock):
        wb_mock.return_value = {"plans": [{"offer_id": "A"}], "applied": [], "sandbox": True}
        oz_mock.return_value = {"plans": [], "applied": [], "sandbox": True}
        req = self.factory.post("/api/marketplaces/reprice/spp/", {"apply": False}, format="json")
        force_authenticate(req, user=self.provider)
        resp = MarketplaceSppPlanView.as_view()(req)
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(len(resp.data["plans"]), 1)

    def test_spp_plan_view_rejects_yandex(self):
        req = self.factory.post(
            "/api/marketplaces/reprice/spp/",
            {"apply": False, "marketplace": "yandex"},
            format="json",
        )
        force_authenticate(req, user=self.provider)
        resp = MarketplaceSppPlanView.as_view()(req)
        self.assertEqual(resp.status_code, 400)
        self.assertIn("Яндекс", str(resp.data.get("detail") or ""))


class PriceHoldBeatTaskTests(SimpleTestCase):
    def test_task_name_registered(self):
        from marketplaces.tasks import price_hold_tick_task

        self.assertEqual(price_hold_tick_task.name, "marketplaces.price_hold_tick")
