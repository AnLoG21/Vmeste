"""HTTP-клиент Ozon Seller API, Wildberries API и Яндекс Маркета."""

from __future__ import annotations

import base64
import logging
import time
from io import BytesIO
from typing import Any

import requests

from .models import MarketplaceApiLog, MarketplaceSettings

logger = logging.getLogger(__name__)
TIMEOUT = 30

OZON_BASE = "https://api-seller.ozon.ru"
WB_CONTENT = "https://content-api.wildberries.ru"
WB_MARKETPLACE = "https://marketplace-api.wildberries.ru"
WB_PRICES = "https://discounts-prices-api.wildberries.ru"
WB_STATS = "https://statistics-api.wildberries.ru"
WB_FEEDBACKS = "https://feedbacks-api.wildberries.ru"
WB_ANALYTICS = "https://seller-analytics-api.wildberries.ru"
WB_COMMON = "https://common-api.wildberries.ru"
YANDEX_MARKET_BASE = "https://api.partner.market.yandex.ru"


class MarketplaceError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.status_code = status_code


def humanize_api_error(
    detail: str,
    status_code: int | None = None,
    *,
    marketplace: str | None = None,
) -> str:
    """Translate raw marketplace API errors into short Russian hints.

    Marketplace-specific rewrites must not leak across Ozon / WB / Yandex.
    """
    text = str(detail or "").strip()
    low = text.lower()
    code = int(status_code or 0)
    mp = str(marketplace or "").strip().lower()
    is_wb = mp in ("wb", "wildberries")
    if "obsolete method" in low or "method is deprecated" in low:
        return "Метод API устарел. Обновите кабинет. Используется актуальный endpoint."
    if code == 404 or "page not found" in low:
        return "Endpoint площадки не найден (часто отключённая версия API). Проверьте логи и обновите кабинет."
    if code == 429 or "rate limit" in low or "max rate" in low or "too many requests" in low:
        return "Слишком частые запросы к площадке (лимит ~2/сек). Подождите пару секунд и повторите."
    if (
        "permissiondenied" in low
        or "permission denied" in low
        or "not available with existing subscription" in low
        or ("subscription" in low and ("not available" in low or "rpc error" in low))
    ):
        return (
            "Раздел недоступен на текущем тарифе кабинета продавца (часто отзывы Premium). "
            "Проверьте подписку в личном кабинете Ozon/WB."
        )
    if "invalid google.protobuf.timestamp" in low:
        return "Неверный формат даты для API. Обновите кабинет и повторите."
    if "invalid value for string field last_id" in low:
        return "Неверный параметр пагинации отзывов. Обновите кабинет и повторите."
    if code == 401 or "unauthorized" in low or "invalid api key" in low or "api-key" in low:
        return "Ключ API отклонён. Проверьте Client ID / API Key в Управлении и боевой режим."
    if code == 403 or "forbidden" in low:
        return "Нет доступа к методу API. Проверьте права ключа и тариф площадки."
    # WB stocks only — never for Ozon/Yandex (their payloads often mention sku/barcode/goods).
    if is_wb and ("sku" in low or "barcode" in low or "штрихкод" in low) and (
        "stock" in low or "остат" in low or "goods" in low or "warehouse" in low or "stocks" in low
    ):
        return (
            "Остатки WB принимают sku = штрихкод карточки, не артикул. "
            "Укажите barcode в карточке или в таблице остатков."
        )
    if is_wb and ("warehouse" in low or "склад" in low):
        return "Неверный склад. Проверьте ID склада в Управлении и повторите."
    if is_wb and ("nmid" in low or "nm_id" in low or "nm id" in low):
        return "Неверный nmID Wildberries. Подставьте nmID из истории карточек."
    if ("warehouse" in low or "склад" in low) and not is_wb:
        return "Неверный склад. Проверьте ID склада в настройках и повторите."
    if code >= 500:
        return f"Площадка временно недоступна ({code}). Повторите позже."
    # Prefer the useful tail of protobuf-style messages
    if "desc =" in text:
        try:
            text = text.split("desc =", 1)[1].strip()
        except Exception:
            pass
    return (text or "Ошибка площадки")[:800]


def _log(provider, marketplace: str, method: str, endpoint: str, status_code: int | None, error: str = ""):
    try:
        MarketplaceApiLog.objects.create(
            provider=provider,
            marketplace=marketplace,
            endpoint=endpoint[:255],
            method=method,
            status_code=status_code,
            error_message=(error or "")[:2000],
        )
    except Exception:
        logger.exception("marketplace api log failed")


def ozon_headers(settings: MarketplaceSettings) -> dict[str, str]:
    if not settings.has_ozon():
        raise MarketplaceError("Не указаны ключи Ozon (Client ID и API Key).")
    return {
        "Client-Id": settings.ozon_client_id.strip(),
        "Api-Key": settings.ozon_api_key.strip(),
        "Content-Type": "application/json",
    }


def wb_headers(settings: MarketplaceSettings) -> dict[str, str]:
    if not settings.has_wb():
        raise MarketplaceError("Не указан API-ключ Wildberries.")
    return {
        "Authorization": settings.wb_api_key.strip(),
        "Content-Type": "application/json",
    }


def yandex_market_headers(settings: MarketplaceSettings) -> dict[str, str]:
    if not settings.has_yandex_market():
        raise MarketplaceError("Не указан API-ключ Яндекс Маркета.")
    return {
        "Api-Key": settings.yandex_market_api_key.strip(),
        "Content-Type": "application/json",
        "Accept": "application/json",
    }


def normalize_marketplace_key(value: str | None) -> str:
    """Normalize UI/API marketplace aliases to ozon | wildberries | yandex."""
    raw = str(value or "ozon").strip().lower()
    if raw in ("wildberries", "wb"):
        return "wildberries"
    if raw in ("yandex", "yandex_market", "ym", "yandex-market"):
        return "yandex"
    if raw in ("ozon", ""):
        return "ozon"
    return raw


def yandex_campaign_id(settings: MarketplaceSettings, override: str | int | None = None) -> str:
    cid = str(override if override not in (None, "") else (settings.yandex_market_campaign_id or "")).strip()
    if not cid:
        raise MarketplaceError("Укажите Campaign ID Яндекс Маркета в Управлении.")
    return cid


