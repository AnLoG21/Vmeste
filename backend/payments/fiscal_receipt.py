"""Сборка объекта receipt для ЮKassa (54‑ФЗ)."""

from __future__ import annotations

import re
from decimal import Decimal
from typing import Any


class FiscalReceiptError(ValueError):
    """Нет данных для фискального чека (контакт клиента и т.п.)."""


def normalize_phone_for_receipt(phone: str) -> str:
    digits = re.sub(r"\D+", "", phone or "")
    if digits.startswith("8") and len(digits) == 11:
        digits = "7" + digits[1:]
    if digits.startswith("7") and len(digits) == 11:
        return digits
    if len(digits) == 10:
        return "7" + digits
    return ""


def moy_nalog_blocks_yookassa_receipt(provider) -> bool:
    try:
        from moy_nalog.models import MoyNalogAccount
    except Exception:
        return False
    account = MoyNalogAccount.objects.filter(provider_id=provider.pk, enabled=True).first()
    return bool(account and account.is_connected)


def fiscal_config_for_provider(provider) -> dict | None:
    """
    Если нужно передать receipt в ЮKassa — {tax_system_code, vat_code}.
    Иначе None (фискализация выкл. или активен «Мой налог»).
    """
    from booking.models import ProviderAcquiring

    acq = ProviderAcquiring.objects.filter(provider_id=provider.pk).first()
    if not acq or not acq.fiscal_receipts_enabled:
        return None
    if moy_nalog_blocks_yookassa_receipt(provider):
        return None
    sno = int(acq.fiscal_tax_system_code or 2)
    vat = int(acq.fiscal_vat_code or 6)
    if sno < 1 or sno > 6:
        sno = 2
    if vat < 1 or vat > 6:
        vat = 6
    return {"tax_system_code": sno, "vat_code": vat}


def build_yookassa_receipt(
    *,
    customer_email: str = "",
    customer_phone: str = "",
    items: list[dict],
    tax_system_code: int,
) -> dict:
    customer: dict[str, str] = {}
    email = (customer_email or "").strip()
    phone = normalize_phone_for_receipt(customer_phone or "")
    if email:
        customer["email"] = email
    if phone:
        customer["phone"] = phone
    if not customer:
        raise FiscalReceiptError("Для фискального чека укажите email или телефон клиента.")
    if not items:
        raise FiscalReceiptError("В чеке нет позиций.")
    receipt_items = []
    for raw in items:
        amount_value = f"{Decimal(str(raw['amount'])):.2f}"
        qty = f"{Decimal(str(raw.get('quantity', '1'))):.2f}"
        receipt_items.append(
            {
                "description": str(raw["description"])[:128],
                "quantity": qty,
                "amount": {"value": amount_value, "currency": "RUB"},
                "vat_code": int(raw["vat_code"]),
                "payment_mode": str(raw.get("payment_mode") or "full_payment"),
                "payment_subject": str(raw.get("payment_subject") or "service"),
            }
        )
    return {
        "customer": customer,
        "items": receipt_items,
        "tax_system_code": int(tax_system_code),
    }


def _money(value) -> Decimal:
    return Decimal(str(value or 0)).quantize(Decimal("0.01"))


def receipt_for_cafe_order(order, *, tax_system_code: int, vat_code: int) -> dict:
    items: list[dict[str, Any]] = []
    for row in order.items.all():
        qty = max(1, int(row.quantity or 1))
        unit = _money(getattr(row, "unit_price", None))
        if unit <= 0:
            line_total = _money(row.line_total)
            if line_total <= 0:
                continue
            unit = (line_total / Decimal(qty)).quantize(Decimal("0.01"))
        if unit <= 0:
            continue
        items.append(
            {
                "description": (row.name or "Позиция меню")[:128],
                "quantity": str(qty),
                "amount": f"{unit:.2f}",
                "vat_code": vat_code,
                "payment_mode": "full_payment",
                "payment_subject": "commodity",
            }
        )
    delivery = _money(getattr(order, "delivery_fee", 0))
    if delivery > 0:
        items.append(
            {
                "description": "Доставка",
                "quantity": "1",
                "amount": f"{delivery:.2f}",
                "vat_code": vat_code,
                "payment_mode": "full_payment",
                "payment_subject": "service",
            }
        )
    tip = _money(getattr(order, "tip_amount", 0))
    if tip > 0:
        items.append(
            {
                "description": "Чаевые",
                "quantity": "1",
                "amount": f"{tip:.2f}",
                "vat_code": vat_code,
                "payment_mode": "full_payment",
                "payment_subject": "service",
            }
        )
    if getattr(order, "include_service_charge", False):
        sc = _money(getattr(order, "service_charge_amount", 0))
        if sc > 0:
            items.append(
                {
                    "description": "Сервисный сбор",
                    "quantity": "1",
                    "amount": f"{sc:.2f}",
                    "vat_code": vat_code,
                    "payment_mode": "full_payment",
                    "payment_subject": "service",
                }
            )
    email = (getattr(order, "guest_email", None) or "").strip()
    phone = (getattr(order, "guest_phone", None) or "").strip()
    client = getattr(order, "client", None)
    if client is not None:
        if not email:
            email = (getattr(client, "email", None) or "").strip()
        if not phone:
            phone = (getattr(client, "phone", None) or "").strip()
    return build_yookassa_receipt(
        customer_email=email,
        customer_phone=phone,
        items=items,
        tax_system_code=tax_system_code,
    )


def receipt_for_booking_prepay(booking, *, amount, tax_system_code: int, vat_code: int) -> dict:
    service_name = getattr(getattr(booking, "service", None), "name", None) or "Предоплата записи"
    pay_amount = _money(amount)
    items = [
        {
            "description": str(service_name)[:128],
            "quantity": "1",
            "amount": f"{pay_amount:.2f}",
            "vat_code": vat_code,
            "payment_mode": "full_prepayment",
            "payment_subject": "service",
        }
    ]
    client = getattr(booking, "client", None)
    email = (getattr(client, "email", None) or "").strip() if client else ""
    phone = (getattr(client, "phone", None) or "").strip() if client else ""
    return build_yookassa_receipt(
        customer_email=email,
        customer_phone=phone,
        items=items,
        tax_system_code=tax_system_code,
    )
