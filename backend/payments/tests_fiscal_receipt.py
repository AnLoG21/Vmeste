"""Fiscal receipt builder + Moy Nalog mutual exclusion."""

from decimal import Decimal
from unittest.mock import patch

from django.test import TestCase, override_settings

from cafe.models import CafeMenuCategory, CafeMenuItem, CafeOrder, CafeOrderItem
from catalog.models import Service
from moy_nalog.crypto import encrypt_secret
from moy_nalog.models import MoyNalogAccount
from users.models import User

from booking.acquiring import attach_prepay_if_needed
from booking.models import AvailabilitySlot, Booking, ProviderAcquiring
from payments.fiscal_receipt import (
    FiscalReceiptError,
    build_yookassa_receipt,
    fiscal_config_for_provider,
    receipt_for_booking_prepay,
    receipt_for_cafe_order,
)
from payments.gateway import create_org_payment


class FiscalReceiptBuilderTests(TestCase):
    def test_build_requires_customer_contact(self):
        with self.assertRaises(FiscalReceiptError):
            build_yookassa_receipt(
                customer_email="",
                customer_phone="",
                items=[
                    {
                        "description": "Услуга",
                        "quantity": "1",
                        "amount": "100.00",
                        "vat_code": 6,
                    }
                ],
                tax_system_code=2,
            )

    def test_build_normalizes_phone(self):
        receipt = build_yookassa_receipt(
            customer_email="",
            customer_phone="+7 (900) 123-45-67",
            items=[
                {
                    "description": "Услуга",
                    "quantity": "1",
                    "amount": "100.00",
                    "vat_code": 6,
                    "payment_mode": "full_payment",
                    "payment_subject": "service",
                }
            ],
            tax_system_code=2,
        )
        self.assertEqual(receipt["customer"]["phone"], "79001234567")
        self.assertEqual(receipt["tax_system_code"], 2)
        self.assertEqual(receipt["items"][0]["vat_code"], 6)


class FiscalConfigExclusionTests(TestCase):
    def setUp(self):
        self.provider = User.objects.create_user(
            username="fiscal-cfg-provider",
            password="x",
            role=User.Role.PROVIDER,
            provider_sphere=User.ProviderSphere.HAIR_SALON,
        )
        self.acq = ProviderAcquiring.objects.create(
            provider=self.provider,
            fiscal_receipts_enabled=True,
            fiscal_tax_system_code=2,
            fiscal_vat_code=6,
        )

    def test_enabled_without_moy_nalog(self):
        cfg = fiscal_config_for_provider(self.provider)
        self.assertEqual(cfg, {"tax_system_code": 2, "vat_code": 6})

    def test_moy_nalog_blocks_yookassa_receipt(self):
        MoyNalogAccount.objects.create(
            provider=self.provider,
            enabled=True,
            device_id="device-1",
            refresh_token_enc=encrypt_secret("refresh"),
            access_token_enc=encrypt_secret("access"),
        )
        self.assertIsNone(fiscal_config_for_provider(self.provider))

    def test_disabled_returns_none(self):
        self.acq.fiscal_receipts_enabled = False
        self.acq.save(update_fields=["fiscal_receipts_enabled"])
        self.assertIsNone(fiscal_config_for_provider(self.provider))


class CreateOrgPaymentReceiptPassthroughTests(TestCase):
    @override_settings(FRONTEND_URL="https://vsevmeste.space")
    @patch("payments.gateway.yookassa_create")
    def test_receipt_passed_to_yookassa(self, mock_yk):
        mock_yk.return_value = {
            "id": "yk-r-1",
            "status": "pending",
            "confirmation": {"confirmation_url": "https://yookassa.test/pay"},
        }
        receipt = {
            "customer": {"email": "a@b.c"},
            "items": [],
            "tax_system_code": 2,
        }
        out = create_org_payment(
            provider_code="yookassa",
            creds={"shop_id": "shop", "secret_key": "secret"},
            amount="150.00",
            description="Тест",
            return_url="https://vsevmeste.space/pay",
            receipt=receipt,
        )
        self.assertEqual(out["id"], "yk-r-1")
        self.assertEqual(mock_yk.call_args.kwargs.get("receipt"), receipt)