def request_json(
    *,
    provider,
    marketplace: str,
    method: str,
    url: str,
    headers: dict,
    json_body: Any = None,
    params: dict | None = None,
) -> dict:
    try:
        resp = requests.request(
            method,
            url,
            headers=headers,
            json=json_body,
            params=params,
            timeout=TIMEOUT,
        )
    except requests.RequestException as exc:
        _log(provider, marketplace, method, url, None, str(exc))
        raise MarketplaceError(f"Не удалось связаться с {marketplace}: {exc}", 502) from exc
    text = (resp.text or "")[:4000]
    _log(provider, marketplace, method, url, resp.status_code, "" if resp.ok else text)
    try:
        data = resp.json() if resp.content else {}
    except ValueError:
        data = {"raw": text}
    if not resp.ok:
        detail = data.get("message") or data.get("detail") or data.get("error") or text or resp.reason
        raise MarketplaceError(
            humanize_api_error(str(detail), resp.status_code, marketplace=marketplace),
            resp.status_code,
        )
    if not isinstance(data, dict):
        return {"result": data}
    return data


def request_bytes(
    *,
    provider,
    marketplace: str,
    method: str,
    url: str,
    headers: dict,
    json_body: Any = None,
    params: dict | None = None,
) -> tuple[bytes, str]:
    """Binary response (e.g. PDF labels). Returns (content, content_type)."""
    try:
        resp = requests.request(
            method,
            url,
            headers=headers,
            json=json_body,
            params=params,
            timeout=TIMEOUT,
        )
    except requests.RequestException as exc:
        _log(provider, marketplace, method, url, None, str(exc))
        raise MarketplaceError(f"Не удалось связаться с {marketplace}: {exc}", 502) from exc
    ctype = (resp.headers.get("Content-Type") or "application/octet-stream").split(";")[0].strip()
    if not resp.ok:
        text = (resp.text or "")[:800]
        _log(provider, marketplace, method, url, resp.status_code, text)
        try:
            data = resp.json() if resp.content else {}
        except ValueError:
            data = {}
        detail = data.get("message") or data.get("detail") or data.get("error") or text or resp.reason
        if isinstance(detail, dict):
            detail = detail.get("message") or detail.get("code") or str(detail)
        raise MarketplaceError(
            humanize_api_error(str(detail), resp.status_code, marketplace=marketplace),
            resp.status_code,
        )
    _log(provider, marketplace, method, url, resp.status_code, "")
    return resp.content or b"", ctype


def download_url_bytes(url: str, *, timeout: int = TIMEOUT) -> bytes:
    """Download a public file URL (Ozon label file_url needs no seller auth)."""
    try:
        resp = requests.get(url, timeout=timeout)
    except requests.RequestException as exc:
        raise MarketplaceError(f"Не удалось скачать файл этикетки: {exc}", 502) from exc
    if not resp.ok:
        raise MarketplaceError(f"Файл этикетки недоступен ({resp.status_code}).", resp.status_code)
    return resp.content or b""


def fetch_ozon_package_label_pdf(
    *,
    provider,
    settings: MarketplaceSettings,
    posting_numbers: list[str],
    poll_attempts: int = 16,
    poll_delay: float = 1.5,
) -> bytes:
    """
    Ozon FBS labels: async create (v3) + poll get (v2), then download file_url.
    Old sync POST /v2/posting/fbs/package-label is deprecated/off after 2026-11-02.
    """
    headers = ozon_headers(settings)
    created = request_json(
        provider=provider,
        marketplace="ozon",
        method="POST",
        url=OZON_ACTIONS["orders.label.create"][1],
        headers=headers,
        json_body={"posting_numbers": posting_numbers},
    )
    tasks = created.get("tasks") if isinstance(created, dict) else None
    if not isinstance(tasks, list) or not tasks:
        raise MarketplaceError("Ozon не создал задание на этикетки. Проверьте статус отправления (нужна сборка).")

    pdf_chunks: list[bytes] = []
    for task in tasks:
        if not isinstance(task, dict):
            continue
        task_id = task.get("task_id")
        if task_id is None:
            continue
        file_url = ""
        last_detail = ""
        for _ in range(max(1, poll_attempts)):
            data = request_json(
                provider=provider,
                marketplace="ozon",
                method="POST",
                url=OZON_ACTIONS["orders.label.get"][1],
                headers=headers,
                json_body={"task_id": task_id},
            )
            err = data.get("error")
            if err:
                if isinstance(err, dict):
                    last_detail = str(err.get("message") or err.get("code") or err)
                else:
                    last_detail = str(err)
                if last_detail and last_detail.lower() not in ("none", "null"):
                    raise MarketplaceError(f"Ozon: {last_detail}")
            status = data.get("status")
            code = ""
            if isinstance(status, dict):
                code = str(status.get("code") or "").lower()
                unprinted = status.get("unprinted_postings") or []
                if unprinted and not data.get("file_url"):
                    msgs = []
                    for u in unprinted[:3]:
                        if isinstance(u, dict):
                            msgs.append(str(u.get("message") or u.get("posting_number") or u))
                        else:
                            msgs.append(str(u))
                    last_detail = "; ".join(msgs) or "часть отправлений ещё без этикетки"
            else:
                code = str(status or "").lower()
            file_url = str(data.get("file_url") or "").strip()
            if file_url and code in ("", "completed", "done", "ready", "success"):
                break
            if file_url and code not in ("pending", "processing", "in_progress", "running"):
                break
            time.sleep(poll_delay)
        else:
            raise MarketplaceError(
                last_detail
                or "Этикетки Ozon ещё не готовы. Подождите 45–60 сек после сборки и повторите."
            )
        if not file_url:
            raise MarketplaceError("Ozon не вернул ссылку на PDF этикетки.")
        content = download_url_bytes(file_url)
        if content[:4] != b"%PDF":
            raise MarketplaceError("Ozon вернул файл этикетки в неожиданном формате.")
        pdf_chunks.append(content)

    if not pdf_chunks:
        raise MarketplaceError("Не удалось получить PDF этикеток Ozon.")
    # Usually one task/PDF; if several, return the first (common: small_label).
    return pdf_chunks[0]


