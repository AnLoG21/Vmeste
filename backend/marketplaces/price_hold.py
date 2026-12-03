"""Periodic / on-demand price hold: keep buyer-facing price at target despite MP discounts."""

from __future__ import annotations

import logging
from typing import Any

from .clients import (
    MarketplaceError,
    OZON_ACTIONS,
    WB_ACTIONS,
    ozon_headers,
    request_json,
    resolve_url,
    wb_headers,
)
from .models import MarketplaceProductHistory, MarketplaceRepriceLog, MarketplaceSettings
from .spp_reprice import plan_spp_update

logger = logging.getLogger(__name__)


def _active_rules(settings_obj: MarketplaceSettings, rules: list | None = None) -> list[dict]:
    raw = rules if isinstance(rules, list) else (settings_obj.spp_rules or [])
    out = []
    for item in raw:
        if not isinstance(item, dict):
            continue
        if item.get("enabled") is False:
            continue
        try:
            target = float(item.get("target_buyer_price") or 0)
        except (TypeError, ValueError):
            target = 0
        if target <= 0:
            continue
        out.append(item)
    return out


def _fetch_wb_observations(provider, settings_obj: MarketplaceSettings, rules: list[dict]) -> dict[str, dict]:
    obs_by_key: dict[str, dict] = {}
    nm_need: list[int] = []
    for rule in rules:
        nm = str(rule.get("nm_id") or "").strip()
        if not nm:
            continue
        try:
            nm_need.append(int(nm))
        except (TypeError, ValueError):
            continue
    if not nm_need or not settings_obj.has_wb():
        return obs_by_key
    try:
        price_resp = request_json(
            provider=provider,
            marketplace="wildberries",
            method="POST",
            url=resolve_url(WB_ACTIONS["products.prices_list"][1], {}),
            headers=wb_headers(settings_obj),
            json_body={"nmID": nm_need[:1000]},
        )
    except MarketplaceError as exc:
        logger.warning("price hold: WB prices_list failed: %s", exc)
        return obs_by_key

    goods = (
        (price_resp.get("data") or {}).get("listGoods")
        or price_resp.get("listGoods")
        or price_resp.get("data")
        or []
    )
    if isinstance(goods, dict):
        goods = goods.get("listGoods") or []
    for g in goods if isinstance(goods, list) else []:
        if not isinstance(g, dict):
            continue
        nm = str(g.get("nmID") or g.get("nmId") or "")
        sizes = g.get("sizes") or []
        price = g.get("price") or g.get("discountPrice")
        club = g.get("clubDiscountedPrice")
        if price in (None, "") and sizes and isinstance(sizes[0], dict):
            price = sizes[0].get("price") or sizes[0].get("discountedPrice")
            if club in (None, ""):
                club = sizes[0].get("clubDiscountedPrice")
        try:
            price_f = float(price or 0)
        except (TypeError, ValueError):
            price_f = 0
        try:
            club_f = float(club or 0)
        except (TypeError, ValueError):
            club_f = 0
        disc = g.get("discount") or 0
        # Infer SPP-like gap when club/discounted client price is below supplier list
        spp_inferred = 0.0
        client = club_f if club_f > 0 else 0.0
        if price_f > 0 and client > 0 and client < price_f:
            spp_inferred = round((1 - client / price_f) * 100, 2)
        obs_by_key[nm] = {
            "nm_id": nm,
            "current_price": price_f,
            "supplier_price": price_f,
            "client_price": client or price_f,
            "spp_percent": spp_inferred if spp_inferred > 0 else None,
            "supplier_discount": disc,
        }
    return obs_by_key


def _obs_for_rule(provider, rule: dict, obs_by_key: dict[str, dict]) -> dict:
    key = str(rule.get("offer_id") or rule.get("nm_id") or "").strip()
    nm = str(rule.get("nm_id") or "").strip()
    obs = dict(obs_by_key.get(key) or obs_by_key.get(nm) or {})
    # Fill spp from rule when live inference missing
    if obs.get("spp_percent") in (None, "", 0, 0.0):
        try:
            obs["spp_percent"] = float(rule.get("spp_percent") or 0)
        except (TypeError, ValueError):
            obs["spp_percent"] = 0
    if not obs.get("current_price") and rule.get("offer_id"):
        hist = MarketplaceProductHistory.objects.filter(
            provider=provider, marketplace="wildberries", offer_id=rule.get("offer_id")
        ).first()
        if hist and isinstance(hist.product_data, dict):
            try:
                obs["current_price"] = float(hist.product_data.get("price") or 0)
                obs["supplier_price"] = obs.get("supplier_price") or obs["current_price"]
                if not obs.get("nm_id"):
                    obs["nm_id"] = hist.product_data.get("nm_id") or rule.get("nm_id")
            except (TypeError, ValueError):
                pass
    return obs