class BookingPrepayFiscalTests(TestCase):
    def setUp(self):
        self.provider = User.objects.create_user(
            username="fiscal-booking-prov",
            password="x",
            role=User.Role.PROVIDER,
            provider_sphere=User.ProviderSphere.HAIR_SALON,
        )
        self.client_user = User.objects.create_user(
            username="fiscal-booking-client",
            password="x",
            role=User.Role.CLIENT,
            email="client@example.com",
            phone="+79001112233",
        )
        self.service = Service.objects.create(
            provider=self.provider,
            name="Маникюр",
            duration_minutes=60,
            price=Decimal("1000.00"),
            is_active=True,
        )
        from django.utils import timezone
        from datetime import timedelta

        start = timezone.now() + timedelta(hours=3)
        slot = AvailabilitySlot.objects.create(
            provider=self.provider,
            starts_at=start,
            ends_at=start + timedelta(minutes=60),
            is_booked=True,
        )
        self.booking = Booking.objects.create(
            provider=self.provider,
            client=self.client_user,
            service=self.service,
            slot=slot,
            status=Booking.Status.NEW,
        )
        ProviderAcquiring.objects.create(
            provider=self.provider,
            prepay_mode=ProviderAcquiring.PrepayMode.FULL,
            yookassa_shop_id="shop",
            yookassa_secret_key="secret",
            fiscal_receipts_enabled=True,
            fiscal_tax_system_code=2,
            fiscal_vat_code=6,
        )

    @patch("booking.acquiring.create_org_payment")
    def test_attach_prepay_sends_receipt(self, mock_pay):
        mock_pay.return_value = {
            "id": "yk-b-1",
            "confirmation_url": "https://pay.example/b",
            "provider": "yookassa",
        }
        attach_prepay_if_needed(self.booking)
        mock_pay.assert_called_once()
        receipt = mock_pay.call_args.kwargs.get("receipt")
        self.assertIsNotNone(receipt)
        self.assertEqual(receipt["customer"]["email"], "client@example.com")
        self.assertEqual(receipt["items"][0]["payment_mode"], "full_prepayment")

    @patch("booking.acquiring.create_org_payment")
    def test_moy_nalog_skips_receipt(self, mock_pay):
        MoyNalogAccount.objects.create(
            provider=self.provider,
            enabled=True,
            device_id="d1",
            refresh_token_enc=encrypt_secret("r"),
            access_token_enc=encrypt_secret("a"),
        )
        mock_pay.return_value = {
            "id": "yk-b-2",
            "confirmation_url": "https://pay.example/b2",
            "provider": "yookassa",
        }
        attach_prepay_if_needed(self.booking)
        self.assertIsNone(mock_pay.call_args.kwargs.get("receipt"))

    def test_receipt_for_booking_helper(self):
        receipt = receipt_for_booking_prepay(
            self.booking,
            amount=Decimal("1000.00"),
            tax_system_code=2,
            vat_code=6,
        )
        self.assertEqual(receipt["items"][0]["amount"]["value"], "1000.00")


class CafeOrderFiscalReceiptTests(TestCase):
    def setUp(self):
        self.provider = User.objects.create_user(
            username="fiscal-cafe-prov",
            password="x",
            role=User.Role.PROVIDER,
            provider_sphere=User.ProviderSphere.CAFE_RESTAURANT,
        )
        cat = CafeMenuCategory.objects.create(provider=self.provider, name="Супы")
        item = CafeMenuItem.objects.create(
            category=cat,
            name="Борщ",
            price=Decimal("500.00"),
            is_active=True,
            is_available=True,
        )
        self.order = CafeOrder.objects.create(
            provider=self.provider,
            mode=CafeOrder.Mode.TAKEAWAY,
            pay_method=CafeOrder.PayMethod.ONLINE,
            status=CafeOrder.Status.AWAITING_PAYMENT,
            guest_phone="+79001234567",
            guest_email="guest@example.com",
            items_total=Decimal("500.00"),
            total=Decimal("500.00"),
        )
        CafeOrderItem.objects.create(
            order=self.order,
            menu_item=item,
            name="Борщ",
            unit_price=Decimal("500.00"),
            quantity=1,
        )

    def test_receipt_for_cafe_order(self):
        receipt = receipt_for_cafe_order(self.order, tax_system_code=2, vat_code=6)
        self.assertEqual(receipt["customer"]["email"], "guest@example.com")
        self.assertEqual(receipt["items"][0]["description"], "Борщ")
        self.assertEqual(receipt["items"][0]["payment_subject"], "commodity")