def fetch_wb_order_stickers_pdf(
    *,
    provider,
    settings: MarketplaceSettings,
    order_ids: list[int],
    sticker_type: str = "png",
    width: int = 58,
    height: int = 40,
) -> bytes:
    """WB FBS stickers (PNG/SVG) → multi-page PDF 58×40 mm."""
    headers = wb_headers(settings)
    data = request_json(
        provider=provider,
        marketplace="wildberries",
        method="POST",
        url=WB_ACTIONS["orders.stickers"][1],
        headers=headers,
        json_body={"orders": order_ids},
        params={"type": sticker_type, "width": width, "height": height},
    )
    stickers = data.get("stickers") if isinstance(data, dict) else None
    if not isinstance(stickers, list) or not stickers:
        raise MarketplaceError(
            "WB не вернул стикеры. Доступны для статусов «на сборке» / «в доставке» (confirm/complete)."
        )

    from fpdf import FPDF
    from PIL import Image

    pdf = FPDF(unit="mm", format=(float(width), float(height)))
    pdf.set_auto_page_break(auto=False)
    added = 0
    for item in stickers:
        if not isinstance(item, dict):
            continue
        raw_b64 = item.get("file") or ""
        if not raw_b64:
            continue
        try:
            raw = base64.b64decode(raw_b64)
        except Exception as exc:
            raise MarketplaceError(f"Повреждённый стикер WB: {exc}") from exc
        try:
            img = Image.open(BytesIO(raw))
            if img.mode not in ("RGB", "L"):
                img = img.convert("RGB")
            buf = BytesIO()
            img.save(buf, format="PNG")
            buf.seek(0)
        except Exception as exc:
            raise MarketplaceError(f"Не удалось разобрать стикер WB: {exc}") from exc
        pdf.add_page()
        pdf.image(buf, x=0, y=0, w=float(width), h=float(height))
        added += 1
    if not added:
        raise MarketplaceError("WB вернул пустые стикеры.")
    out = pdf.output()
    return bytes(out) if not isinstance(out, (bytes, bytearray)) else bytes(out)


def fetch_yandex_order_label_pdf(
    *,
    provider,
    settings: MarketplaceSettings,
    order_id: int | str,
    campaign_id: int | str | None = None,
    label_format: str = "A7",
) -> bytes:
    cid = yandex_campaign_id(settings, campaign_id)
    oid = str(order_id).strip()
    if not oid:
        raise MarketplaceError("Укажите orderId Яндекс Маркета.")
    url = resolve_url(YANDEX_ACTIONS["orders.label"][1], {"campaignId": cid, "orderId": oid})
    params = {}
    fmt = str(label_format or "").strip().upper()
    if fmt in ("A4", "A7", "A9", "A9_HORIZONTALLY"):
        params["format"] = fmt
    content, ctype = request_bytes(
        provider=provider,
        marketplace="yandex",
        method="GET",
        url=url,
        headers=yandex_market_headers(settings),
        params=params or None,
    )
    if "pdf" not in (ctype or "").lower() and content[:4] != b"%PDF":
        text = content[:400].decode("utf-8", errors="replace")
        raise MarketplaceError(text or "Яндекс Маркет не вернул PDF ярлыка.")
    return content