def plan_and_apply_wb_hold(
    provider,
    settings_obj: MarketplaceSettings,
    *,
    rules: list | None = None,
    observations: list | None = None,
    apply: bool = False,
) -> dict[str, Any]:
    """Plan (and optionally apply) WB SPP-aware price hold for one provider."""
    active = _active_rules(settings_obj, rules)
    obs_by_key: dict[str, dict] = {}
    for o in observations or []:
        if not isinstance(o, dict):
            continue
        key = str(o.get("offer_id") or o.get("nm_id") or "").strip()
        if key:
            obs_by_key[key] = o

    sandbox = (settings_obj.environment or "sandbox") != "prod"
    if not sandbox and settings_obj.has_wb():
        live = _fetch_wb_observations(provider, settings_obj, active)
        for k, v in live.items():
            prev = obs_by_key.get(k) or {}
            merged = {**prev, **{kk: vv for kk, vv in v.items() if vv is not None}}
            if merged.get("spp_percent") in (None, ""):
                merged["spp_percent"] = prev.get("spp_percent")
            obs_by_key[k] = merged

    plans: list[dict] = []
    for rule in active:
        obs = _obs_for_rule(provider, rule, obs_by_key)
        plan = plan_spp_update(
            rule,
            obs
            or {
                "spp_percent": rule.get("spp_percent") or 0,
                "current_price": 0,
            },
        )
        if plan:
            plans.append(plan)

    applied_rows: list[dict] = []
    if apply and plans:
        for plan in plans:
            if not plan.get("needs_change"):
                continue
            log = MarketplaceRepriceLog.objects.create(
                provider=provider,
                marketplace="wildberries",
                offer_id=plan.get("offer_id") or "",
                nm_id=plan.get("nm_id") or "",
                old_price=int(plan.get("old_price") or 0),
                new_price=int(plan.get("new_price") or 0),
                spp_percent=plan.get("spp_percent") or 0,
                reason=(plan.get("reason") or "")[:400],
                applied=False,
                sandbox=sandbox,
            )
            if sandbox:
                log.reason = (log.reason + " [sandbox — цена не отправлена]")[:400]
                log.save(update_fields=["reason"])
                applied_rows.append({"id": log.id, "sandbox": True, **plan})
                continue
            nm = plan.get("nm_id")
            if not nm:
                applied_rows.append({"id": log.id, "error": "Нет nm_id", **plan})
                continue
            try:
                request_json(
                    provider=provider,
                    marketplace="wildberries",
                    method="POST",
                    url=resolve_url(WB_ACTIONS["products.prices"][1], {}),
                    headers=wb_headers(settings_obj),
                    json_body={
                        "data": [
                            {
                                "nmID": int(nm),
                                "price": int(plan["new_price"]),
                            }
                        ]
                    },
                )
                log.applied = True
                log.save(update_fields=["applied"])
                # Keep local history price in sync
                offer = plan.get("offer_id") or ""
                if offer:
                    hist = MarketplaceProductHistory.objects.filter(
                        provider=provider, marketplace="wildberries", offer_id=offer
                    ).first()
                    if hist and isinstance(hist.product_data, dict):
                        pdata = dict(hist.product_data)
                        pdata["price"] = str(plan["new_price"])
                        hist.product_data = pdata
                        hist.save(update_fields=["product_data", "updated_at"])
                applied_rows.append({"id": log.id, "applied": True, **plan})
            except Exception as exc:
                log.reason = (f"{log.reason} | ошибка: {exc}")[:400]
                log.save(update_fields=["reason"])
                applied_rows.append({"id": log.id, "error": str(exc), **plan})

    return {"plans": plans, "applied": applied_rows, "sandbox": sandbox}


