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
from .models import MarketplaceApiLog, MarketplaceProductHistory, MarketplaceRepriceLog, MarketplaceSettings
from .spp_reprice import plan_spp_update

logger = logging.getLogger(__name__)

# Dedup email storms when the same failure repeats every beat tick.
PRICE_HOLD_ALERT_DEDUP_SECONDS = 6 * 60 * 60


def _active_rules(settings_obj: MarketplaceSettings, rules: list | None = None) -> list[dict]:
    raw = rules if isinstance(rules, list) else (settings_obj.spp_rules or [])
    out = []
    for item in raw:
        if not isinstance(item, dict):
            continue
        # Only explicitly enabled rules participate in auto hold
        if not item.get("enabled"):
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
        logger.warning(
            "price hold: WB prices_list failed provider=%s detail=%s",
            getattr(provider, "id", None),
            exc,
        )
        _write_api_log(
            provider,
            marketplace="wildberries",
            endpoint=WB_ACTIONS["products.prices_list"][1],
            method="POST",
            status_code=getattr(exc, "status_code", None),
            error=str(exc),
        )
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
                logger.info(
                    "price hold WB applied provider=%s offer=%s nm=%s %s→%s spp=%s",
                    getattr(provider, "id", None),
                    plan.get("offer_id"),
                    nm,
                    plan.get("old_price"),
                    plan.get("new_price"),
                    plan.get("spp_percent"),
                )
                applied_rows.append({"id": log.id, "applied": True, **plan})
            except Exception as exc:
                logger.exception(
                    "price hold WB push failed provider=%s nm=%s",
                    getattr(provider, "id", None),
                    nm,
                )
                log.reason = (f"{log.reason} | ошибка: {exc}")[:400]
                log.save(update_fields=["reason"])
                _write_api_log(
                    provider,
                    marketplace="wildberries",
                    endpoint=WB_ACTIONS["products.prices"][1],
                    method="POST",
                    status_code=getattr(exc, "status_code", None),
                    error=str(exc),
                )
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
                logger.info(
                    "price hold Ozon applied provider=%s offer=%s %s→%s",
                    getattr(provider, "id", None),
                    plan.get("offer_id"),
                    plan.get("old_price"),
                    plan.get("new_price"),
                )
                applied_rows.append({"id": getattr(log, "id", None), "applied": True, **plan})
            except Exception as exc:
                logger.exception(
                    "price hold Ozon push failed provider=%s offer=%s",
                    getattr(provider, "id", None),
                    plan.get("offer_id"),
                )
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
                _write_api_log(
                    provider,
                    marketplace="ozon",
                    endpoint=OZON_ACTIONS["products.prices"][1],
                    method="POST",
                    status_code=getattr(exc, "status_code", None),
                    error=str(exc),
                )
                applied_rows.append({"id": log.id, "error": str(exc), **plan})

    return {"plans": plans, "applied": applied_rows, "sandbox": sandbox}


def _split_rules_by_marketplace(provider, settings_obj: MarketplaceSettings, active: list[dict]) -> tuple[list[dict], list[dict]]:
    """Route rules to WB (nm_id / WB history) vs Ozon (offer in Ozon history).

    Explicit ``marketplace`` on a rule wins. Yandex rules are skipped here —
    Partner API hold is on-demand from the cabinet, not the Celery tick.
    """
    wb_only: list[dict] = []
    ozon_only: list[dict] = []
    for r in active:
        mp = str(r.get("marketplace") or "").strip().lower()
        if mp in ("yandex", "yandex_market", "ym"):
            continue
        if mp in ("wildberries", "wb"):
            if settings_obj.has_wb():
                wb_only.append(r)
            continue
        if mp == "ozon":
            if settings_obj.has_ozon():
                ozon_only.append(r)
            continue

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
        on_yandex = bool(
            offer
            and settings_obj.has_yandex_market()
            and MarketplaceProductHistory.objects.filter(
                provider=provider, marketplace="yandex", offer_id=offer
            ).exists()
        )
        if on_yandex and not on_ozon and not on_wb:
            # Legacy YM rule without marketplace tag — do not push to Ozon/WB.
            continue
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


def _write_api_log(provider, *, marketplace: str, endpoint: str, method: str, status_code, error: str) -> None:
    try:
        MarketplaceApiLog.objects.create(
            provider=provider if getattr(provider, "id", None) else None,
            marketplace=marketplace[:20],
            endpoint=(endpoint or "price_hold")[:255],
            method=(method or "POST")[:8],
            status_code=status_code if isinstance(status_code, int) else None,
            error_message=str(error or "")[:2000],
        )
    except Exception:
        logger.exception("price hold: failed to write MarketplaceApiLog")


def collect_price_hold_failures(summaries: list[dict]) -> list[dict[str, Any]]:
    """Flatten per-account failures for alerts/tests."""
    failures: list[dict[str, Any]] = []
    for row in summaries or []:
        if not isinstance(row, dict):
            continue
        pid = row.get("provider_id")
        if row.get("ok") is False and row.get("error"):
            failures.append(
                {
                    "provider_id": pid,
                    "marketplace": "all",
                    "check": "price_hold_crash",
                    "detail": str(row.get("error"))[:400],
                }
            )
        if int(row.get("errors") or 0) <= 0:
            continue
        details = row.get("details") if isinstance(row.get("details"), dict) else {}
        for mp_key in ("wb", "ozon"):
            applied = (details.get(mp_key) or {}).get("applied") or []
            for item in applied:
                if not isinstance(item, dict) or not item.get("error"):
                    continue
                failures.append(
                    {
                        "provider_id": pid,
                        "marketplace": "wildberries" if mp_key == "wb" else "ozon",
                        "check": "price_hold_push",
                        "offer_id": item.get("offer_id") or item.get("nm_id") or "",
                        "detail": str(item.get("error"))[:400],
                    }
                )
    return failures