def _product_label_font(size: int):
    import os

    from PIL import ImageFont

    candidates = [
        os.environ.get("VMESTE_LABEL_FONT", ""),
        r"C:\Windows\Fonts\arial.ttf",
        r"C:\Windows\Fonts\segoeui.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
        "/System/Library/Fonts/Supplemental/Arial.ttf",
    ]
    for path in candidates:
        if path and os.path.isfile(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                continue
    return ImageFont.load_default()


def _draw_code39_bars(draw, text: str, *, x: int, y: int, bar_w: int = 2, height: int = 70) -> int:
    """Minimal Code39 bar painter (narrow/wide). Returns width used."""
    patterns = {
        "0": "nnnwwnwnn",
        "1": "wnnwnnnnw",
        "2": "nnwwnnnnw",
        "3": "wnwwnnnnn",
        "4": "nnnwwnnnw",
        "5": "wnnwwnnnn",
        "6": "nnwwwnnnn",
        "7": "nnnwnnwnw",
        "8": "wnnwnnwnn",
        "9": "nnwwnnwnn",
        "A": "wnnnnwnnw",
        "B": "nnwnnwnnw",
        "C": "wnwnnwnnn",
        "D": "nnnnwwnnw",
        "E": "wnnnwwnnn",
        "F": "nnwnwwnnn",
        "G": "nnnnnwwnw",
        "H": "wnnnnwwnn",
        "I": "nnwnnwwnn",
        "J": "nnnnwwwnn",
        "K": "wnnnnnnww",
        "L": "nnwnnnnww",
        "M": "wnwnnnnwn",
        "N": "nnnnwnnww",
        "O": "wnnnwnnwn",
        "P": "nnwnwnnwn",
        "Q": "nnnnnnwww",
        "R": "wnnnnnwwn",
        "S": "nnwnnnwwn",
        "T": "nnnnwnwwn",
        "U": "wwnnnnnnw",
        "V": "nwwnnnnnw",
        "W": "wwwnnnnnn",
        "X": "nwnnwnnnw",
        "Y": "wwnnwnnnn",
        "Z": "nwwnwnnnn",
        "-": "nwnnnnwnw",
        ".": "wwnnnnwnn",
        " ": "nwwnnnwnn",
        "*": "nwnnwnwnn",
        "$": "nwnwnwnnn",
        "/": "nwnwnnnwn",
        "+": "nwnnnwnwn",
        "%": "nnnwnwnwn",
    }
    payload = "*" + "".join(ch for ch in text.upper() if ch in patterns and ch != "*")[:20] + "*"
    cx = x
    for ch in payload:
        pat = patterns.get(ch)
        if not pat:
            continue
        for i, bit in enumerate(pat):
            w = bar_w * (3 if bit == "w" else 1)
            if i % 2 == 0:
                draw.rectangle([cx, y, cx + w - 1, y + height], fill=0)
            cx += w
        cx += bar_w  # inter-character gap
    return cx - x


def build_product_label_pdf(
    *,
    offer_id: str = "",
    name: str = "",
    barcode: str = "",
    price: str = "",
    copies: int = 1,
) -> bytes:
    """Local 58×40 mm product sticker (barcode + артикул) for warehouse labeling."""
    from fpdf import FPDF
    from PIL import Image, ImageDraw

    offer = str(offer_id or "").strip()
    title = str(name or "").strip() or offer or "Товар"
    code = str(barcode or "").strip() or offer
    price_s = str(price or "").strip()
    n = max(1, min(int(copies or 1), 50))

    # 58×40 mm @ 203 dpi ≈ 464×320 px
    w_px, h_px = 464, 320
    font_title = _product_label_font(22)
    font_offer = _product_label_font(26)
    font_small = _product_label_font(20)

    pdf = FPDF(unit="mm", format=(58, 40))
    pdf.set_auto_page_break(auto=False)
    for _ in range(n):
        img = Image.new("RGB", (w_px, h_px), "white")
        draw = ImageDraw.Draw(img)
        draw.text((16, 10), title[:70], fill=0, font=font_title)
        draw.text((16, 70), offer[:40] or "—", fill=0, font=font_offer)
        if code:
            code39 = "".join(ch for ch in code.upper() if ch.isalnum() or ch in "-.$/+% ")[:20]
            if code39:
                _draw_code39_bars(draw, code39, x=16, y=120, bar_w=2, height=110)
            draw.text((16, 244), code[:32], fill=0, font=font_small)
        if price_s:
            draw.text((16, 280), f"{price_s} RUB", fill=0, font=font_small)
        buf = BytesIO()
        img.save(buf, format="PNG")
        buf.seek(0)
        pdf.add_page()
        pdf.image(buf, x=0, y=0, w=58, h=40)
    out = pdf.output()
    return bytes(out) if not isinstance(out, (bytes, bytearray)) else bytes(out)


def generate_local_ean13(count: int = 1) -> list[str]:
    """Internal EAN-13 (prefix 200) for new cards before they exist on Ozon."""
    import random

    out: list[str] = []
    n = max(1, min(int(count or 1), 20))
    for _ in range(n):
        body = "200" + "".join(str(random.randint(0, 9)) for _ in range(9))
        digits = [int(c) for c in body]
        checksum = (10 - (sum(digits[i] * (3 if i % 2 else 1) for i in range(12)) % 10)) % 10
        out.append(body + str(checksum))
    return out


def normalize_marketplace_images(product: dict) -> list[str]:
    """Absolute public HTTPS URLs for Ozon/WB photos (skip video items)."""
    urls: list[str] = []
    seen: set[str] = set()
    for raw in list(product.get("images") or []) + list(product.get("wb_images") or []):
        if isinstance(raw, dict):
            kind = str(raw.get("kind") or "").lower()
            name = str(raw.get("name") or raw.get("url") or "").lower()
            if kind == "video" or name.endswith((".webm", ".mp4", ".mov", ".m4v")):
                continue
            u = str(raw.get("public_url") or raw.get("disk_url") or raw.get("url") or "").strip()
        else:
            u = str(raw or "").strip()
            if u.lower().endswith((".webm", ".mp4", ".mov", ".m4v")):
                continue
        if not u or u in seen:
            continue
        if not (u.startswith("http://") or u.startswith("https://")):
            continue
        urls.append(u)
        seen.add(u)
    return urls


def normalize_marketplace_videos(product: dict) -> list[str]:
    """Public HTTPS video URLs from product media."""
    urls: list[str] = []
    seen: set[str] = set()
    for raw in list(product.get("images") or []) + list(product.get("videos") or []):
        if isinstance(raw, dict):
            kind = str(raw.get("kind") or "").lower()
            name = str(raw.get("name") or raw.get("url") or "").lower()
            is_video = kind == "video" or any(name.endswith(ext) for ext in (".webm", ".mp4", ".mov", ".m4v"))
            if not is_video:
                continue
            u = str(raw.get("public_url") or raw.get("disk_url") or raw.get("url") or "").strip()
        else:
            u = str(raw or "").strip()
            if not any(u.lower().endswith(ext) for ext in (".webm", ".mp4", ".mov", ".m4v")):
                continue
        if not u or u in seen:
            continue
        if not (u.startswith("http://") or u.startswith("https://")):
            continue
        urls.append(u)
        seen.add(u)
    return urls


def build_ozon_item(product: dict) -> dict:
    images = normalize_marketplace_images(product)
    item = {
        "offer_id": str(product.get("offer_id") or "").strip(),
        "name": str(product.get("name") or "").strip(),
        "price": str(product.get("price") or "0"),
        "vat": "0",
        "description": product.get("description") or "",
        "images": images,
        "currency_code": "RUB",
    }
    if product.get("barcode"):
        item["barcode"] = str(product["barcode"])
    if product.get("category"):
        item["description_category_id"] = int(product["category"])
    if product.get("type"):
        item["type_id"] = int(product["type"])
    chars = product.get("characteristics") or {}
    meta = product.get("characteristics_meta") or {}
    if isinstance(chars, dict) and chars:
        attrs = []
        for k, v in chars.items():
            if v in (None, ""):
                continue
            m = meta.get(str(k)) or {}
            if m.get("dictionary"):
                try:
                    attrs.append({"id": int(k), "values": [{"dictionary_value_id": int(v)}]})
                except (TypeError, ValueError):
                    attrs.append({"id": int(k), "values": [{"value": str(v)}]})
            else:
                attrs.append({"id": int(k), "values": [{"value": str(v)}]})
        if attrs:
            item["attributes"] = attrs
    videos = normalize_marketplace_videos(product)
    if videos:
        # Ozon video via complex_attributes: link 21841 + name 21837
        item["complex_attributes"] = [
            {
                "attributes": [
                    {
                        "complex_id": 100001,
                        "id": 21841,
                        "values": [{"value": u} for u in videos],
                    },
                    {
                        "complex_id": 100001,
                        "id": 21837,
                        "values": [{"value": f"video_{i + 1}"} for i, _ in enumerate(videos)],
                    },
                ]
            }
        ]
    if product.get("stock") is not None:
        item["stocks"] = {"stocks": [{"stock": int(product.get("stock") or 0)}]}
    return item


def build_wb_card(product: dict) -> dict:
    price_kop = int(round(float(product.get("price") or 0) * 100))
    variant = {
        "vendorCode": str(product.get("offer_id") or product.get("wb_sku") or "").strip(),
        "title": str(product.get("name") or "").strip(),
        "description": product.get("description") or "",
        "brand": product.get("brand") or "",
        "sizes": [{"price": price_kop, "skus": [str(product.get("barcode") or product.get("offer_id") or "")]}],
    }
    images = normalize_marketplace_images(product)
    if images:
        variant["mediaFiles"] = list(images)
    chars = product.get("characteristics") or {}
    if isinstance(chars, dict) and chars:
        variant["characteristics"] = [{"id": int(k), "value": [str(v)]} for k, v in chars.items() if v not in (None, "")]
    card = {"variants": [variant]}
    if product.get("category"):
        card["subjectID"] = int(product["category"])
    return card


def _wb_photo_url(photo: Any) -> str:
    if isinstance(photo, str) and photo.startswith("http"):
        return photo.strip()
    if not isinstance(photo, dict):
        return ""
    for key in ("big", "c516x688", "hq", "c246x328", "square", "tm", "url"):
        val = photo.get(key)
        if isinstance(val, str) and val.startswith("http"):
            return val.strip()
    return ""


def parse_wb_card(card: dict) -> dict:
    """Map WB content card (flat or legacy variants[]) to cabinet product form."""
    if not isinstance(card, dict):
        return {}
    variants = card.get("variants")
    if isinstance(variants, list) and variants and isinstance(variants[0], dict):
        variant = variants[0]
    else:
        variant = card

    images: list[dict] = []
    seen: set[str] = set()
    media = variant.get("mediaFiles") or card.get("mediaFiles") or []
    photos = variant.get("photos") or card.get("photos") or []
    for raw in list(media) + list(photos):
        url = _wb_photo_url(raw)
        if not url or url in seen:
            continue
        seen.add(url)
        images.append({"url": url, "public_url": url})

    sizes = variant.get("sizes") or card.get("sizes") or []
    first_size = sizes[0] if isinstance(sizes, list) and sizes and isinstance(sizes[0], dict) else {}
    price_raw = first_size.get("price")
    price = ""
    if price_raw not in (None, ""):
        try:
            price = str(int(round(float(price_raw))))
        except (TypeError, ValueError):
            price = str(price_raw)
    skus = first_size.get("skus") or []
    barcode = str(skus[0] if skus else "") if isinstance(skus, list) else ""

    offer = str(variant.get("vendorCode") or card.get("vendorCode") or "").strip()
    nm_id = card.get("nmID") or card.get("nmId") or variant.get("nmID") or variant.get("nmId")
    imt_id = card.get("imtID") or card.get("imtId") or variant.get("imtID") or variant.get("imtId")
    subject = card.get("subjectID") or card.get("subjectId") or variant.get("subjectID")

    return {
        "offer_id": offer,
        "vendor_code": offer,
        "name": str(variant.get("title") or card.get("title") or offer).strip(),
        "brand": str(variant.get("brand") or card.get("brand") or "").strip(),
        "price": price,
        "description": str(variant.get("description") or card.get("description") or "").strip(),
        "barcode": barcode,
        "category": str(subject or ""),
        "type": "",
        "characteristics": {},
        "images": images,
        "nm_id": nm_id,
        "imt_id": imt_id,
        "variant_group_id": str(imt_id) if imt_id not in (None, "") else "",
    }


def parse_yandex_offer(offer: dict) -> dict:
    """Normalize Partner API campaign offer into local product_data shape."""
    if not isinstance(offer, dict):
        return {}
    offer_id = str(offer.get("offerId") or offer.get("shopSku") or offer.get("offer_id") or "").strip()
    price_obj = offer.get("campaignPrice") or offer.get("basicPrice") or {}
    if not isinstance(price_obj, dict):
        price_obj = {}
    price = price_obj.get("value")
    if price is None:
        price = offer.get("price") or ""
    stock = 0
    for key in ("stock", "count", "warehouseStock"):
        if offer.get(key) is not None:
            try:
                stock = max(stock, int(offer.get(key) or 0))
            except (TypeError, ValueError):
                pass
    name = str(offer.get("name") or offer.get("offerName") or offer.get("title") or offer_id).strip()
    return {
        "offer_id": offer_id,
        "vendor_code": offer_id,
        "name": name,
        "brand": str(offer.get("vendor") or offer.get("vendorName") or offer.get("brand") or "").strip(),
        "price": str(price if price is not None else ""),
        "stock": stock,
        "description": str(offer.get("description") or "").strip(),
        "barcode": str(offer.get("barcode") or "").strip(),
        "category": "",
        "type": "",
        "characteristics": {},
        "images": [],
        "product_id": offer.get("marketSku") or offer.get("market_sku"),
        "nm_id": None,
        "status": str(offer.get("status") or "").strip(),
        "available": offer.get("available"),
    }


def parse_ozon_product_item(item: dict) -> dict:
    """Map Ozon product info item to cabinet product form."""
    if not isinstance(item, dict):
        return {}
    attrs: dict[str, str] = {}
    for row in item.get("attributes") or []:
        if not isinstance(row, dict):
            continue
        aid = row.get("id") or row.get("attribute_id")
        values = row.get("values") or []
        if not aid or not values:
            continue
        first = values[0]
        val = first.get("value") if isinstance(first, dict) else first
        if val not in (None, ""):
            attrs[str(aid)] = str(val)

    image_urls: list[str] = []
    for raw in item.get("images") or []:
        if isinstance(raw, str) and raw.strip():
            image_urls.append(raw.strip())
        elif isinstance(raw, dict) and raw.get("url"):
            image_urls.append(str(raw["url"]))
    primary = item.get("primary_image")
    if isinstance(primary, list) and primary:
        primary = primary[0]
    if isinstance(primary, str) and primary.strip() and primary not in image_urls:
        image_urls.insert(0, primary.strip())
    elif isinstance(primary, dict) and primary.get("url"):
        u = str(primary["url"]).strip()
        if u and u not in image_urls:
            image_urls.insert(0, u)

    images = [{"url": u, "public_url": u} for u in image_urls]
    price = item.get("price") or item.get("marketing_price") or item.get("min_price") or ""
    stock = 0
    stocks = item.get("stocks") or {}
    if isinstance(stocks, dict):
        for row in stocks.get("stocks") or []:
            if isinstance(row, dict):
                stock = max(stock, int(row.get("present") or row.get("stock") or 0))

    # Ozon model merge key: attribute 8292 «Название модели»
    model_name = str(attrs.get("8292") or "").strip()
    return {
        "offer_id": str(item.get("offer_id") or "").strip(),
        "vendor_code": str(item.get("offer_id") or item.get("vendor_code") or "").strip(),
        "name": str(item.get("name") or "").strip(),
        "brand": str(item.get("brand") or item.get("brand_name") or "").strip(),
        "price": str(price or ""),
        "stock": stock,
        "description": str(item.get("description") or item.get("description_html") or "").strip(),
        "barcode": str(item.get("barcode") or "").strip(),
        "category": str(item.get("description_category_id") or item.get("category_id") or ""),
        "type": str(item.get("type_id") or ""),
        "characteristics": attrs,
        "images": images,
        "product_id": item.get("product_id") or item.get("id"),
        "nm_id": item.get("sku") or item.get("nm_id"),
        "model_name": model_name,
        "variant_group_id": model_name,
    }


def normalize_product_identifiers(product: dict, marketplace: str) -> dict:
    """Ensure vendor_code / nm_id / product_id are stored in product_data."""
    data = dict(product or {})
    mp = normalize_marketplace_key(marketplace)
    offer_id = str(data.get("offer_id") or data.get("wb_sku") or data.get("vendor_code") or "").strip()
    if offer_id:
        data["offer_id"] = offer_id
    if mp == "wildberries":
        data["vendor_code"] = str(data.get("vendor_code") or offer_id).strip()
        nm = data.get("nm_id") or data.get("nmID") or data.get("nmId")
        if nm not in (None, ""):
            data["nm_id"] = int(nm) if str(nm).isdigit() else nm
    elif mp == "yandex":
        data["vendor_code"] = str(data.get("vendor_code") or offer_id).strip()
        pid = data.get("product_id") or data.get("marketSku") or data.get("market_sku")
        if pid not in (None, ""):
            data["product_id"] = int(pid) if str(pid).isdigit() else pid
    else:
        pid = data.get("product_id") or data.get("ozon_product_id")
        if pid not in (None, ""):
            data["product_id"] = int(pid) if str(pid).isdigit() else pid
    return data


def validate_product_for_import(product: dict, marketplace: str) -> list[str]:
    errors: list[str] = []
    mp = normalize_marketplace_key(marketplace)
    offer_id = str(product.get("offer_id") or product.get("wb_sku") or "").strip()
    name = str(product.get("name") or "").strip()
    if not offer_id:
        errors.append("Укажите артикул.")
    if not name:
        errors.append("Укажите название.")
    if mp == "yandex":
        # Card upload to Yandex Market is not implemented yet; keep validation soft for local drafts.
        return errors
    if mp == "wildberries":
        if not str(product.get("category") or "").strip():
            errors.append("Выберите предмет Wildberries.")
    else:
        if not str(product.get("category") or "").strip():
            errors.append("Выберите категорию Ozon.")
        if not str(product.get("type") or "").strip():
            errors.append("Выберите тип товара Ozon.")
    req_ids = product.get("required_attributes") or []
    chars = product.get("characteristics") or {}
    names = product.get("required_attribute_names") or {}
    if isinstance(req_ids, list):
        for aid in req_ids:
            key = str(aid)
            val = chars.get(key) if isinstance(chars, dict) else None
            if val is None and isinstance(chars, dict):
                val = chars.get(aid)
            if val is None or str(val).strip() == "":
                label = names.get(key) or names.get(str(aid)) or key
                errors.append(f"Заполните обязательную характеристику «{label}».")
    if not normalize_marketplace_images(product):
        errors.append("Добавьте хотя бы одно фото с публичным HTTPS URL.")
    else:
        for u in normalize_marketplace_images(product):
            low = u.lower()
            if not low.startswith("https://"):
                errors.append("Фото должны быть по HTTPS (не http и не локальные URL).")
                break
            if "localhost" in low or "127.0.0.1" in low or ".local/" in low:
                errors.append("Фото с localhost не примет площадка — загрузите через Яндекс Диск или публичный URL.")
                break
    return errors


def fetch_wb_nm_id(provider, settings_obj: MarketplaceSettings, vendor_code: str) -> int | None:
    vendor_code = (vendor_code or "").strip()
    if not vendor_code:
        return None
    try:
        resp = request_json(
            provider=provider,
            marketplace="wb",
            method="POST",
            url=WB_ACTIONS["products.list"][1],
            headers=wb_headers(settings_obj),
            json_body={
                "settings": {
                    "cursor": {"limit": 50},
                    "filter": {"textSearch": vendor_code, "withPhoto": -1},
                }
            },
        )
    except MarketplaceError:
        return None
    cards = resp.get("cards") or (resp.get("data") or {}).get("cards") or []
    for card in cards:
        if not isinstance(card, dict):
            continue
        parsed = parse_wb_card(card)
        vc = str(parsed.get("vendor_code") or "").strip()
        if vc == vendor_code:
            nm = parsed.get("nm_id")
            if nm is not None:
                try:
                    return int(nm)
                except (TypeError, ValueError):
                    return None
    return None


def apply_import_identifiers_to_history(hist, marketplace: str, summary_items: list | None = None, nm_id=None) -> None:
    pdata = dict(hist.product_data or {})
    if marketplace == "wildberries":
        pdata["vendor_code"] = str(pdata.get("vendor_code") or hist.offer_id or "").strip()
        if nm_id is not None:
            pdata["nm_id"] = nm_id
    elif summary_items:
        for item in summary_items:
            if not isinstance(item, dict):
                continue
            if str(item.get("offer_id") or "") == str(hist.offer_id) and item.get("product_id") is not None:
                pdata["product_id"] = item.get("product_id")
                break
    hist.product_data = normalize_product_identifiers(pdata, marketplace)
    hist.save(update_fields=["product_data"])


def summarize_ozon_import_status(data: dict) -> dict:
    """Human-readable Ozon import task status."""
    result = data.get("result") if isinstance(data, dict) else {}
    if not isinstance(result, dict):
        result = data if isinstance(data, dict) else {}
    items = result.get("items") or []
    rows = []
    overall = "pending"
    for item in items:
        if not isinstance(item, dict):
            continue
        status = str(item.get("status") or "unknown").lower()
        errors = item.get("errors") or []
        err_text = ""
        if errors:
            err_text = "; ".join(
                str(e.get("message") or e.get("code") or e) if isinstance(e, dict) else str(e) for e in errors[:3]
            )
        rows.append(
            {
                "offer_id": item.get("offer_id") or "",
                "product_id": item.get("product_id"),
                "status": status,
                "errors": err_text,
            }
        )
        if status in ("failed", "error"):
            overall = "failed"
        elif status in ("imported", "success", "done") and overall != "failed":
            overall = "success"
    if not rows:
        overall = str(result.get("status") or "pending").lower()
    return {"status": overall, "items": rows, "raw": data}


# Paths Ozon turned off. Errors against them must not stick in alerts after we moved on.
RETIRED_API_ENDPOINT_SUFFIXES = (
    "/v3/posting/fbs/list",
    "/v3/posting/fbs/unfulfilled/list",
    "/v2/posting/fbo/list",
    "/v1/posting/digital/list",
    "/v3/finance/transaction/list",
    "/v3/finance/transaction/totals",
    "/v2/posting/fbs/package-label",  # sync label; create/get replacements stay active
)


def is_retired_api_endpoint(endpoint: str) -> bool:
    path = (endpoint or "").split("?", 1)[0].rstrip("/")
    if not path:
        return False
    for suffix in RETIRED_API_ENDPOINT_SUFFIXES:
        if not path.endswith(suffix):
            continue
        # Keep async label create/get; only the bare sync package-label is retired.
        if suffix == "/v2/posting/fbs/package-label" and (
            path.endswith("/package-label/create") or path.endswith("/package-label/get")
        ):
            continue
        return True
    return False


OZON_ACTIONS = {
    "categories.tree": ("POST", f"{OZON_BASE}/v1/description-category/tree"),
    "categories.attributes": ("POST", f"{OZON_BASE}/v1/description-category/attribute"),
    "categories.attribute_values": ("POST", f"{OZON_BASE}/v1/description-category/attribute/values"),
    "barcode.add": ("POST", f"{OZON_BASE}/v1/barcode/add"),
    "barcode.generate": ("POST", f"{OZON_BASE}/v1/barcode/generate"),
    "products.import": ("POST", f"{OZON_BASE}/v3/product/import"),
    "products.import_info": ("POST", f"{OZON_BASE}/v1/product/import/info"),
    "products.list": ("POST", f"{OZON_BASE}/v3/product/list"),
    "products.info": ("POST", f"{OZON_BASE}/v3/product/info/list"),
    "products.delete": ("POST", f"{OZON_BASE}/v1/product/archive"),
    "products.prices": ("POST", f"{OZON_BASE}/v1/product/import/prices"),
    "products.stocks": ("POST", f"{OZON_BASE}/v2/products/stocks"),
    "products.stocks_info": ("POST", f"{OZON_BASE}/v4/product/info/stocks"),
    # orders.list: v3 disabled 2026-08-31 → v4 (cursor pagination, postings at top level)
    "orders.list": ("POST", f"{OZON_BASE}/v4/posting/fbs/list"),
    "orders.info": ("POST", f"{OZON_BASE}/v3/posting/fbs/get"),
    "orders.cancel": ("POST", f"{OZON_BASE}/v3/posting/fbs/cancel"),
    # ship: use v4 (v3 marked obsolete / replaced in Seller API)
    "orders.ship": ("POST", f"{OZON_BASE}/v4/posting/fbs/ship"),
    # Labels: sync /v2/.../package-label removed by Ozon after 2026-11-02 → create + get
    "orders.label.create": ("POST", f"{OZON_BASE}/v3/posting/fbs/package-label/create"),
    "orders.label.get": ("POST", f"{OZON_BASE}/v2/posting/fbs/package-label/get"),
    "analytics.data": ("POST", f"{OZON_BASE}/v1/analytics/data"),
    "analytics.stocks": ("POST", f"{OZON_BASE}/v1/analytics/stock_on_warehouses"),
    # finance: /v3/finance/transaction/list disabled 2026-09-08 → accrual/by-day
    "finance.list": ("POST", f"{OZON_BASE}/v1/finance/accrual/by-day"),
    "warehouses.list": ("POST", f"{OZON_BASE}/v2/warehouse/list"),
    "actions.list": ("GET", f"{OZON_BASE}/v1/actions"),
    "reviews.list": ("POST", f"{OZON_BASE}/v1/review/list"),
    "reviews.answer": ("POST", f"{OZON_BASE}/v1/review/comment/create"),
}

WB_ACTIONS = {
    "categories.parents": ("GET", f"{WB_CONTENT}/content/v2/object/parent/all"),
    "categories.subjects": ("GET", f"{WB_CONTENT}/content/v2/object/all"),
    "categories.charcs": ("GET", f"{WB_CONTENT}/content/v2/object/charcs/{{subject_id}}"),
    "barcode.generate": ("POST", f"{WB_CONTENT}/content/v2/barcodes"),
    "products.upload": ("POST", f"{WB_CONTENT}/content/v2/cards/upload"),
    "products.upload_add": ("POST", f"{WB_CONTENT}/content/v2/cards/upload/add"),
    "products.moveNm": ("POST", f"{WB_CONTENT}/content/v2/cards/moveNm"),
    "products.list": ("POST", f"{WB_CONTENT}/content/v2/get/cards/list"),
    "products.filter": ("POST", f"{WB_CONTENT}/content/v2/get/cards/list"),
    "products.delete": ("POST", f"{WB_CONTENT}/content/v2/cards/delete/trash"),
    "products.prices": ("POST", f"{WB_PRICES}/api/v2/upload/task"),
    "products.stocks": ("PUT", f"{WB_MARKETPLACE}/api/v3/stocks/{{warehouseId}}"),
    "orders.list": ("GET", f"{WB_MARKETPLACE}/api/v3/orders/new"),
    "orders.info": ("GET", f"{WB_MARKETPLACE}/api/v3/orders/{{id}}"),
    "orders.cancel": ("PATCH", f"{WB_MARKETPLACE}/api/v3/orders/{{id}}/cancel"),
    "orders.stickers": ("POST", f"{WB_MARKETPLACE}/api/v3/orders/stickers"),
    "analytics.sales": ("GET", f"{WB_STATS}/api/v1/supplier/reportDetailByPeriod"),
    "analytics.stocks": ("GET", f"{WB_STATS}/api/v1/supplier/stocks"),
    "analytics.payments": ("GET", f"{WB_STATS}/api/v1/supplier/sales"),
    "analytics.nm_report": ("POST", f"{WB_ANALYTICS}/api/v2/nm-report/detail"),
    "tariffs.commission": ("GET", f"{WB_COMMON}/api/v1/tariffs/commission"),
    "tariffs.box": ("GET", f"{WB_COMMON}/api/v1/tariffs/box"),
    "products.prices_list": ("POST", f"{WB_PRICES}/api/v2/list/goods/filter"),
    "warehouses.list": ("GET", f"{WB_MARKETPLACE}/api/v3/warehouses"),
    "questions.list": ("GET", f"{WB_FEEDBACKS}/api/v1/questions"),
    "questions.answer": ("PATCH", f"{WB_FEEDBACKS}/api/v1/questions"),
    "feedbacks.list": ("GET", f"{WB_FEEDBACKS}/api/v1/feedbacks"),
    "feedbacks.answer": ("PATCH", f"{WB_FEEDBACKS}/api/v1/feedbacks"),
    "supplies.list": ("GET", f"{WB_MARKETPLACE}/api/v3/supplies"),
    "supplies.create": ("POST", f"{WB_MARKETPLACE}/api/v3/supplies"),
    "supplies.get": ("GET", f"{WB_MARKETPLACE}/api/v3/supplies/{{id}}"),
    "supplies.orders": ("GET", f"{WB_MARKETPLACE}/api/v3/supplies/{{id}}/orders"),
    "supplies.add_order": ("PATCH", f"{WB_MARKETPLACE}/api/v3/supplies/{{id}}/orders/{{orderId}}"),
    "supplies.deliver": ("PATCH", f"{WB_MARKETPLACE}/api/v3/supplies/{{id}}/deliver"),
    "supplies.delete": ("DELETE", f"{WB_MARKETPLACE}/api/v3/supplies/{{id}}"),
    # alias kept for older UI calls
    "supplies.close": ("PATCH", f"{WB_MARKETPLACE}/api/v3/supplies/{{id}}/deliver"),
}


YANDEX_ACTIONS = {
    "campaigns.list": ("GET", f"{YANDEX_MARKET_BASE}/v2/campaigns"),
    "products.list": ("POST", f"{YANDEX_MARKET_BASE}/v2/campaigns/{{campaignId}}/offers"),
    "products.prices": ("POST", f"{YANDEX_MARKET_BASE}/v2/campaigns/{{campaignId}}/offer-prices/updates"),
    "products.stocks": ("PUT", f"{YANDEX_MARKET_BASE}/v2/campaigns/{{campaignId}}/offers/stocks"),
    "products.stocks_info": ("POST", f"{YANDEX_MARKET_BASE}/v2/campaigns/{{campaignId}}/offers/stocks"),
    "orders.list": ("GET", f"{YANDEX_MARKET_BASE}/v2/campaigns/{{campaignId}}/orders"),
    "orders.info": ("GET", f"{YANDEX_MARKET_BASE}/v2/campaigns/{{campaignId}}/orders/{{orderId}}"),
    "orders.label": ("GET", f"{YANDEX_MARKET_BASE}/v2/campaigns/{{campaignId}}/orders/{{orderId}}/delivery/labels"),
    "orders.status": ("PUT", f"{YANDEX_MARKET_BASE}/v2/campaigns/{{campaignId}}/orders/{{orderId}}/status"),
}


def normalize_ozon_orders_list_payload(payload: dict | None) -> dict:
    """Adapt legacy v3 body (offset) to v4 cursor API."""
    body = dict(payload or {})
    body.pop("offset", None)
    if "cursor" not in body:
        body["cursor"] = ""
    if "limit" not in body:
        body["limit"] = 50
    if "dir" not in body:
        body["dir"] = "DESC"
    return body


def flatten_ozon_accrual(row: dict) -> dict:
    """Map accrual/by-day row to a shape close to old transaction/list operations."""
    if not isinstance(row, dict):
        return {}
    total = row.get("total_amount")
    if isinstance(total, dict):
        amount = total.get("amount")
    else:
        amount = total
    unit = str(row.get("unit_number") or "").strip()
    category = str(row.get("accrued_category") or row.get("type") or "").strip()
    return {
        "operation_id": row.get("accrual_id") or row.get("operation_id"),
        "operation_date": row.get("date") or row.get("operation_date"),
        "operation_type": category,
        "operation_type_name": category or unit or "начисление",
        "amount": amount,
        "posting": {"posting_number": unit} if unit else {},
        "raw": row,
    }


def fetch_ozon_finance_period(
    *,
    provider,
    settings: MarketplaceSettings,
    date_from: str,
    date_to: str | None = None,
    max_days: int = 14,
    max_pages_per_day: int = 20,
) -> dict:
    """
    Pull Ozon accruals for a date range via /v1/finance/accrual/by-day (one day per call).
    Returns {operations: [...], days: N} compatible with the finance UI.
    """
    from datetime import date, datetime, timedelta

    def _parse(d: str) -> date:
        text = str(d or "").strip()
        if "T" in text:
            text = text.split("T", 1)[0]
        return datetime.strptime(text[:10], "%Y-%m-%d").date()

    start = _parse(date_from)
    end = _parse(date_to) if date_to else start
    if end < start:
        start, end = end, start
    span = (end - start).days + 1
    if span > max_days:
        start = end - timedelta(days=max_days - 1)

    headers = ozon_headers(settings)
    url = OZON_ACTIONS["finance.list"][1]
    operations: list[dict] = []
    days_done = 0
    cur = start
    while cur <= end:
        last_id = ""
        for _ in range(max_pages_per_day):
            body: dict[str, Any] = {"date": cur.isoformat()}
            if last_id:
                body["last_id"] = last_id
            data = request_json(
                provider=provider,
                marketplace="ozon",
                method="POST",
                url=url,
                headers=headers,
                json_body=body,
            )
            rows = data.get("accruals") if isinstance(data, dict) else None
            if not isinstance(rows, list):
                rows = []
            for row in rows:
                flat = flatten_ozon_accrual(row)
                if flat:
                    operations.append(flat)
            last_id = str((data or {}).get("last_id") or "").strip()
            if not last_id or not rows:
                break
        days_done += 1
        cur += timedelta(days=1)
    return {"operations": operations, "result": {"operations": operations}, "days": days_done}


def resolve_url(template: str, extra: dict) -> str:
    url = template
    for key, val in (extra or {}).items():
        url = url.replace("{" + str(key) + "}", str(val))
        url = url.replace("{{" + str(key) + "}}", str(val))
    return url