def plan_and_apply_ozon_hold(
    provider,
    settings_obj: MarketplaceSettings,
    *,
    rules: list | None = None,
    apply: bool = False,
) -> dict[str, Any]:
    """Hold Ozon buyer price via listing price + min_price + auto_action DISABLED."""
    active = _active_rules(settings_obj, rules)
    sandbox = (settings_obj.environment or "sandbox") != "prod"
    plans: list[dict] = []
    for rule in active:
        offer = str(rule.get("offer_id") or "").strip()
        if not offer:
            continue
        hist = MarketplaceProductHistory.objects.filter(
            provider=provider, marketplace="ozon", offer_id=offer
        ).first()
        try:
            old_price = float((hist.product_data or {}).get("price") or 0) if hist else 0
        except (TypeError, ValueError):
            old_price = 0
        try:
            target = float(rule.get("target_buyer_price") or 0)
        except (TypeError, ValueError):
            target = 0
        if target <= 0:
            continue
        product_id = None
        if hist and isinstance(hist.product_data, dict):
            product_id = hist.product_data.get("product_id")
        plans.append(
            {
                "offer_id": offer,
                "nm_id": str(product_id or ""),
                "old_price": int(round(old_price)),
                "new_price": int(round(target)),
                "target_buyer_price": target,
                "spp_percent": 0,
                "client_price": target,
                "reason": f"Цель покупателя {target:.0f} ₽ (Ozon: мин. цена + без автоакций)",
                # Always reaffirm protect on apply; flag change when listing drifted
                "needs_change": abs(int(round(target)) - int(round(old_price))) >= 1,
                "product_id": product_id,
            }
        )

    applied_rows: list[dict] = []
    if apply and plans and settings_obj.has_ozon():
        floor_pct = max(0, min(90, int(settings_obj.price_min_floor_percent or 10)))
        for plan in plans:
            if sandbox:
                applied_rows.append({"sandbox": True, **plan})
                continue
            price_num = float(plan["new_price"])
            min_price = str(max(1, round(price_num * (100 - floor_pct) / 100)))
            item: dict[str, Any] = {
                "offer_id": plan["offer_id"],
                "price": str(plan["new_price"]),
                "old_price": "0",
                "min_price": min_price,
                "currency_code": "RUB",
            }
            if plan.get("product_id"):
                try:
                    item["product_id"] = int(plan["product_id"])
                except (TypeError, ValueError):
                    pass
            if settings_obj.ozon_disable_auto_actions:
                item["auto_action_enabled"] = "DISABLED"
            try:
                request_json(
                    provider=provider,
                    marketplace="ozon",
                    method="POST",
                    url=OZON_ACTIONS["products.prices"][1],
                    headers=ozon_headers(settings_obj),
                    json_body={"prices": [item]},
                )
                hist = MarketplaceProductHistory.objects.filter(
                    provider=provider, marketplace="ozon", offer_id=plan["offer_id"]
                ).first()
                if hist and isinstance(hist.product_data, dict):
                    pdata = dict(hist.product_data)
                    pdata["price"] = str(plan["new_price"])
                    hist.product_data = pdata
                    hist.save(update_fields=["product_data", "updated_at"])
                log = None
                if plan.get("needs_change"):
                    log = MarketplaceRepriceLog.objects.create(
                        provider=provider,
                        marketplace="ozon",
                        offer_id=plan.get("offer_id") or "",
                        nm_id=str(plan.get("product_id") or ""),
                        old_price=int(plan.get("old_price") or 0),
                        new_price=int(plan.get("new_price") or 0),
                        spp_percent=0,
                        reason=(plan.get("reason") or "")[:400],
                        applied=True,
                        sandbox=False,
                    )
                applied_rows.append({"id": getattr(log, "id", None), "applied": True, **plan})
            except Exception as exc:
                log = MarketplaceRepriceLog.objects.create(
                    provider=provider,
                    marketplace="ozon",
                    offer_id=plan.get("offer_id") or "",
                    nm_id=str(plan.get("product_id") or ""),
                    old_price=int(plan.get("old_price") or 0),
                    new_price=int(plan.get("new_price") or 0),
                    spp_percent=0,
                    reason=(f"{plan.get('reason') or ''} | ошибка: {exc}")[:400],
                    applied=False,
                    sandbox=False,
                )
                applied_rows.append({"id": log.id, "error": str(exc), **plan})

    return {"plans": plans, "applied": applied_rows, "sandbox": sandbox}