def send_price_hold_failure_email(failures: list[dict[str, Any]], *, meta: dict | None = None) -> bool:
    """Email MARKETPLACE_HEALTH_EMAIL / SUPPORT when price hold breaks or API rejects."""
    from django.conf import settings as dj_settings
    from django.core.cache import cache
    from django.utils import timezone

    from users.email_service import _send_branded

    from .health import health_alert_email

    if not failures:
        return False

    # Structural API drift (missing/changed paths) always alerts; push errors are deduped.
    fingerprint = "|".join(
        sorted(
            {
                f"{f.get('marketplace')}:{f.get('check')}:{str(f.get('detail') or '')[:80]}"
                for f in failures
            }
        )
    )[:220]
    cache_key = f"mp:price_hold:alert:{fingerprint}"
    if not cache.add(cache_key, "1", timeout=PRICE_HOLD_ALERT_DEDUP_SECONDS):
        logger.info("price hold alert suppressed (dedup) fingerprint=%s", fingerprint[:80])
        return False

    to = health_alert_email()
    meta = meta or {}
    lines = []
    for f in failures[:40]:
        bit = f"- [{f.get('marketplace')}] {f.get('check')}"
        if f.get("provider_id"):
            bit += f" provider={f.get('provider_id')}"
        if f.get("offer_id"):
            bit += f" offer={f.get('offer_id')}"
        bit += f": {f.get('detail')}"
        lines.append(bit)
    checked_at = meta.get("checked_at") or timezone.now().isoformat()
    text = (
        f"Удержание цены маркетплейсов ({checked_at})\n"
        f"Аккаунтов в прогоне: {meta.get('accounts', '—')}\n"
        f"Успешно обновлено цен: {meta.get('applied_total', '—')}\n\n"
        f"Сбои ({len(failures)}):\n"
        + "\n".join(lines)
        + "\n\nВозможные причины: смена API МП, 401/403 ключей, rate limit, невалидный nmID.\n"
        f"Расписание: каждые ~10 мин (Celery Beat marketplaces.price_hold_tick).\n"
        f"Получатель по умолчанию: {getattr(dj_settings, 'SUPPORT_EMAIL', '')}."
    )
    subject = f"[Вместе] Удержание цены: сбой ({len(failures)})"
    logger.error("price hold failures email to=%s count=%s", to, len(failures))
    try:
        return bool(
            _send_branded(
                to=to,
                subject=subject,
                text_body=text,
                html_body=(
                    "<pre style='font-family:Segoe UI,Arial,sans-serif;white-space:pre-wrap;'>"
                    + text.replace("&", "&amp;").replace("<", "&lt;")
                    + "</pre>"
                ),
            )
        )
    except Exception:
        logger.exception("price hold failure email failed")
        return False


def structural_price_hold_failures() -> list[dict[str, Any]]:
    """Detect if price-hold critical action URLs drifted (no network)."""
    from .health import REQUIRED_OZON_PATHS, REQUIRED_WB_PATHS

    fails: list[dict[str, Any]] = []
    for key, needle in REQUIRED_WB_PATHS.items():
        url = (WB_ACTIONS.get(key) or ("", ""))[1]
        if key not in WB_ACTIONS or needle not in url:
            fails.append(
                {
                    "marketplace": "wildberries",
                    "check": f"api_drift:{key}",
                    "detail": f"Ожидался «{needle}», сейчас: {url or 'MISSING'}",
                }
            )
    ozon_price = REQUIRED_OZON_PATHS.get("products.prices")
    if ozon_price:
        url = (OZON_ACTIONS.get("products.prices") or ("", ""))[1]
        if "products.prices" not in OZON_ACTIONS or ozon_price not in url:
            fails.append(
                {
                    "marketplace": "ozon",
                    "check": "api_drift:products.prices",
                    "detail": f"Ожидался «{ozon_price}», сейчас: {url or 'MISSING'}",
                }
            )
    return fails


def run_price_hold_all(*, apply: bool = True, limit: int = 80) -> dict[str, Any]:
    """Beat entry: all prod accounts with spp_reprice_enabled + alert on failures/API drift."""
    from django.utils import timezone

    structural = structural_price_hold_failures()
    if structural:
        logger.error("price hold structural API drift: %s", structural)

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
            if int(result.get("errors") or 0) > 0:
                logger.warning(
                    "price hold provider=%s errors=%s applied=%s",
                    result.get("provider_id"),
                    result.get("errors"),
                    result.get("applied"),
                )
        except Exception as exc:
            logger.exception("price hold failed for provider %s", getattr(s, "provider_id", None))
            summaries.append({"ok": False, "provider_id": s.provider_id, "error": str(exc)[:200]})

    failures = structural + collect_price_hold_failures(summaries)
    emailed = False
    if failures:
        emailed = send_price_hold_failure_email(
            failures,
            meta={
                "checked_at": timezone.now().isoformat(),
                "accounts": len(summaries),
                "applied_total": applied_total,
            },
        )

    logger.info(
        "price hold tick accounts=%s applied_total=%s failures=%s emailed=%s",
        len(summaries),
        applied_total,
        len(failures),
        emailed,
    )
    return {
        "ok": not failures,
        "accounts": len(summaries),
        "applied_total": applied_total,
        "failures": failures,
        "emailed": emailed,
        "results": summaries,
    }