def _split_rules_by_marketplace(provider, settings_obj: MarketplaceSettings, active: list[dict]) -> tuple[list[dict], list[dict]]:
    """Route rules to WB (nm_id / WB history) vs Ozon (offer in Ozon history)."""
    wb_only: list[dict] = []
    ozon_only: list[dict] = []
    for r in active:
        nm = str(r.get("nm_id") or "").strip()
        offer = str(r.get("offer_id") or "").strip()
        if nm and settings_obj.has_wb():
            wb_only.append(r)
            continue
        on_ozon = bool(
            offer
            and settings_obj.has_ozon()
            and MarketplaceProductHistory.objects.filter(
                provider=provider, marketplace="ozon", offer_id=offer
            ).exists()
        )
        on_wb = bool(
            offer
            and settings_obj.has_wb()
            and MarketplaceProductHistory.objects.filter(
                provider=provider, marketplace="wildberries", offer_id=offer
            ).exists()
        )
        if on_ozon and not on_wb:
            ozon_only.append(r)
        elif on_wb:
            wb_only.append(r)
        elif settings_obj.has_wb() and nm:
            wb_only.append(r)
        elif settings_obj.has_ozon():
            ozon_only.append(r)
        elif settings_obj.has_wb():
            wb_only.append(r)
    return wb_only, ozon_only


def run_price_hold_for_settings(settings_obj: MarketplaceSettings, *, apply: bool = True) -> dict[str, Any]:
    """Run hold for one account (WB + Ozon rules)."""
    if not settings_obj.spp_reprice_enabled:
        return {"ok": False, "skipped": "disabled"}
    provider = settings_obj.provider
    if not provider:
        return {"ok": False, "skipped": "no_provider"}
    if (settings_obj.environment or "sandbox") != "prod":
        return {"ok": False, "skipped": "sandbox"}

    active = _active_rules(settings_obj)
    if not active:
        return {"ok": True, "plans": 0, "applied": 0}

    wb_only, ozon_only = _split_rules_by_marketplace(provider, settings_obj, active)

    wb_res = (
        plan_and_apply_wb_hold(provider, settings_obj, rules=wb_only, apply=apply)
        if wb_only and settings_obj.has_wb()
        else {"plans": [], "applied": []}
    )
    oz_res = (
        plan_and_apply_ozon_hold(provider, settings_obj, rules=ozon_only, apply=apply)
        if ozon_only and settings_obj.has_ozon()
        else {"plans": [], "applied": []}
    )

    applied = list(wb_res.get("applied") or []) + list(oz_res.get("applied") or [])
    plans = list(wb_res.get("plans") or []) + list(oz_res.get("plans") or [])
    pushed = [a for a in applied if a.get("applied")]
    errors = [a for a in applied if a.get("error")]

    if pushed:
        try:
            from .notify import notify_marketplace

            sample = ", ".join(
                f"{a.get('offer_id') or a.get('nm_id')}: {a.get('new_price')}₽" for a in pushed[:5]
            )
            notify_marketplace(
                provider,
                title=f"Удержание цены: обновлено {len(pushed)}",
                body=sample or "Цены скорректированы под целевую для покупателя",
                kind="marketplace_price_hold",
            )
        except Exception:
            logger.exception("price hold notify failed")

    return {
        "ok": True,
        "provider_id": provider.id,
        "plans": len(plans),
        "needs_change": sum(1 for p in plans if p.get("needs_change")),
        "applied": len(pushed),
        "errors": len(errors),
        "details": {"wb": wb_res, "ozon": oz_res},
    }


def run_price_hold_all(*, apply: bool = True, limit: int = 80) -> dict[str, Any]:
    """Beat entry: all prod accounts with spp_reprice_enabled."""
    qs = (
        MarketplaceSettings.objects.filter(environment="prod", spp_reprice_enabled=True)
        .select_related("provider")
        .order_by("id")[:limit]
    )
    summaries = []
    applied_total = 0
    for s in qs:
        try:
            result = run_price_hold_for_settings(s, apply=apply)
            summaries.append(result)
            applied_total += int(result.get("applied") or 0)
        except Exception as exc:
            logger.exception("price hold failed for provider %s", getattr(s, "provider_id", None))
            summaries.append({"ok": False, "provider_id": s.provider_id, "error": str(exc)[:200]})
    return {
        "ok": True,
        "accounts": len(summaries),
        "applied_total": applied_total,
        "results": summaries,
    }
