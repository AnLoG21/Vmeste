import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./marketplaceWorkspace.css";
import { renderProductCardVideo } from "./productCardVideo.js";
import {
  LAYOUT_OPTIONS,
  emptyCardDesignForm,
  normalizeDesign,
  renderProductCardSlide,
} from "./productCardTemplates.js";
import { EmptyState } from "./EmptyState.jsx";
import CardSlideCanvasEditor from "./CardSlideCanvasEditor.jsx";
import { hasCanvasScene, renderCanvasDesignToBlob } from "./cardSlideCanvas.js";
import {
  applyAttributeMirrors,
  extractOzonCategoryTree,
  flattenWbParents,
  flattenWbSubjects,
  normalizeOzonAttributes,
  normalizeOzonDictionaryValues,
  normalizeWbCharacteristics,
  splitCardAttributes,
  wbCharcInputType,
} from "./marketplaceCategoryHelpers.js";
import MarketplaceCategoryPicker from "./marketplaceCategoryPicker.jsx";
import { confirmDialog } from "./confirmDialog.js";
import SearchableSelect from "./marketplaceSearchableSelect.jsx";
import MarketplaceAnalyticsPanel from "./MarketplaceAnalyticsPanel.jsx";
import { aggregateBuhRows, extractRecords as extractAnalyticsRecords } from "./marketplaceAnalytics.js";
import {
  buildMarketplaceNotifications,
  countNotificationsByTab,
  notificationSummary,
} from "./marketplaceNotifications.js";

const TABS = [
  ["today", "Сегодня", "Сегодня"],
  ["create", "Создать", "Создать товар"],
  ["products", "Товары", "Товары"],
  ["manage", "Настройки", "Настройки"],
  ["orders", "Заказы", "Заказы"],
  ["supplies", "Поставки", "Поставки"],
  ["analytics", "Аналитика", "Аналитика"],
  ["finance", "Финансы", "Финансы"],
  ["reviews", "Отзывы", "Отзывы и вопросы"],
  ["logs", "Логи", "Логи API"],
];

const TAB_ALIASES = {
  settings: "manage",
  keys: "manage",
  управление: "manage",
};

const BEGINNER_TAB_IDS = new Set(["today", "create", "products", "manage"]);
const MP_UI_MODE_KEY = "vmeste_mp_ui_mode";
const MP_ONBOARD_DONE_KEY = "vmeste_mp_onboard_done";

function readMpUiMode() {
  try {
    const v = localStorage.getItem(MP_UI_MODE_KEY);
    return v === "advanced" ? "advanced" : "beginner";
  } catch {
    return "beginner";
  }
}

function writeMpUiMode(mode) {
  try {
    localStorage.setItem(MP_UI_MODE_KEY, mode);
  } catch {
    /* ignore */
  }
}

function readOnboardDone() {
  try {
    return localStorage.getItem(MP_ONBOARD_DONE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeOnboardDone() {
  try {
    localStorage.setItem(MP_ONBOARD_DONE_KEY, "1");
  } catch {
    /* ignore */
  }
}

function isPublicHttpsUrl(raw) {
  const u = String(raw || "").trim();
  if (!u) return false;
  try {
    const url = new URL(u);
    if (url.protocol !== "https:") return false;
    const host = url.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".local")) return false;
    return true;
  } catch {
    return false;
  }
}

function historyHasSuccessfulImport(rows) {
  return (rows || []).some((h) => {
    const st = String(h?.status || "").toLowerCase();
    const imp = String(h?.import_status || "").toLowerCase();
    if (st === "sandbox" || st === "pending" || st === "failed") return false;
    return st === "success" || imp === "success" || st === "synced";
  });
}

function warehouseStorageKey(marketplace) {
  const key = marketplace === "wildberries" ? "wb" : marketplace === "yandex" ? "ym" : "ozon";
  return `vmeste_mp_warehouse_${key}`;
}

function readStoredWarehouse(marketplace) {
  try {
    return String(localStorage.getItem(warehouseStorageKey(marketplace)) || "").trim();
  } catch {
    return "";
  }
}

function writeStoredWarehouse(marketplace, id) {
  try {
    if (id) localStorage.setItem(warehouseStorageKey(marketplace), String(id));
    else localStorage.removeItem(warehouseStorageKey(marketplace));
  } catch {
    /* ignore */
  }
}

const MEDIA_LIMITS = {
  ozon: { photos: 15, videos: 1 },
  wildberries: { photos: 30, videos: 1 },
};

function mediaLimitsFor(marketplace) {
  if (marketplace === "wildberries") return MEDIA_LIMITS.wildberries;
  if (marketplace === "yandex") return MEDIA_LIMITS.ozon;
  return MEDIA_LIMITS.ozon;
}

function isVideoMediaItem(item) {
  if (!item) return false;
  if (typeof item === "string") return /\.webm($|\?)/i.test(item);
  return item.kind === "video" || /\.webm($|\?)/i.test(item.url || item.previewUrl || "");
}

function countMediaItems(images) {
  const list = Array.isArray(images) ? images : [];
  let photos = 0;
  let videos = 0;
  for (const item of list) {
    if (isVideoMediaItem(item)) videos += 1;
    else photos += 1;
  }
  return { photos, videos };
}

function isVideoFile(file) {
  return (file?.type || "").startsWith("video/") || /\.(webm|mp4|mov)$/i.test(file?.name || "");
}

const emptyProduct = () => ({
  offer_id: "",
  name: "",
  brand: "",
  price: "",
  stock: "0",
  description: "",
  barcode: "",
  category: "",
  type: "",
  characteristics: {},
  images: [],
});

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path
        fill="currentColor"
        d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"
      />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

function sortAttributesRequiredFirst(fields) {
  return [...(fields || [])].sort((a, b) => {
    const ra = a?.required ? 0 : 1;
    const rb = b?.required ? 0 : 1;
    if (ra !== rb) return ra - rb;
    return String(a?.name || "").localeCompare(String(b?.name || ""), "ru");
  });
}

function charFilled(product, field) {
  const val = product?.characteristics?.[field.id];
  return val != null && String(val).trim() !== "";
}

function buildVisibilityChecklist(product, mp, attributeFields) {
  const images = (Array.isArray(product.images) ? product.images : [])
    .filter((x) => (typeof x === "string" ? true : x?.kind !== "video"))
    .map((x) => publicUrlFor(x))
    .filter(Boolean);
  const descLen = String(product.description || "").trim().length;
  const required = attributeFields.filter((f) => f.required);
  const optional = attributeFields.filter((f) => !f.required);
  const reqFilled = required.filter((f) => charFilled(product, f)).length;
  const optFilled = optional.filter((f) => charFilled(product, f)).length;
  const items = [
    {
      id: "name",
      label: "Название товара",
      hint: "Укажите название, по которому ищут товар",
      done: Boolean(String(product.name || "").trim()),
      weight: 15,
    },
    {
      id: "category",
      label: mp === "wildberries" ? "Предмет WB" : "Категория и тип Ozon",
      hint: "Без категории карточку не примут",
      done:
        mp === "wildberries"
          ? Boolean(String(product.category || "").trim())
          : Boolean(String(product.category || "").trim() && String(product.type || "").trim()),
      weight: 15,
    },
    {
      id: "photos",
      label: images.length >= 5 ? "Фото (5+)" : images.length >= 3 ? "Фото (3+)" : "Фото (минимум 1)",
      hint: "Добавьте 3 или больше фото",
      done: images.length >= 1,
      partial: images.length >= 3,
      weight: 20,
    },
    {
      id: "description",
      label: descLen >= 200 ? "Описание (подробное)" : "Описание (от 80 символов)",
      hint: "Опишите товар и его характеристики",
      done: descLen >= 80,
      partial: descLen >= 200,
      weight: 15,
    },
    {
      id: "brand",
      label: "Бренд",
      hint: "Укажите бренд, если он есть в фильтрах площадки",
      done: Boolean(String(product.brand || "").trim()),
      weight: 5,
    },
    {
      id: "price",
      label: "Цена",
      hint: "Актуальная цена продажи",
      done: Boolean(String(product.price || "").trim()) && !Number.isNaN(Number(String(product.price).replace(",", "."))),
      weight: 5,
    },
    {
      id: "barcode",
      label: "Штрихкод",
      hint: "Нужен для склада и поставок",
      done: Boolean(String(product.barcode || "").trim()),
      weight: 5,
    },
    {
      id: "required_attrs",
      label: required.length ? `Обязательные характеристики (${reqFilled}/${required.length})` : "Обязательные характеристики",
      hint: "Без них площадка отклонит карточку",
      done: required.length === 0 || reqFilled === required.length,
      weight: 15,
    },
    {
      id: "optional_attrs",
      label: optional.length ? `Доп. характеристики (${optFilled}/${optional.length})` : "Доп. характеристики",
      hint: "Заполните доступные дополнительные поля",
      done: optional.length === 0 || optFilled >= Math.ceil(optional.length * 0.5),
      partial: optional.length > 0 && optFilled > 0,
      weight: 5,
    },
  ];
  let score = 0;
  let max = 0;
  for (const item of items) {
    max += item.weight;
    if (item.done) score += item.weight;
    else if (item.partial) score += item.weight * 0.5;
  }
  const percent = max ? Math.round((score / max) * 100) : 0;
  return { items, percent, reqFilled, requiredCount: required.length, optFilled, optionalCount: optional.length };
}

function MpBarChart({ items, valueKey = "value", labelKey = "label", color = "#1f6feb" }) {
  const list = (items || []).slice(0, 12);
  const max = Math.max(1, ...list.map((x) => Number(x[valueKey]) || 0));
  if (!list.length) return <p className="muted small">Нет данных для графика</p>;
  return (
    <div className="mp-bars" role="img" aria-label="Столбчатая диаграмма">
      {list.map((item, i) => {
        const v = Number(item[valueKey]) || 0;
        const pct = Math.round((v / max) * 100);
        return (
          <div key={item.id ?? item[labelKey] ?? i} className="mp-bar-row">
            <span className="mp-bar-label" title={item[labelKey]}>
              {item[labelKey]}
            </span>
            <div className="mp-bar-track">
              <div className="mp-bar-fill" style={{ width: `${pct}%`, background: color }} />
            </div>
            <span className="mp-bar-value">{Number.isFinite(v) ? (Math.round(v * 100) / 100).toLocaleString("ru-RU") : v}</span>
          </div>
        );
      })}
    </div>
  );
}

function normalizeQuestions(data) {
  const rows = extractRecords(data);
  return rows.map((row, i) => ({
    key: String(row.id || i),
    id: row.id,
    text: row.text || row.questionText || "",
    product: row.productDetails?.productName || row.productName || row.nmId || "—",
    date: row.createdDate || row.created_at || "",
    answered: Boolean(row.answer?.text || row.state === "wbRuAnswered" || row.wasViewed),
    raw: row,
  }));
}

function parseAnalyticsCharts(data, marketplace) {
  const sales = [];
  const stocks = [];
  const unit = [];
  if (!data || data.sandbox) return { sales, stocks, unit };

  if (marketplace === "wildberries") {
    const rows = Array.isArray(data) ? data : extractRecords(data);
    const bySku = {};
    for (const row of rows) {
      const sku = String(row.supplierArticle || row.sa_name || row.nmId || row.barcode || "SKU");
      const qty = Number(row.quantity || row.quantityFull || row.sale_qty || 1) || 0;
      const money = Number(row.ppvz_for_pay || row.finishedPrice || row.priceWithDisc || row.retail_amount || 0) || 0;
      if (!bySku[sku]) bySku[sku] = { label: sku, qty: 0, revenue: 0 };
      bySku[sku].qty += qty;
      bySku[sku].revenue += money;
    }
    for (const v of Object.values(bySku)) {
      sales.push({ label: v.label, value: v.qty });
      unit.push({
        label: v.label,
        value: v.qty ? Math.round((v.revenue / v.qty) * 100) / 100 : 0,
        revenue: Math.round(v.revenue * 100) / 100,
        qty: v.qty,
      });
    }
    sales.sort((a, b) => b.value - a.value);
    unit.sort((a, b) => b.revenue - a.revenue);
  } else {
    const result = data.result || data;
    const rows = result?.data || result?.items || extractRecords(data);
    for (const row of rows) {
      const dims = row.dimensions || row.dimension || [];
      const metrics = row.metrics || [];
      const label = Array.isArray(dims) ? String(dims[0] ?? "SKU") : String(dims || "SKU");
      const revenue = Number(metrics[0] ?? row.revenue ?? 0) || 0;
      const qty = Number(metrics[1] ?? row.ordered_units ?? 0) || 0;
      sales.push({ label, value: qty });
      unit.push({
        label,
        value: qty ? Math.round((revenue / qty) * 100) / 100 : revenue,
        revenue,
        qty,
      });
    }
    sales.sort((a, b) => b.value - a.value);
    unit.sort((a, b) => b.revenue - a.revenue);
  }
  return { sales: sales.slice(0, 12), stocks, unit: unit.slice(0, 12) };
}

function parseStocksChart(data, marketplace) {
  const stocks = [];
  if (!data || data.sandbox) return stocks;
  if (marketplace === "wildberries") {
    const rows = Array.isArray(data) ? data : extractRecords(data);
    const byWh = {};
    for (const row of rows) {
      const label = String(row.warehouseName || row.warehouse || row.scName || "Склад");
      const qty = Number(row.quantity || row.quantityFull || row.quantityWarehousesFull || 0) || 0;
      byWh[label] = (byWh[label] || 0) + qty;
    }
    for (const [label, value] of Object.entries(byWh)) stocks.push({ label, value });
  } else {
    const rows = data?.result?.rows || data?.rows || extractRecords(data);
    for (const row of rows) {
      const label = String(row.warehouse_name || row.warehouse || row.name || "Склад");
      const qty = Number(row.free_to_sell_amount ?? row.promised_amount ?? row.stock ?? row.quantity ?? 0) || 0;
      stocks.push({ label, value: qty });
    }
  }
  stocks.sort((a, b) => b.value - a.value);
  return stocks.slice(0, 12);
}

function humanizeMarketplaceError(raw, status) {
  const text = String(raw || "").trim();
  const low = text.toLowerCase();
  const code = Number(status) || 0;
  if (low.includes("obsolete method") || low.includes("method is deprecated")) {
    return "Метод API устарел. Обновите кабинет. Используется новая версия endpoint.";
  }
  if (code === 429 || low.includes("rate limit") || low.includes("max rate") || low.includes("too many requests")) {
    return "Слишком частые запросы к площадке (лимит ~2/сек). Подождите пару секунд и повторите.";
  }
  if (
    low.includes("permissiondenied") ||
    low.includes("permission denied") ||
    low.includes("not available with existing subscription") ||
    (low.includes("subscription") && (low.includes("not available") || low.includes("rpc error")))
  ) {
    return "Раздел недоступен на тарифе кабинета продавца (часто отзывы Premium). Проверьте подписку в Ozon/WB.";
  }
  if (low.includes("раздел недоступен") || low.includes("слишком частые")) return text;
  if (code === 401 || low.includes("unauthorized") || low.includes("invalid api")) {
    return "Ключ API отклонён. Проверьте ключи во вкладке «Ключи» и боевой режим в шапке.";
  }
  if (code === 403 || low.includes("forbidden")) {
    return "Нет доступа к методу API. Проверьте права ключа и тариф площадки.";
  }
  if (low.includes("desc =")) {
    const parts = text.split(/desc\s*=/i);
    if (parts[1]) return parts[1].trim().slice(0, 400);
  }
  return text || "Ошибка площадки";
}

function daysAgoIso(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 19) + "Z";
}

/** RFC3339 for Ozon finance / protobuf Timestamp (date-only "YYYY-MM-DD" is rejected). */
function ozonTimestampDaysAgo(days) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString().replace(/\.\d{3}Z$/, ".000Z");
}

function ozonTimestampNow() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, ".000Z");
}

function parseCsv(text) {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(/[;,]/).map((h) => h.trim().toLowerCase());
  return lines.slice(1).map((line) => {
    const cols = line.split(/[;,]/);
    const row = {};
    headers.forEach((h, i) => {
      row[h] = (cols[i] || "").trim();
    });
    return {
      offer_id: row.offer_id || row.sku || row.артикул || "",
      name: row.name || row.title || row.название || "",
      brand: row.brand || row.бренд || "",
      price: row.price || row.цена || "0",
      stock: Number(row.stock || row.остаток || 0),
      description: row.description || row.описание || "",
      barcode: row.barcode || row.штрихкод || "",
      category: row.category || row.категория || "",
    };
  });
}

function extractRecords(data) {
  if (!data || data.sandbox) return [];
  const queue = [data];
  const seen = new Set();
  while (queue.length) {
    const cur = queue.shift();
    if (!cur || typeof cur !== "object") continue;
    if (seen.has(cur)) continue;
    seen.add(cur);
    if (Array.isArray(cur)) {
      if (cur.length && cur.every((x) => x && typeof x === "object" && !Array.isArray(x))) return cur;
      cur.forEach((x) => queue.push(x));
      continue;
    }
    Object.values(cur).forEach((v) => queue.push(v));
  }
  return [];
}

function recordTitle(row) {
  if (!row || typeof row !== "object") return String(row ?? "—");
  return (
    row.name ||
    row.title ||
    row.offer_id ||
    row.vendorCode ||
    row.posting_number ||
    row.text ||
    row.nmID ||
    row.id ||
    row.sku ||
    "Запись"
  );
}

function recordHint(row) {
  if (!row || typeof row !== "object") return "";
  const bits = [row.offer_id, row.vendorCode, row.status, row.price, row.date, row.createdDate].filter(Boolean);
  return bits.slice(0, 3).join(" · ");
}

function normalizeOrders(data, marketplace) {
  const rows = extractRecords(data);
  return rows.map((row, i) => {
    if (marketplace === "wildberries") {
      const status = row.supplierStatus || row.wbStatus || row.status || "new";
      return {
        key: String(row.id || row.orderUid || i),
        id: row.id,
        number: String(row.id || row.orderUid || "—"),
        status,
        status_label: orderStatusLabel(status, "wildberries"),
        date: row.createdAt || row.created_at || "",
        sku: row.skus?.[0] || row.article || row.nmId || "",
        price: row.convertedPrice != null ? (Number(row.convertedPrice) / 100).toFixed(2) : row.price || "",
        raw: row,
      };
    }
    if (marketplace === "yandex") {
      const status = row.status || row.substatus || "—";
      const items = row.items || row.orderItems || [];
      const sku = items[0]?.offerId || items[0]?.shopSku || row.shopOrderId || "";
      return {
        key: String(row.id || row.orderId || i),
        id: row.id || row.orderId,
        number: String(row.id || row.orderId || "—"),
        status,
        status_label: orderStatusLabel(status, "yandex"),
        date: row.creationDate || row.updatedAt || row.updateDate || "",
        sku: sku || "",
        price: row.buyerTotal || row.total || items[0]?.buyerPrice || "",
        title: items
          .map((p) => p.offerName || p.offerId)
          .filter(Boolean)
          .slice(0, 2)
          .join(", "),
        raw: row,
      };
    }
    const products = row.products || [];
    const names = products.map((p) => p.name || p.offer_id).filter(Boolean).slice(0, 2).join(", ");
    const status = row.status || row.posting_status || "—";
    return {
      key: String(row.posting_number || row.order_id || i),
      id: row.posting_number,
      number: row.posting_number || String(row.order_id || "—"),
      status,
      status_label: orderStatusLabel(status, "ozon"),
      date: row.in_process_at || row.created_at || "",
      sku: products[0]?.offer_id || "",
      price: products[0]?.price || "",
      title: names || "—",
      can_ship: ["awaiting_packaging", "awaiting_approve"].includes(String(status)),
      can_label: ["awaiting_deliver", "delivering", "awaiting_packaging"].includes(String(status)) || Boolean(row.posting_number),
      raw: row,
    };
  });
}

function orderStatusLabel(status, marketplace) {
  const s = String(status || "").toLowerCase();
  const ozon = {
    awaiting_registration: "Ожидает регистрации",
    acceptance_in_progress: "Идёт приёмка",
    awaiting_approve: "Ожидает подтверждения",
    awaiting_packaging: "Ожидает сборки",
    awaiting_deliver: "Ожидает отгрузки",
    delivering: "Доставляется",
    driver_pickup: "У водителя",
    delivered: "Доставлен",
    cancelled: "Отменён",
    not_accepted: "Не принят на сортировке",
  };
  const wb = {
    new: "Новый",
    confirm: "На сборке",
    complete: "В доставке",
    cancel: "Отменён",
  };
  const ym = {
    processing: "В обработке",
    delivery: "Доставка",
    delivered: "Доставлен",
    cancelled: "Отменён",
    pickup: "Самовывоз",
    pending: "Ожидает",
  };
  if (marketplace === "wildberries") return wb[s] || status || "—";
  if (marketplace === "yandex") return ym[s] || status || "—";
  return ozon[s] || status || "—";
}

function emptyBulkRow() {
  return { offer_id: "", nm_id: "", product_id: "", price: "", stock: "" };
}

function parseBulkCsv(text) {
  const lines = String(text || "")
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];
  const sep = lines[0].includes(";") ? ";" : ",";
  const headers = lines[0].split(sep).map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ""));
  const idx = (names) => {
    for (const n of names) {
      const i = headers.indexOf(n);
      if (i >= 0) return i;
    }
    return -1;
  };
  const iOffer = idx(["offer_id", "артикул", "vendorcode", "vendor_code", "sku"]);
  const iNm = idx(["nm_id", "nmid", "nm"]);
  const iPid = idx(["product_id", "productid"]);
  const iPrice = idx(["price", "цена"]);
  const iStock = idx(["stock", "остаток", "qty", "quantity"]);
  const start = headers.some((h) => ["offer_id", "артикул", "price", "цена", "stock", "остаток"].includes(h)) ? 1 : 0;
  const rows = [];
  for (let li = start; li < lines.length; li += 1) {
    const cols = lines[li].split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
    const offer = iOffer >= 0 ? cols[iOffer] : cols[0] || "";
    if (!offer && !(iNm >= 0 && cols[iNm])) continue;
    rows.push({
      offer_id: offer || "",
      nm_id: iNm >= 0 ? cols[iNm] || "" : "",
      product_id: iPid >= 0 ? cols[iPid] || "" : "",
      price: iPrice >= 0 ? cols[iPrice] || "" : cols[1] || "",
      stock: iStock >= 0 ? cols[iStock] || "" : cols[2] || "",
    });
  }
  return rows;
}

function normalizeReviews(data, marketplace) {
  const rows = extractRecords(data);
  return rows.map((row, i) => {
    if (marketplace === "wildberries") {
      return {
        key: String(row.id || i),
        id: row.id,
        rating: row.productValuation ?? row.valuation ?? "—",
        text: row.text || row.feedbackText || "",
        product: row.productDetails?.productName || row.productName || row.nmId || "—",
        date: row.createdDate || row.created_at || "",
        answered: Boolean(row.answer?.text || row.wasViewed),
        raw: row,
      };
    }
    return {
      key: String(row.id || row.uuid || i),
      id: row.id || row.uuid,
      rating: row.score ?? row.rating ?? "—",
      text: row.text || row.comment || "",
      product: row.sku || row.offer_id || row.product_id || "—",
      date: row.published_at || row.created_at || "",
      answered: Boolean(row.comments_amount || row.is_commented),
      raw: row,
    };
  });
}

function downloadCsv(filename, headers, rows) {
  const escape = (v) => {
    const s = String(v ?? "");
    if (/[;"\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const lines = [headers.join(";")];
  for (const row of rows) lines.push(row.map(escape).join(";"));
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function cleanAiDescription(text) {
  return String(text || "")
    .replace(/\r/g, "")
    .replace(/[*_`#]+/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function publicUrlFor(item) {
  if (!item) return "";
  if (typeof item === "string") return item;
  return item.public_url || item.disk_url || item.url || "";
}

function productStatusLabel(status) {
  const s = String(status || "").toLowerCase().trim();
  const map = {
    pending: "Ожидает",
    success: "Готово",
    failed: "Ошибка",
    synced: "С площадки",
    sandbox: "Тест",
    imported: "Загружен",
    processing: "В обработке",
    error: "Ошибка",
    done: "Готово",
  };
  if (!s) return "—";
  return map[s] || status;
}

function importStatusLabel(row) {
  if (!row) return "—";
  if (row.import_status) return productStatusLabel(row.import_status);
  if (row.import_task_id) return "Ожидает";
  return productStatusLabel(row.status);
}

function formatMarketplaceId(value) {
  if (value == null || value === "") return "—";
  return String(value);
}

function productThumbUrl(row) {
  if (!row) return "";
  if (row.image_url) return String(row.image_url);
  const images = row.product?.images;
  if (!Array.isArray(images) || !images.length) return "";
  for (const img of images) {
    if (typeof img === "string" && img.startsWith("http")) return img;
    const url = publicUrlFor(img) || img?.thumb_url || "";
    if (url && String(url).startsWith("http")) return String(url);
  }
  return "";
}

function variantGroupKey(row) {
  if (!row) return "";
  return String(
    row.variant_group_id ||
      row.product?.variant_group_id ||
      row.imt_id ||
      row.product?.imt_id ||
      row.product?.model_name ||
      "",
  ).trim();
}

function sppRuleForRow(rules, row) {
  const list = Array.isArray(rules) ? rules : [];
  if (!row) return null;
  const ids = marketplaceIdsFromRow(row);
  const offer = String(row?.offer_id || ids.vendorCode || "").trim();
  const nm = String(ids.nmId || "").trim();
  const hid = Number(row.id);
  return (
    list.find((r) => hid && Number(r.history_id) === hid) ||
    list.find((r) => offer && String(r.offer_id || "") === offer && String(r.nm_id || "") === nm) ||
    list.find((r) => offer && String(r.offer_id || "") === offer && !String(r.nm_id || "").trim()) ||
    null
  );
}

function holdRuleKey(row, draft = {}) {
  const ids = row ? marketplaceIdsFromRow(row) : { vendorCode: "", nmId: "" };
  const offer = String(draft.offer_id || row?.offer_id || ids.vendorCode || "").trim();
  const nm = String(draft.nm_id || ids.nmId || "").trim();
  const hid = Number(draft.history_id || row?.id || 0);
  if (hid) return `id:${hid}`;
  return `sku:${offer}|${nm}`;
}

/** Horizontal scroll with mirrored top + bottom bars (landing peach scrollbar). */
function MpDualHScroll({ children, className = "", depsKey = "" }) {
  const rootRef = useRef(null);
  const topRef = useRef(null);
  const bodyRef = useRef(null);
  const spacerRef = useRef(null);
  const syncingRef = useRef(false);

  const syncSpacer = useCallback(() => {
    const body = bodyRef.current;
    const spacer = spacerRef.current;
    if (!body || !spacer) return;
    spacer.style.width = `${Math.max(body.scrollWidth, body.clientWidth)}px`;
  }, []);

  useEffect(() => {
    syncSpacer();
    const body = bodyRef.current;
    if (!body || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => syncSpacer());
    ro.observe(body);
    const table = body.querySelector("table");
    if (table) ro.observe(table);
    window.addEventListener("resize", syncSpacer);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", syncSpacer);
    };
  }, [syncSpacer, depsKey, children]);

  useEffect(() => {
    const root = rootRef.current;
    const body = bodyRef.current;
    if (!root || !body) return undefined;

    const onWheel = (e) => {
      const canScrollX = body.scrollWidth > body.clientWidth + 1;
      const canScrollY = body.scrollHeight > body.clientHeight + 1;
      const dy = e.deltaY;
      const dx = e.deltaX;
      if (!dx && !dy) return;

      // Trackpad horizontal or remapped vertical → keep scroll inside the table.
      if (canScrollX && (Math.abs(dx) >= Math.abs(dy) || !canScrollY || e.shiftKey)) {
        const delta = Math.abs(dx) >= Math.abs(dy) && dx ? dx : dy;
        const max = body.scrollWidth - body.clientWidth;
        const next = Math.min(max, Math.max(0, body.scrollLeft + delta));
        e.preventDefault();
        e.stopPropagation();
        if (next !== body.scrollLeft) {
          body.scrollLeft = next;
          if (topRef.current) topRef.current.scrollLeft = next;
        }
        return;
      }

      if (canScrollY) {
        const maxY = body.scrollHeight - body.clientHeight;
        const nextY = Math.min(maxY, Math.max(0, body.scrollTop + dy));
        const blocked =
          (dy < 0 && body.scrollTop <= 0) || (dy > 0 && body.scrollTop >= maxY - 0.5);
        if (!blocked || nextY !== body.scrollTop) {
          e.stopPropagation();
        }
        if (blocked) {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    };

    // React's onWheel is passive — preventDefault only works with a native listener.
    root.addEventListener("wheel", onWheel, { passive: false });
    return () => root.removeEventListener("wheel", onWheel);
  }, [depsKey]);

  function onScroll(source) {
    if (syncingRef.current) return;
    syncingRef.current = true;
    const left = source.scrollLeft;
    if (topRef.current && source !== topRef.current) topRef.current.scrollLeft = left;
    if (bodyRef.current && source !== bodyRef.current) bodyRef.current.scrollLeft = left;
    syncingRef.current = false;
  }

  return (
    <div className={`mp-hscroll ${className}`.trim()} ref={rootRef}>
      <div
        className="mp-hscroll-bar mp-hscroll-bar--top"
        ref={topRef}
        onScroll={(e) => onScroll(e.currentTarget)}
        aria-hidden
      >
        <div className="mp-hscroll-spacer" ref={spacerRef} />
      </div>
      <div className="mp-hscroll-body" ref={bodyRef} onScroll={(e) => onScroll(e.currentTarget)}>
        {children}
      </div>
    </div>
  );
}

function validateProductForImport(row, marketplace, fields) {
  const errors = [];
  const offerId = String(row.offer_id || row.wb_sku || "").trim();
  const name = String(row.name || "").trim();
  if (!offerId) errors.push("Укажите артикул.");
  if (!name) errors.push("Укажите название.");
  if (marketplace === "wildberries") {
    if (!String(row.category || "").trim()) errors.push("Выберите предмет Wildberries.");
  } else if (marketplace === "yandex") {
    // Card upload to YM is not supported yet; keep local draft validation soft.
  } else {
    if (!String(row.category || "").trim()) errors.push("Выберите категорию Ozon.");
    if (!String(row.type || "").trim()) errors.push("Выберите тип товара Ozon.");
  }
  for (const field of fields.filter((f) => f.required)) {
    const val = row.characteristics?.[field.id];
    if (val == null || String(val).trim() === "") {
      errors.push(`Заполните обязательную характеристику «${field.name}».`);
    }
  }
  const price = String(row.price ?? "").trim();
  if (price && Number.isNaN(Number(price.replace(",", ".")))) {
    errors.push("Цена должна быть числом.");
  }
  const images = (Array.isArray(row.images) ? row.images : [])
    .filter((x) => (typeof x === "string" ? true : x?.kind !== "video"))
    .map((x) => publicUrlFor(x))
    .filter(Boolean);
  if (!images.length) {
    errors.push("Добавьте хотя бы одно фото с публичным HTTPS URL. Подойдёт Яндекс Диск или загрузка в кабинете.");
  } else if (!images.every(isPublicHttpsUrl)) {
    errors.push("Фото должны быть публичными HTTPS-ссылками (не localhost). Подключите Яндекс Диск или загрузите файл заново.");
  }
  return errors;
}

function marketplaceIdsFromRow(row) {
  const product = row?.product || row?.product_data || {};
  return {
    vendorCode: row?.vendor_code || product.vendor_code || row?.offer_id || product.offer_id || product.shopSku || "",
    nmId: row?.nm_id ?? product.nm_id ?? product.nmID ?? product.nmId ?? "",
    productId:
      row?.product_id ??
      product.product_id ??
      product.ozon_product_id ??
      product.marketSku ??
      product.market_sku ??
      "",
  };
}

export default function MarketplaceWorkspace({ authFetch, API_URL, accessPerms, initialTab = null, onInitialTabConsumed }) {
  const canViewKeys = accessPerms?.marketplace_view_keys !== false;
  const canManageOrders = accessPerms?.marketplace_manage_orders !== false;
  const canManageCatalog = accessPerms?.marketplace_manage_catalog !== false;
  const [uiMode, setUiMode] = useState(readMpUiMode);
  const isBeginner = uiMode === "beginner";
  const [onboardStep, setOnboardStep] = useState(1);
  const [onboardDismissed, setOnboardDismissed] = useState(readOnboardDone);
  const [tab, setTab] = useState(canManageOrders ? "today" : canManageCatalog ? "create" : "manage");

  useEffect(() => {
    if (!initialTab) return;
    const mapped = TAB_ALIASES[String(initialTab)] || initialTab;
    setTab(mapped);
    onInitialTabConsumed?.();
  }, [initialTab, onInitialTabConsumed]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState(null);
  const menuBtnRef = useRef(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);

  const [mp, setMp] = useState("ozon");
  const mpAutoPickedRef = useRef(false);
  const [settings, setSettings] = useState(null);
  const [keysForm, setKeysForm] = useState({
    ozon_client_id: "",
    ozon_api_key: "",
    wb_api_key: "",
    yandex_market_api_key: "",
    yandex_market_campaign_id: "",
    yandex_disk_token: "",
    environment: "sandbox",
    low_stock_threshold: 5,
    price_protect_enabled: false,
    price_min_floor_percent: 10,
    ozon_disable_auto_actions: true,
    spp_reprice_enabled: false,
    spp_rules: [],
    notify_telegram: true,
    notify_push: true,
    notify_on_new_orders: true,
    notify_on_sync_errors: true,
  });
  const [selectedProductIds, setSelectedProductIds] = useState([]);
  const [mergeModelName, setMergeModelName] = useState("");
  const [priceHoldDraft, setPriceHoldDraft] = useState({});
  const [repricePlans, setRepricePlans] = useState([]);
  const [collapsedGroups, setCollapsedGroups] = useState({});
  const [history, setHistory] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [replyTemplates, setReplyTemplates] = useState([]);
  const [replyTemplateForm, setReplyTemplateForm] = useState({ name: "", kind: "review", body: "" });
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState("");
  const [product, setProduct] = useState(emptyProduct);
  const [batch, setBatch] = useState([emptyProduct()]);
  const [csvText, setCsvText] = useState("offer_id,name,brand,price,stock,description\nSKU-1,Товар,Бренд,1290,10,Описание");
  const [search, setSearch] = useState("");
  const [live, setLive] = useState(null);
  const [orderRows, setOrderRows] = useState([]);
  const [reviewRows, setReviewRows] = useState([]);
  const [questionRows, setQuestionRows] = useState([]);
  const [reviewsUnansweredOnly, setReviewsUnansweredOnly] = useState(true);
  const [replyDraft, setReplyDraft] = useState({ open: false, kind: "review", id: null, text: "", label: "" });
  const [selectedReplyTemplateId, setSelectedReplyTemplateId] = useState("");
  const [logRows, setLogRows] = useState([]);
  const [financeRows, setFinanceRows] = useState([]);
  const [actionRows, setActionRows] = useState([]);
  const [alerts, setAlerts] = useState(null);
  const [opsSummary, setOpsSummary] = useState(null);
  const [analyticsCharts, setAnalyticsCharts] = useState({ sales: [], stocks: [], unit: [] });
  const [webhookSecretOnce, setWebhookSecretOnce] = useState("");
  const [warehouseId, setWarehouseId] = useState(() => readStoredWarehouse("ozon"));
  const [warehouseOptions, setWarehouseOptions] = useState([]);
  const [supplyRows, setSupplyRows] = useState([]);
  const [supplyName, setSupplyName] = useState("");
  const [selectedSupplyId, setSelectedSupplyId] = useState("");
  const [rowMenuId, setRowMenuId] = useState(null);
  const [rowMenuPos, setRowMenuPos] = useState(null);
  const [priceStock, setPriceStock] = useState({ offer_id: "", nm_id: "", price: "", stock: "" });
  const [bulkRows, setBulkRows] = useState([emptyBulkRow(), emptyBulkRow(), emptyBulkRow()]);
  const [bulkCsv, setBulkCsv] = useState("offer_id,price,stock\nSKU-1,1290,10\nSKU-2,990,5");
  const [orderStatusFilter, setOrderStatusFilter] = useState("");
  const [templateForm, setTemplateForm] = useState({ name: "", brand: "", description_text: "", price: "", stock: "0" });
  const [aiFeatures, setAiFeatures] = useState("");
  const [cardDesigns, setCardDesigns] = useState([]);
  const [selectedCardDesignId, setSelectedCardDesignId] = useState("");
  const [cardDesignForm, setCardDesignForm] = useState(() => emptyCardDesignForm());
  const [cardDesignEditorOpen, setCardDesignEditorOpen] = useState(false);
  const [viewer, setViewer] = useState(null);
  const [productSheetOpen, setProductSheetOpen] = useState(false);
  const [dotsTick, setDotsTick] = useState(0);
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [ozonCategoryTree, setOzonCategoryTree] = useState([]);
  const [wbParents, setWbParents] = useState([]);
  const [wbParentId, setWbParentId] = useState("");
  const [wbSubjectsLoading, setWbSubjectsLoading] = useState(false);
  const [attributeFields, setAttributeFields] = useState([]);
  const [attributeMirrors, setAttributeMirrors] = useState([]);
  const [attributeDictOptions, setAttributeDictOptions] = useState({});
  const [attributesHint, setAttributesHint] = useState("");
  const [editingHistoryId, setEditingHistoryId] = useState(null);
  const keysFormDirtyRef = useRef(false);

  useEffect(() => {
    setCategoryOptions([]);
    setOzonCategoryTree([]);
    setWbParents([]);
    setWbParentId("");
    setAttributeFields([]);
    setAttributeMirrors([]);
    setAttributeDictOptions({});
    setAttributesHint("");
    setOrderRows([]);
    setReviewRows([]);
    setLogRows([]);
    setFinanceRows([]);
    setActionRows([]);
    setBulkRows([emptyBulkRow(), emptyBulkRow(), emptyBulkRow()]);
    setOrderStatusFilter("");
    setWarehouseOptions([]);
    setSupplyRows([]);
    setSelectedSupplyId("");
    setSupplyName("");
    setWarehouseId(readStoredWarehouse(mp));
    setRowMenuId(null);
    setRowMenuPos(null);
    setLive(null);
  }, [mp]);

  function selectWarehouse(id) {
    const next = String(id || "");
    setWarehouseId(next);
    writeStoredWarehouse(mp, next);
  }

  useEffect(() => {
    if (!rowMenuId) return undefined;
    const close = () => {
      setRowMenuId(null);
      setRowMenuPos(null);
    };
    const onKey = (e) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("click", close);
    window.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
    };
  }, [rowMenuId]);

  useEffect(() => {
    if (!productSheetOpen && !viewer) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (viewer) {
        setViewer(null);
        return;
      }
      if (productSheetOpen) setProductSheetOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [productSheetOpen, viewer]);

  useEffect(() => {
    if (!menuOpen && !notifOpen) return undefined;
    function onDoc(e) {
      const t = e.target;
      if (
        t?.closest?.(".mp-menu") ||
        t?.closest?.(".mp-menu-drop-portal") ||
        t?.closest?.(".mp-inbox") ||
        t?.closest?.(".mp-inbox-btn")
      ) {
        return;
      }
      setMenuOpen(false);
      setMenuPos(null);
      setNotifOpen(false);
    }
    document.addEventListener("pointerdown", onDoc);
    return () => document.removeEventListener("pointerdown", onDoc);
  }, [menuOpen, notifOpen]);

  useEffect(() => {
    if (!settings || settings.environment !== "prod") return;
    if (!["manage", "orders", "supplies", "today"].includes(tab)) return;
    if (warehouseOptions.length) return;
    loadWarehouses().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, mp, settings?.environment]);

  useEffect(() => {
    if ((tab !== "supplies" && tab !== "today") || mp !== "wildberries") return;
    if (!settings || settings.environment !== "prod") return;
    loadSupplies().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, mp, settings?.environment]);

  useEffect(() => {
    if (busy === "ai" || busy === "video" || busy === "slide" || busy === "card-design") {
      const id = setInterval(() => setDotsTick((t) => t + 1), 450);
      return () => clearInterval(id);
    }
    setDotsTick(0);
    return undefined;
  }, [busy]);

  const dots =
    busy === "ai" || busy === "video" || busy === "slide" || busy === "card-design"
      ? ".".repeat((dotsTick % 3) + 1)
      : "";

  const base = `${API_URL}/marketplaces`;
  const liveRows = useMemo(() => extractRecords(live), [live]);

  const hydrateKeysForm = useCallback((data) => {
    setKeysForm({
      ozon_client_id: data.ozon_client_id || "",
      environment: data.environment || "sandbox",
      ozon_api_key: data.has_ozon_api_key ? "••••••••" : "",
      wb_api_key: data.has_wb_api_key ? "••••••••" : "",
      yandex_market_api_key: data.has_yandex_market ? "••••••••" : "",
      yandex_market_campaign_id: data.yandex_market_campaign_id || "",
      yandex_disk_token: data.has_yandex_disk ? "••••••••" : "",
      low_stock_threshold: data.low_stock_threshold ?? 5,
      price_protect_enabled: Boolean(data.price_protect_enabled),
      price_min_floor_percent: data.price_min_floor_percent ?? 10,
      ozon_disable_auto_actions: data.ozon_disable_auto_actions !== false,
      spp_reprice_enabled: Boolean(data.spp_reprice_enabled),
      spp_rules: Array.isArray(data.spp_rules) ? data.spp_rules : [],
      notify_telegram: data.notify_telegram !== false,
      notify_push: data.notify_push !== false,
      notify_on_new_orders: data.notify_on_new_orders !== false,
      notify_on_sync_errors: data.notify_on_sync_errors !== false,
    });
    keysFormDirtyRef.current = false;
  }, []);

  const loadSettings = useCallback(
    async ({ syncForm = false } = {}) => {
      const res = await authFetch(`${base}/settings/`);
      if (!res.ok) return;
      const data = await res.json();
      setSettings(data);
      // Do not wipe keys the user is typing when settings re-fetch (authFetch churn).
      if (syncForm || !keysFormDirtyRef.current) {
        hydrateKeysForm(data);
      }
      // Prefer the only connected marketplace so YM-only accounts don't stay on Ozon.
      if (!mpAutoPickedRef.current) {
        const hasOzon = Boolean(data.has_ozon_api_key);
        const hasWb = Boolean(data.has_wb_api_key);
        const hasYm = Boolean(data.has_yandex_market);
        if (hasYm && !hasOzon && !hasWb) setMp("yandex");
        else if (hasWb && !hasOzon && !hasYm) setMp("wildberries");
        else if (hasOzon && !hasWb && !hasYm) setMp("ozon");
        mpAutoPickedRef.current = true;
      }
    },
    [authFetch, base, hydrateKeysForm],
  );

  function updateKeysForm(patch) {
    keysFormDirtyRef.current = true;
    setKeysForm((prev) => ({ ...prev, ...patch }));
  }

  const loadHistory = useCallback(async () => {
    const q = search ? `&q=${encodeURIComponent(search)}` : "";
    const res = await authFetch(
      `${base}/history/?marketplace=${mp === "wildberries" ? "wildberries" : mp === "yandex" ? "yandex" : "ozon"}${q}`,
    );
    if (res.ok) {
      const data = await res.json();
      setHistory(data.results || []);
    }
  }, [authFetch, base, mp, search]);

  const loadTemplates = useCallback(async () => {
    const res = await authFetch(`${base}/templates/`);
    if (res.ok) {
      const data = await res.json();
      setTemplates(data.results || []);
    }
  }, [authFetch, base]);

  const loadReplyTemplates = useCallback(async () => {
    const res = await authFetch(`${base}/reply-templates/`);
    if (res.ok) {
      const data = await res.json();
      setReplyTemplates(data.results || []);
    }
  }, [authFetch, base]);

  const loadAlerts = useCallback(async () => {
    const res = await authFetch(
      `${base}/alerts/?marketplace=${mp === "wildberries" ? "wildberries" : mp === "yandex" ? "yandex" : "ozon"}`,
    );
    if (res.ok) setAlerts(await res.json());
  }, [authFetch, base, mp]);

  const loadOpsSummary = useCallback(async () => {
    const res = await authFetch(`${base}/ops/summary/?hours=24`);
    if (res.ok) setOpsSummary(await res.json());
  }, [authFetch, base]);

  useEffect(() => {
    loadSettings().catch(() => setStatus("Не удалось загрузить настройки."));
    loadTemplates().catch(() => {});
    loadReplyTemplates().catch(() => {});
  }, [loadSettings, loadTemplates, loadReplyTemplates]);

  useEffect(() => {
    loadHistory().catch(() => {});
    loadAlerts().catch(() => {});
  }, [loadHistory, loadAlerts]);

  useEffect(() => {
    if (!canManageCatalog) return;
    loadCardDesigns().catch(() => {});
  }, [canManageCatalog, API_URL, authFetch]);

  useEffect(() => {
    if (tab !== "logs") return;
    loadApiLogs().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, mp]);

  useEffect(() => {
    const disk = new URLSearchParams(window.location.search).get("disk");
    if (!disk) return;
    if (disk === "ok") setStatus("Яндекс Диск подключён.");
    if (disk === "error") setStatus("Не удалось подключить Яндекс Диск. В кабинете Яндекса OAuth добавьте Redirect URI и право Disk.");
    const next = new URL(window.location.href);
    next.searchParams.delete("disk");
    window.history.replaceState({}, document.title, `${next.pathname}${next.search}${next.hash}`);
    loadSettings({ syncForm: true }).catch(() => {});
  }, [loadSettings]);

  async function readError(res) {
    const data = await res.json().catch(() => ({}));
    return humanizeMarketplaceError(data.detail || data.error || data.message || `Ошибка ${res.status}`, res.status);
  }

  async function mpCall(action, payload = {}, params = {}) {
    const res = await authFetch(`${base}/call/`, {
      method: "POST",
      body: JSON.stringify({ marketplace: mp, action, payload, params }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(humanizeMarketplaceError(data.detail || data.message || "Ошибка площадки", res.status));
    return data;
  }

  function showLive(data) {
    if (!data || data.sandbox) {
      setLive(null);
      if (data?.sandbox) {
        setStatus(data.message || "Тестовый режим: запросы на площадку не уходят. Включите «Боевой» в шапке.");
      }
      return;
    }
    setLive(data);
  }

  async function withBusy(key, fn) {
    setBusy(key);
    setStatus("");
    try {
      await fn();
    } catch (err) {
      setStatus(humanizeMarketplaceError(err?.message || "Не удалось выполнить запрос."));
    } finally {
      setBusy("");
    }
  }

  async function switchEnvironment(nextEnv) {
    const next = nextEnv === "prod" ? "prod" : "sandbox";
    if (!canViewKeys) {
      setStatus("Переключить режим могут только сотрудники с доступом к ключам.");
      return;
    }
    if ((settings?.environment || "sandbox") === next) return;
    if (next === "prod") {
      const ok = await confirmDialog({
        title: "Включить боевой режим?",
        message:
          "Запросы пойдут на реальные Ozon, Wildberries и Яндекс Маркет: выгрузки, цены и заказы станут боевыми.",
        confirmLabel: "Включить боевой",
        cancelLabel: "Оставить тестовый",
        danger: true,
      });
      if (!ok) return;
    }
    await withBusy("env", async () => {
      const res = await authFetch(`${base}/settings/`, {
        method: "PATCH",
        body: JSON.stringify({ environment: next }),
      });
      if (!res.ok) throw new Error(await readError(res));
      await loadSettings({ syncForm: true });
      setStatus(next === "prod" ? "Боевой режим включён." : "Включён тестовый режим — запросы на площадки не уходят.");
    });
  }

  async function saveKeys(e, { verify = false } = {}) {
    e?.preventDefault();
    let ok = false;
    await withBusy("keys", async () => {
      const body = {
        environment: settings?.environment || keysForm.environment || "sandbox",
        ozon_client_id: keysForm.ozon_client_id,
        low_stock_threshold: Number(keysForm.low_stock_threshold ?? 5),
        price_protect_enabled: Boolean(keysForm.price_protect_enabled),
        price_min_floor_percent: Number(keysForm.price_min_floor_percent ?? 10),
        ozon_disable_auto_actions: Boolean(keysForm.ozon_disable_auto_actions),
        spp_reprice_enabled: Boolean(keysForm.spp_reprice_enabled),
        spp_rules: Array.isArray(keysForm.spp_rules) ? keysForm.spp_rules : [],
        notify_telegram: Boolean(keysForm.notify_telegram),
        notify_push: Boolean(keysForm.notify_push),
        notify_on_new_orders: Boolean(keysForm.notify_on_new_orders),
        notify_on_sync_errors: Boolean(keysForm.notify_on_sync_errors),
      };
      if (keysForm.ozon_api_key && !keysForm.ozon_api_key.startsWith("•")) body.ozon_api_key = keysForm.ozon_api_key;
      if (keysForm.wb_api_key && !keysForm.wb_api_key.startsWith("•")) body.wb_api_key = keysForm.wb_api_key;
      if (keysForm.yandex_market_api_key && !keysForm.yandex_market_api_key.startsWith("•")) {
        body.yandex_market_api_key = keysForm.yandex_market_api_key;
      }
      body.yandex_market_campaign_id = keysForm.yandex_market_campaign_id || "";
      if (keysForm.yandex_disk_token && !keysForm.yandex_disk_token.startsWith("•")) {
        body.yandex_disk_token = keysForm.yandex_disk_token;
      }
      const res = await authFetch(`${base}/settings/`, { method: "PATCH", body: JSON.stringify(body) });
      if (!res.ok) throw new Error(await readError(res));
      await loadSettings({ syncForm: true });

      if (verify) {
        const vRes = await authFetch(`${base}/settings/verify/`, {
          method: "POST",
          body: JSON.stringify({}),
        });
        const vData = await vRes.json().catch(() => ({}));
        if (!vRes.ok || !vData.ok) {
          throw new Error(
            humanizeMarketplaceError(vData.detail || "Ключи не прошли проверку. Проверьте Client ID / API Key."),
          );
        }
        const suggestedCampaign = String(vData.yandex_campaign_id || "").trim();
        if (suggestedCampaign && !(keysForm.yandex_market_campaign_id || "").trim()) {
          updateKeysForm({ yandex_market_campaign_id: suggestedCampaign });
          const patchRes = await authFetch(`${base}/settings/`, {
            method: "PATCH",
            body: JSON.stringify({ yandex_market_campaign_id: suggestedCampaign }),
          });
          if (patchRes.ok) await loadSettings({ syncForm: true });
        }
        const bits = [];
        if (vData.checked?.ozon?.ok) bits.push("Ozon ✓");
        if (vData.checked?.wildberries?.ok) bits.push("WB ✓");
        if (vData.checked?.yandex?.ok) {
          bits.push(
            suggestedCampaign && !(keysForm.yandex_market_campaign_id || "").trim()
              ? `Яндекс ✓ (Campaign ID ${suggestedCampaign})`
              : "Яндекс ✓",
          );
        }
        setStatus(bits.length ? `Ключи сохранены и проверены: ${bits.join(", ")}.` : "Ключи сохранены и проверены.");
      } else {
        setStatus("Ключи сохранены.");
      }
      ok = true;
    });
    return ok;
  }

  function productPayload(row) {
    const list = Array.isArray(row.images) ? row.images : [];
    const images = list
      .filter((x) => (typeof x === "string" ? true : x?.kind !== "video"))
      .map((x) => publicUrlFor(x))
      .filter(Boolean);
    const videos = list
      .filter((x) => (typeof x === "string" ? /\.(webm|mp4|mov)($|\?)/i.test(x) : isVideoMediaItem(x)))
      .map((x) => publicUrlFor(x))
      .filter(Boolean);
    const characteristics = applyAttributeMirrors(row.characteristics || {}, attributeMirrors, row);
    const requiredIds = attributeFields.filter((f) => f.required).map((f) => f.id);
    const requiredNames = {};
    const characteristicsMeta = {};
    for (const field of attributeFields) {
      if (field.required) requiredNames[field.id] = field.name;
      if (field.dictionaryId || field.dictionary) {
        characteristicsMeta[field.id] = { dictionary: true };
      }
    }
    for (const field of attributeMirrors) {
      if (field.dictionaryId || field.dictionary) {
        characteristicsMeta[field.id] = { dictionary: true };
      }
    }
    return {
      offer_id: row.offer_id,
      vendor_code: row.vendor_code || row.offer_id,
      name: row.name,
      brand: row.brand,
      price: row.price,
      stock: Number(row.stock || 0),
      description: row.description,
      barcode: row.barcode,
      category: row.category,
      type: row.type,
      characteristics,
      required_attributes: requiredIds,
      required_attribute_names: requiredNames,
      characteristics_meta: characteristicsMeta,
      images,
      videos,
      wb_sku: row.offer_id,
      wb_images: images,
      nm_id: row.nm_id,
      product_id: row.product_id,
    };
  }

  async function refreshImportStatus(row) {
    const body = row?.id ? { history_id: row.id } : { task_id: row.import_task_id };
    const res = await authFetch(`${base}/products/import-status/`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(humanizeMarketplaceError(data.detail || "Не удалось получить статус импорта.", res.status));
    await loadHistory();
    return data;
  }

  async function pollImportStatus(historyId, taskId, attempts = 8) {
    for (let i = 0; i < attempts; i += 1) {
      await new Promise((r) => setTimeout(r, i === 0 ? 1500 : 2500));
      try {
        const data = await refreshImportStatus({ id: historyId, import_task_id: taskId });
        const status = data.import_status || "pending";
        if (status === "success") {
          setStatus(`Ozon: карточка импортирована (task ${taskId}).`);
          if (!onboardDismissed) finishOnboard();
          return;
        }
        if (status === "failed") {
          const err = (data.items || []).map((x) => x.errors).filter(Boolean).join("; ");
          setStatus(err ? `Ozon: ошибка импорта. ${humanizeMarketplaceError(err)}` : "Ozon: ошибка импорта.");
          return;
        }
      } catch {
        /* keep polling */
      }
    }
    try {
      await authFetch(`${base}/sync/`, { method: "POST", body: "{}" });
      await loadHistory();
      const data = await refreshImportStatus({ id: historyId, import_task_id: taskId });
      const status = data.import_status || "pending";
      if (status === "success") {
        setStatus(`Ozon: карточка импортирована (task ${taskId}).`);
        if (!onboardDismissed) finishOnboard();
        return;
      }
      if (status === "failed") {
        setStatus("Ozon: ошибка импорта после синка.");
        return;
      }
    } catch {
      /* ignore */
    }
        setStatus(`Ozon: импорт ещё обрабатывается (task ${taskId}). Нажмите «Статус импорта» или «Обновить статусы выгрузки» позже.`);
  }

  async function importProducts(products) {
    const res = await authFetch(`${base}/products/import/`, {
      method: "POST",
      body: JSON.stringify({ marketplace: mp, products }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(humanizeMarketplaceError(data.detail || "Не удалось выгрузить товары.", res.status));
    const failed = (data.results || []).filter((r) => !r.ok);
    if (failed.length) {
      const msg = humanizeMarketplaceError(failed[0]?.error || failed[0]?.detail || "Ошибка выгрузки.");
      setStatus(`Не удалось выгрузить: ${msg}`);
    } else {
      setStatus(`Выгружено: ${data.ok} из ${data.total}.`);
    }
    await loadHistory();
    if (mp === "ozon") {
      for (const row of data.results || []) {
        if (row.ok && row.task_id) pollImportStatus(row.id, row.task_id);
      }
    }
    return data;
  }

  async function submitOne(e) {
    e.preventDefault();
    await withBusy("create", async () => {
      if (mp === "yandex") {
        throw new Error("Выгрузка карточек на Яндекс Маркет пока не поддерживается. Можно подтянуть каталог, заказы и ярлыки.");
      }
      if (settings?.environment !== "prod") {
        throw new Error("Для выгрузки включите «Боевой» режим переключателем в шапке.");
      }
      const validationErrors = validateProductForImport(product, mp, attributeFields);
      if (validationErrors.length) {
        throw new Error(validationErrors.slice(0, 4).join(" "));
      }
      const data = await importProducts([productPayload(product)]);
      setProduct(emptyProduct());
      setEditingHistoryId(null);
      setAttributeFields([]);
      setAttributeMirrors([]);
      setAttributeDictOptions({});
      setAttributesHint("");
      const pendingOzon = (data.results || []).some((r) => r.ok && r.task_id);
      const realOk = (data.results || []).some((r) => r.ok && !r.sandbox);
      if (realOk && !pendingOzon && !onboardDismissed) {
        finishOnboard();
      }
    });
  }

  async function submitBatch() {
    await withBusy("batch", async () => {
      if (settings?.environment !== "prod") {
        throw new Error("Для выгрузки включите «Боевой» режим.");
      }
      const products = batch.map(productPayload).filter((p) => p.offer_id && p.name);
      if (!products.length) throw new Error("Добавьте хотя бы один товар с артикулом и названием.");
      await importProducts(products);
    });
  }

  async function submitCsv() {
    await withBusy("csv", async () => {
      if (settings?.environment !== "prod") {
        throw new Error("Для выгрузки включите «Боевой» режим.");
      }
      const products = parseCsv(csvText).filter((p) => p.offer_id && p.name);
      if (!products.length) throw new Error("В CSV нет строк с артикулом и названием.");
      await importProducts(products);
    });
  }

  async function loadCategoryOptions() {
    await withBusy("cats", async () => {
      if (settings?.environment !== "prod") {
        throw new Error("Категории с площадки доступны в боевом режиме (Меню → Настройки).");
      }
      if (mp === "wildberries") {
        const data = await mpCall("categories.parents");
        if (data?.sandbox) throw new Error(data.message || "Тестовый режим.");
        const parents = flattenWbParents(data);
        if (!parents.length) throw new Error("Wildberries не вернул родительские категории.");
        setWbParents(parents);
        setWbParentId("");
        setCategoryOptions([]);
        setOzonCategoryTree([]);
        setStatus(`Загружено разделов WB: ${parents.length}. Выберите раздел, затем предмет.`);
        return;
      }
      const data = await mpCall("categories.tree", { language: "DEFAULT" });
      if (data?.sandbox) throw new Error(data.message || "Тестовый режим.");
      const tree = extractOzonCategoryTree(data);
      if (!tree.length) throw new Error("Ozon не вернул дерево категорий.");
      setOzonCategoryTree(tree);
      setCategoryOptions([]);
      setWbParents([]);
      setStatus(`Дерево Ozon загружено (${tree.length} корневых разделов). Откройте список и идите по уровням или ищите.`);
    });
  }

  async function loadWbSubjectsForParent(parentId) {
    setWbParentId(parentId || "");
    setCategoryOptions([]);
    if (!parentId) return;
    setWbSubjectsLoading(true);
    try {
      const data = await mpCall("categories.subjects", {}, { parentID: parentId, limit: 1000, offset: 0 });
      if (data?.sandbox) throw new Error(data.message || "Тестовый режим.");
      const options = flattenWbSubjects(data);
      setCategoryOptions(options);
      if (!options.length) setStatus("В этом разделе WB нет предметов.");
    } catch (err) {
      setCategoryOptions([]);
      setStatus(err?.message || "Не удалось загрузить предметы WB.");
    } finally {
      setWbSubjectsLoading(false);
    }
  }

  async function loadOzonDictionaryOptions(categoryId, typeId, fields) {
    const dictFields = fields.filter((f) => f.dictionaryId);
    if (!dictFields.length) {
      setAttributeDictOptions({});
      return;
    }
    const next = {};
    for (const field of dictFields) {
      try {
        const data = await mpCall("categories.attribute_values", {
          attribute_id: Number(field.id),
          description_category_id: Number(categoryId),
          type_id: Number(typeId),
          language: "DEFAULT",
          limit: 200,
          last_value_id: 0,
        });
        next[field.id] = normalizeOzonDictionaryValues(data);
      } catch {
        next[field.id] = [];
      }
    }
    setAttributeDictOptions(next);
  }

  async function loadAttributesForCategory(categoryId, typeId = "") {
    if (!categoryId) {
      setAttributeFields([]);
      setAttributeMirrors([]);
      setAttributeDictOptions({});
      setAttributesHint("");
      return;
    }
    await withBusy("attrs", async () => {
      if (settings?.environment !== "prod") {
        setAttributesHint("Характеристики подгружаются в боевом режиме с ключами площадки.");
        return;
      }
      if (mp === "wildberries") {
        const data = await mpCall("categories.charcs", {}, { subject_id: categoryId });
        if (data?.sandbox) throw new Error(data.message || "Тестовый режим.");
        const { visible, mirrors } = splitCardAttributes(normalizeWbCharacteristics(data));
        setAttributeFields(sortAttributesRequiredFirst(visible));
        setAttributeMirrors(mirrors);
        setAttributeDictOptions({});
        const hidden = mirrors.length ? ` (скрыто дублей карточки: ${mirrors.length})` : "";
        const req = visible.filter((f) => f.required).length;
        setAttributesHint(
          visible.length
            ? `Характеристик WB: ${visible.length} (обязательных: ${req})${hidden}. Сначала обязательные.`
            : `Для предмета нет доп. характеристик.${hidden}`,
        );
        return;
      }
      if (!typeId) {
        setAttributeFields([]);
        setAttributeMirrors([]);
        setAttributeDictOptions({});
        setAttributesHint("Для Ozon выберите категорию с типом товара.");
        return;
      }
      const data = await mpCall("categories.attributes", {
        description_category_id: Number(categoryId),
        type_id: Number(typeId),
        language: "DEFAULT",
      });
      if (data?.sandbox) throw new Error(data.message || "Тестовый режим.");
      const { visible, mirrors } = splitCardAttributes(normalizeOzonAttributes(data));
      const ordered = sortAttributesRequiredFirst(visible);
      setAttributeFields(ordered);
      setAttributeMirrors(mirrors);
      const hidden = mirrors.length ? ` (скрыто дублей карточки: ${mirrors.length})` : "";
      const req = visible.filter((f) => f.required).length;
      setAttributesHint(
        visible.length
          ? `Характеристик Ozon: ${visible.length} (обязательных: ${req})${hidden}. Сначала обязательные.`
          : `Для категории нет доп. характеристик.${hidden}`,
      );
      await loadOzonDictionaryOptions(categoryId, typeId, ordered);
    });
  }

  function onOzonCategoryPick(value) {
    const [categoryId, typeId] = String(value || "").split(":");
    setProduct((p) => ({ ...p, category: categoryId || "", type: typeId || "", characteristics: {} }));
    setAttributeDictOptions({});
    loadAttributesForCategory(categoryId, typeId).catch(() => {});
  }

  function onWbCategoryPick(value) {
    setProduct((p) => ({ ...p, category: value || "", type: "", characteristics: {} }));
    setAttributeDictOptions({});
    loadAttributesForCategory(value).catch(() => {});
  }

  function setCharacteristic(id, value) {
    setProduct((p) => ({
      ...p,
      characteristics: { ...(p.characteristics || {}), [id]: value },
    }));
  }

  async function uploadSingleMediaFile(file) {
    const previewUrl = URL.createObjectURL(file);
    const fd = new FormData();
    fd.append("file", file);
    const res = await authFetch(`${base}/media/`, { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      URL.revokeObjectURL(previewUrl);
      throw new Error(data.detail || `Не удалось загрузить «${file.name}».`);
    }
    return {
      url: data.url,
      public_url: data.public_url || data.disk_url || data.url,
      thumb_url: data.thumb_url || data.url,
      disk_url: data.disk_url || "",
      previewUrl,
      name: file.name || data.name || "файл",
      kind: isVideoFile(file) ? "video" : "image",
      stored: data.stored,
    };
  }

  async function uploadMedia(input) {
    const files = Array.from(
      input instanceof FileList ? input : input instanceof File ? [input] : Array.isArray(input) ? input : [],
    ).filter(Boolean);
    if (!files.length) return;

    await withBusy("media", async () => {
      const limits = mediaLimitsFor(mp);
      const mpLabel = mp === "wildberries" ? "Wildberries" : "Ozon";
      const counts = countMediaItems(product.images);

      const photoFiles = [];
      const videoFiles = [];
      for (const file of files) {
        (isVideoFile(file) ? videoFiles : photoFiles).push(file);
      }

      let photoRoom = limits.photos - counts.photos;
      let videoRoom = limits.videos - counts.videos;
      const skipped = [];
      const queue = [];

      for (const file of photoFiles) {
        if (photoRoom <= 0) {
          skipped.push(file.name);
          continue;
        }
        queue.push(file);
        photoRoom -= 1;
      }
      for (const file of videoFiles) {
        if (videoRoom <= 0) {
          skipped.push(file.name);
          continue;
        }
        queue.push(file);
        videoRoom -= 1;
      }

      if (!queue.length) {
        const parts = [];
        if (photoFiles.length && counts.photos >= limits.photos) {
          parts.push(`лимит фото для ${mpLabel}: ${limits.photos}`);
        }
        if (videoFiles.length && counts.videos >= limits.videos) {
          parts.push(`лимит видео: ${limits.videos}`);
        }
        throw new Error(parts.length ? `Достигнут ${parts.join("; ")}.` : "Нет файлов для загрузки.");
      }

      const added = [];
      const failures = [];
      let diskCount = 0;
      for (const file of queue) {
        try {
          const item = await uploadSingleMediaFile(file);
          if (item.stored === "yandex_disk") diskCount += 1;
          added.push({
            url: item.url,
            public_url: item.public_url,
            disk_url: item.disk_url,
            previewUrl: item.previewUrl,
            name: item.name,
            kind: item.kind,
          });
        } catch (err) {
          failures.push(err?.message || file.name);
        }
      }

      if (!added.length) {
        throw new Error(failures[0] || "Не удалось загрузить файлы.");
      }

      setProduct((p) => ({
        ...p,
        images: [...(Array.isArray(p.images) ? p.images : []), ...added],
      }));

      let msg = `Загружено: ${added.length}.`;
      if (skipped.length) {
        msg += ` Не загружено ${skipped.length}. Лимит ${mpLabel}: ${limits.photos} фото, ${limits.videos} видео.`;
      }
      if (failures.length) {
        msg += ` Ошибки: ${failures.slice(0, 2).join("; ")}`;
      }
      if (diskCount === added.length) {
        msg = `Загружено на Яндекс Диск: ${added.length}.`;
        if (skipped.length) msg += ` Пропущено из‑за лимита: ${skipped.length}.`;
      }
      setStatus(msg);
    });
  }

  function mediaSrc(item) {
    if (!item) return "";
    if (typeof item === "string") return item;
    return item.previewUrl || item.thumb_url || item.url || "";
  }

  function removeImage(url) {
    setProduct((p) => ({
      ...p,
      images: (p.images || []).filter((x) => {
        const itemUrl = x?.url || x;
        if (itemUrl !== url) return true;
        if (x?.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(x.previewUrl);
        return false;
      }),
    }));
  }

  async function generateDescription() {
    await withBusy("ai", async () => {
      if (!settings?.ai_enabled) throw new Error("ИИ-описание выключено. Включите OPENROUTER/OLLAMA на сервере.");
      if (!String(product?.name || "").trim()) throw new Error("Укажите название товара для генерации описания.");
      const res = await authFetch(`${base}/generate-description/`, {
        method: "POST",
        body: JSON.stringify({
          marketplace: mp,
          product_name: product.name,
          brand: product.brand,
          category: product.category,
          key_features: aiFeatures.split(",").map((s) => s.trim()).filter(Boolean),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "ИИ-описание недоступно.");
      setProduct((p) => ({ ...p, description: cleanAiDescription(data.description || p.description) }));
      setStatus("Описание сгенерировано.");
    });
  }

  async function generateVideo() {
    await withBusy("video", async () => {
      if (typeof MediaRecorder === "undefined") throw new Error("Ваш браузер не поддерживает генерацию видео.");
      if (!String(product?.name || "").trim()) throw new Error("Укажите название товара для генерации видео карточки.");
      const limits = mediaLimitsFor(mp);
      const counts = countMediaItems(product.images);
      if (counts.videos >= limits.videos) {
        const mpLabel = mp === "wildberries" ? "Wildberries" : "Ozon";
        throw new Error(`Лимит видео для ${mpLabel}: ${limits.videos}. Удалите текущее видео перед генерацией нового.`);
      }
      const photos = (Array.isArray(product?.images) ? product.images : []).filter((x) => {
        if (typeof x === "string") return true;
        return x?.kind !== "video";
      });
      if (!photos.length) throw new Error("Загрузите хотя бы одно фото для генерации видео карточки.");
      const blob = await renderProductCardVideo({ images: product.images });
      const localPreview = URL.createObjectURL(blob);
      const file = new File([blob], "card-video.webm", { type: blob.type || "video/webm" });
      const fd = new FormData();
      fd.append("file", file);
      const res = await authFetch(`${base}/media/`, { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        URL.revokeObjectURL(localPreview);
        throw new Error(data.detail || "Не удалось сохранить видео.");
      }
      const videoItem = {
        url: data.url,
        public_url: data.public_url || data.disk_url || data.url,
        previewUrl: localPreview,
        name: "Видео карточки",
        kind: "video",
      };
      setProduct((p) => ({
        ...p,
        images: [...(Array.isArray(p.images) ? p.images : []), videoItem],
      }));
      setStatus("Видео карточки готово.");
    });
  }

  async function loadCardDesigns() {
    try {
      const res = await authFetch(`${base}/card-designs/`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return;
      const list = (data.results || []).map(normalizeDesign);
      setCardDesigns(list);
      if (list.length && !selectedCardDesignId) {
        setSelectedCardDesignId(String(list[0].id));
      }
    } catch {
      /* ignore */
    }
  }

  async function seedCardDesigns() {
    await withBusy("card-design", async () => {
      const force = cardDesigns.length
        ? await confirmDialog({
            title: "Добавить шаблоны?",
            message: "Шаблоны уже есть. Добавить ещё три стартовых?",
            confirmLabel: "Добавить",
            danger: false,
          })
        : false;
      if (cardDesigns.length && !force) return;
      const res = await authFetch(`${base}/card-designs/`, {
        method: "POST",
        body: JSON.stringify({ seed: true, force }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Не удалось создать стартовые шаблоны.");
      const list = (data.results || []).map(normalizeDesign);
      if (force) {
        await loadCardDesigns();
      } else {
        setCardDesigns(list);
        if (list[0]) setSelectedCardDesignId(String(list[0].id));
      }
      setStatus(`Добавлено стартовых шаблонов: ${list.length}. Можно править цвета и названия.`);
    });
  }

  function openNewCardDesign() {
    setCardDesignForm(emptyCardDesignForm());
    setCardDesignEditorOpen(true);
  }

  function openEditCardDesign(id) {
    const found = cardDesigns.find((d) => String(d.id) === String(id));
    if (!found) return;
    setCardDesignForm(normalizeDesign(found));
    setCardDesignEditorOpen(true);
  }

  async function saveCardDesignForm() {
    await withBusy("card-design", async () => {
      const payload = {
        name: cardDesignForm.name,
        layout: cardDesignForm.layout,
        style: cardDesignForm.style,
        canvas: cardDesignForm.canvas && typeof cardDesignForm.canvas === "object" ? cardDesignForm.canvas : {},
      };
      const isEdit = Boolean(cardDesignForm.id);
      const res = await authFetch(
        isEdit ? `${base}/card-designs/${cardDesignForm.id}/` : `${base}/card-designs/`,
        {
          method: isEdit ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Не удалось сохранить шаблон.");
      await loadCardDesigns();
      if (data.id) setSelectedCardDesignId(String(data.id));
      setCardDesignEditorOpen(false);
      setStatus(isEdit ? "Шаблон обновлён." : "Шаблон создан. Можно генерировать слайды.");
    });
  }

  async function deleteCardDesign(id) {
    if (
      !id ||
      !(await confirmDialog({
        title: "Удалить шаблон?",
        message: "Удалить этот шаблон слайда?",
        confirmLabel: "Удалить",
      }))
    ) {
      return;
    }
    await withBusy("card-design", async () => {
      const res = await authFetch(`${base}/card-designs/${id}/`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Не удалось удалить.");
      }
      setSelectedCardDesignId("");
      await loadCardDesigns();
      setStatus("Шаблон удалён.");
    });
  }

  async function generateTemplateSlide() {
    await withBusy("slide", async () => {
      if (!String(product?.name || "").trim()) throw new Error("Укажите название товара.");
      const photos = (Array.isArray(product?.images) ? product.images : []).filter((x) => {
        if (typeof x === "string") return true;
        return x?.kind !== "video";
      });
      if (!photos.length) {
        throw new Error("Загрузите хотя бы одно реальное фото товара. Шаблон оформит его.");
      }
      const limits = mediaLimitsFor(mp);
      const counts = countMediaItems(product.images);
      if (counts.photos >= limits.photos) {
        throw new Error(`Лимит фото: ${limits.photos}. Удалите лишнее перед генерацией слайда.`);
      }
      let design = cardDesigns.find((d) => String(d.id) === String(selectedCardDesignId));
      if (!design && cardDesignEditorOpen) design = normalizeDesign(cardDesignForm);
      if (cardDesignEditorOpen && cardDesignForm) {
        design = normalizeDesign({ ...(design || {}), ...cardDesignForm });
      }
      if (!design) {
        throw new Error("Сначала создайте или выберите свой шаблон слайда.");
      }
      design = normalizeDesign(design);
      let blob;
      if (hasCanvasScene(design.canvas)) {
        blob = await renderCanvasDesignToBlob({
          canvasJson: design.canvas,
          product,
          images: product.images,
          featuresText: aiFeatures,
        });
      } else {
        blob = await renderProductCardSlide({
          design,
          product,
          images: product.images,
          featuresText: aiFeatures,
        });
      }
      const localPreview = URL.createObjectURL(blob);
      const file = new File([blob], `card-${design.layout}-${design.id || "draft"}.png`, { type: "image/png" });
      const fd = new FormData();
      fd.append("file", file);
      const res = await authFetch(`${base}/media/`, { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        URL.revokeObjectURL(localPreview);
        throw new Error(data.detail || "Не удалось сохранить слайд.");
      }
      const imageItem = {
        url: data.url,
        public_url: data.public_url || data.disk_url || data.url,
        previewUrl: localPreview,
        name: `Слайд · ${design.name}`,
        kind: "image",
      };
      setProduct((p) => ({
        ...p,
        images: [...(Array.isArray(p.images) ? p.images : []), imageItem],
      }));
      setStatus(`Слайд по шаблону «${design.name}» добавлен в медиа.`);
    });
  }

  async function connectYandexDisk() {
    await withBusy("disk", async () => {
      const res = await authFetch(`${base}/yandex-disk/start/`, { method: "POST", credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Не удалось начать подключение Диска.");
      if (!data.authorize_url) throw new Error("Яндекс не вернул ссылку авторизации.");
      window.location.href = data.authorize_url;
    });
  }

  async function disconnectYandexDisk() {
    await withBusy("disk", async () => {
      const res = await authFetch(`${base}/settings/`, {
        method: "PATCH",
        body: JSON.stringify({ yandex_disk_token: "" }),
      });
      if (!res.ok) throw new Error(await readError(res));
      await loadSettings({ syncForm: true });
      setStatus("Яндекс Диск отключён.");
    });
  }

  async function applyPricesStocks() {
    await withBusy("prices", async () => {
      if (!priceStock.offer_id && !priceStock.nm_id) throw new Error("Укажите артикул или код товара на площадке.");
      const data = await sendPriceStockRows([
        {
          offer_id: priceStock.offer_id,
          nm_id: priceStock.nm_id,
          price: priceStock.price,
          stock: priceStock.stock,
        },
      ]);
      if (data?.sandbox) {
        setStatus(data.message || "Тестовый режим: на площадку ничего не ушло.");
        return;
      }
      setStatus("Цены и остатки отправлены.");
    });
  }

  async function sendPriceStockRows(rows) {
    const list = (rows || []).filter((r) => r.offer_id || r.nm_id || r.product_id);
    if (!list.length) throw new Error("Нет строк для обновления.");
    if (mp !== "yandex" && list.some((r) => r.stock !== "" && r.stock != null) && !warehouseId) {
      throw new Error("Укажите ID склада для обновления остатков.");
    }
    const withPrice = list.filter((r) => r.price !== "" && r.price != null);
    const withStock = list.filter((r) => r.stock !== "" && r.stock != null);
    let last = null;
    if (withPrice.length) {
      const protect = Boolean(settings?.price_protect_enabled ?? keysForm.price_protect_enabled);
      const floorPct = Math.max(0, Math.min(90, Number(settings?.price_min_floor_percent ?? keysForm.price_min_floor_percent ?? 10)));
      const disableAuto = Boolean(settings?.ozon_disable_auto_actions ?? keysForm.ozon_disable_auto_actions);
      let payload;
      if (mp === "wildberries") {
        payload = {
          data: withPrice.map((r) => ({
            nmID: Number(r.nm_id || r.offer_id),
            price: Number(r.price),
            discount: protect ? 0 : 0,
          })),
        };
      } else if (mp === "yandex") {
        payload = {
          offers: withPrice.map((r) => ({
            offerId: r.offer_id,
            price: {
              value: Number(String(r.price).replace(",", ".")),
              currencyId: "RUR",
            },
          })),
        };
      } else {
        payload = {
          prices: withPrice.map((r) => {
            const priceNum = Number(String(r.price).replace(",", "."));
            const minPrice =
              protect && Number.isFinite(priceNum)
                ? String(Math.max(1, Math.round(priceNum * (100 - floorPct)) / 100))
                : "0";
            const item = {
              offer_id: r.offer_id,
              product_id: r.product_id ? Number(r.product_id) : undefined,
              price: String(r.price),
              old_price: "0",
              min_price: minPrice,
              currency_code: "RUB",
            };
            if (protect && disableAuto) item.auto_action_enabled = "DISABLED";
            return item;
          }),
        };
      }
      last = await mpCall("products.prices", payload);
      showLive(last);
    }
    if (withStock.length) {
      let payload;
      let params = {};
      if (mp === "wildberries") {
        payload = {
          stocks: withStock.map((r) => ({
            sku: r.barcode || r.offer_id || String(r.nm_id || ""),
            amount: Number(r.stock || 0),
          })),
        };
        params = { warehouseId: warehouseId || "0" };
      } else if (mp === "yandex") {
        payload = {
          skus: withStock.map((r) => ({
            sku: r.offer_id || String(r.product_id || ""),
            items: [{ count: Number(r.stock || 0) }],
          })),
        };
      } else {
        payload = {
          stocks: withStock.map((r) => ({
            offer_id: r.offer_id,
            product_id: r.product_id ? Number(r.product_id) : undefined,
            stock: Number(r.stock || 0),
            warehouse_id: Number(warehouseId || 0),
          })),
        };
      }
      last = await mpCall("products.stocks", payload, params);
      showLive(last);
    }
    if (!withPrice.length && !withStock.length) {
      throw new Error("Заполните цену и/или остаток хотя бы в одной строке.");
    }
    return last;
  }

  async function applyBulkPricesStocks() {
    await withBusy("bulk-prices", async () => {
      const data = await sendPriceStockRows(bulkRows);
      if (data?.sandbox) {
        setStatus(data.message || "Тестовый режим: на площадку ничего не ушло.");
        return;
      }
      const updated = bulkRows.filter((r) => r.offer_id || r.nm_id);
      setHistory((prev) =>
        (prev || []).map((row) => {
          const ids = marketplaceIdsFromRow(row);
          const hit = updated.find(
            (r) =>
              (r.offer_id && r.offer_id === ids.vendorCode) ||
              (r.nm_id && String(r.nm_id) === String(ids.nmId)),
          );
          if (!hit || hit.stock === "" || hit.stock == null) return row;
          const product = { ...(row.product || {}), stock: Number(hit.stock) };
          return { ...row, product };
        }),
      );
      setStatus(`Массово отправлено строк: ${updated.length}.`);
    });
  }

  function fillBulkFromHistory() {
    const rows = (history || [])
      .slice(0, 50)
      .map((row) => {
        const ids = marketplaceIdsFromRow(row);
        return {
          offer_id: ids.vendorCode || row.offer_id || "",
          nm_id: ids.nmId ? String(ids.nmId) : "",
          product_id: ids.productId ? String(ids.productId) : "",
          barcode: row.product?.barcode || row.barcode || "",
          price: row.product?.price != null ? String(row.product.price) : "",
          stock: row.product?.stock != null ? String(row.product.stock) : "",
        };
      })
      .filter((r) => r.offer_id || r.nm_id);
    setBulkRows(rows.length ? rows : [emptyBulkRow()]);
    setStatus(rows.length ? `В таблицу подставлено ${rows.length} из истории.` : "В истории пока нет товаров.");
  }

  function importBulkCsv() {
    const rows = parseBulkCsv(bulkCsv);
    if (!rows.length) {
      setStatus("CSV пуст или не разобран. Нужны колонки offer_id,price,stock.");
      return;
    }
    setBulkRows(rows);
    setStatus(`Из CSV загружено строк: ${rows.length}.`);
  }

  async function deleteProduct(row) {
    if (mp === "yandex") {
      setStatus("Удаление карточек на Яндекс Маркете пока не поддерживается.");
      return;
    }
    const ids = typeof row === "object" ? marketplaceIdsFromRow(row) : { vendorCode: row, nmId: "", productId: "" };
    const label = ids.vendorCode || ids.nmId || ids.productId || "товар";
    if (
      !(await confirmDialog({
        title: "Удалить карточку?",
        message: `Удалить карточку ${label} на площадке?`,
        confirmLabel: "Удалить",
      }))
    ) {
      return;
    }
    await withBusy("delete", async () => {
      const payload =
        mp === "wildberries"
          ? { nmIDs: [Number(ids.nmId || ids.vendorCode)] }
          : { product_id: [Number(ids.productId || ids.vendorCode)] };
      showLive(await mpCall("products.delete", payload));
      setStatus("Запрос на удаление отправлен.");
    });
  }

  function fillPriceStockFromHistory(row) {
    const ids = marketplaceIdsFromRow(row);
    setPriceStock({
      offer_id: ids.vendorCode,
      nm_id: ids.nmId ? String(ids.nmId) : "",
      price: row.product?.price != null ? String(row.product.price) : "",
      stock: row.product?.stock != null ? String(row.product.stock) : "",
    });
    setTab("manage");
    setMenuOpen(false);
    setStatus(`Подставлены данные для ${ids.vendorCode || ids.nmId || "товара"}.`);
  }

  function toggleProductSelect(id) {
    setSelectedProductIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleSelectAllFiltered() {
    const ids = filteredHistory.map((r) => r.id);
    const allSelected = ids.length && ids.every((id) => selectedProductIds.includes(id));
    setSelectedProductIds(allSelected ? selectedProductIds.filter((id) => !ids.includes(id)) : Array.from(new Set([...selectedProductIds, ...ids])));
  }

  async function mergeSelectedProducts({ ungroup = false } = {}) {
    const ids = selectedProductIds.slice();
    if (!ungroup && ids.length < 2) {
      setStatus("Выберите минимум 2 товара для объединения.");
      return;
    }
    if (ungroup && !ids.length) {
      setStatus("Выберите товары для разъединения.");
      return;
    }
    await withBusy(ungroup ? "ungroup" : "merge", async () => {
      if (mp === "yandex") {
        throw new Error("Объединение вариантов для Яндекс Маркета пока не поддерживается.");
      }
      const body = {
        marketplace: mp === "wildberries" ? "wildberries" : "ozon",
        action: ungroup ? "ungroup" : "merge",
        history_ids: ids,
      };
      if (!ungroup) {
        const name = mergeModelName.trim();
        if (name) body.model_name = name;
      }
      const res = await authFetch(`${base}/products/merge/`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await readError(res));
      const data = await res.json();
      setSelectedProductIds([]);
      setMergeModelName("");
      await loadHistory();
      setStatus(
        data.message ||
          (ungroup
            ? "Варианты разъединены."
            : `Объединено в группу «${data.group_id || mergeModelName || "варианты"}».`),
      );
    });
  }

  function holdDraftFor(row) {
    const id = row.id;
    const existing = priceHoldDraft[id];
    if (existing) return existing;
    const rule = sppRuleForRow(keysForm.spp_rules || settings?.spp_rules, row);
    const ids = marketplaceIdsFromRow(row);
    return {
      history_id: row.id,
      target_buyer_price:
        rule?.target_buyer_price != null
          ? String(rule.target_buyer_price)
          : row.product?.price != null
            ? String(row.product.price)
            : "",
      spp_percent: rule?.spp_percent != null ? String(rule.spp_percent) : "0",
      enabled: Boolean(rule?.enabled),
      offer_id: String(row.offer_id || ids.vendorCode || ""),
      nm_id: String(ids.nmId || ""),
    };
  }

  function updateHoldDraft(row, patch) {
    setPriceHoldDraft((prev) => ({
      ...prev,
      [row.id]: { ...holdDraftFor(row), history_id: row.id, ...patch },
    }));
  }

  async function savePriceHoldRules(extraRules = null) {
    const baseRules = Array.isArray(keysForm.spp_rules) ? [...keysForm.spp_rules] : [];
    const byKey = new Map();
    for (const r of baseRules) {
      const k = r.history_id ? `id:${Number(r.history_id)}` : `sku:${r.offer_id || ""}|${r.nm_id || ""}`;
      byKey.set(k, { ...r });
    }
    const drafts = extraRules || Object.entries(priceHoldDraft).map(([id, d]) => ({ id: Number(id), history_id: Number(id), ...d }));
    for (const d of drafts) {
      const row =
        history.find((h) => h.id === Number(d.history_id || d.id)) ||
        filteredHistory.find((h) => h.id === Number(d.history_id || d.id));
      const ids = row ? marketplaceIdsFromRow(row) : { vendorCode: d.offer_id, nmId: d.nm_id };
      const offer = String(d.offer_id || row?.offer_id || ids.vendorCode || "").trim();
      const nm = String(d.nm_id || ids.nmId || "").trim();
      const historyId = Number(d.history_id || d.id || row?.id || 0) || null;
      const key = holdRuleKey(row, { ...d, history_id: historyId, offer_id: offer, nm_id: nm });
      byKey.set(key, {
        history_id: historyId,
        offer_id: offer,
        nm_id: nm,
        marketplace: mp === "wildberries" ? "wildberries" : mp === "yandex" ? "yandex" : "ozon",
        target_buyer_price: Number(String(d.target_buyer_price || "0").replace(",", ".")) || 0,
        spp_percent: Number(String(d.spp_percent || "0").replace(",", ".")) || 0,
        supplier_discount: 0,
        enabled: Boolean(d.enabled),
      });
    }
    const nextRules = Array.from(byKey.values()).filter((r) => r.offer_id || r.nm_id || r.history_id);
    const anyEnabled = nextRules.some((r) => r.enabled && Number(r.target_buyer_price) > 0);
    updateKeysForm({ spp_rules: nextRules, spp_reprice_enabled: anyEnabled ? true : Boolean(keysForm.spp_reprice_enabled) });
    const res = await authFetch(`${base}/settings/`, {
      method: "PATCH",
      body: JSON.stringify({
        spp_rules: nextRules,
        // Keep global auto on if at least one SKU is held; do not force-on when only disabling one
        ...(anyEnabled ? { spp_reprice_enabled: true } : {}),
      }),
    });
    if (!res.ok) throw new Error(await readError(res));
    await loadSettings({ syncForm: true });
    return nextRules;
  }

  async function toggleHoldForRow(row) {
    await withBusy(`price-hold-${row.id}`, async () => {
      const draft = holdDraftFor(row);
      const nextEnabled = !draft.enabled;
      if (nextEnabled && !(Number(String(draft.target_buyer_price || "0").replace(",", ".")) > 0)) {
        throw new Error("Укажите целевую цену для покупателя, затем включите удержание.");
      }
      await savePriceHoldRules([
        {
          id: row.id,
          history_id: row.id,
          ...draft,
          enabled: nextEnabled,
        },
      ]);
      // Reset drafts so each row re-reads its own rule (no shared/stale enabled flag)
      setPriceHoldDraft({});
      setStatus(
        nextEnabled
          ? `Удержание включено для ${row.offer_id}: цель ${draft.target_buyer_price} ₽.`
          : `Удержание выключено для ${row.offer_id}.`,
      );
    });
  }

  async function runSppReprice({ apply = false } = {}) {
    await withBusy(apply ? "spp-apply" : "spp-plan", async () => {
      const rules = await savePriceHoldRules();
      const mpKey = mp === "wildberries" ? "wildberries" : mp === "yandex" ? "yandex" : "ozon";
      const historyIds = new Set((history || []).map((h) => Number(h.id)));
      const historyOffers = new Set((history || []).map((h) => String(h.offer_id || "")));
      const historyNm = new Set(
        (history || []).map((h) => String(marketplaceIdsFromRow(h).nmId || "")).filter(Boolean),
      );
      const active = (rules || []).filter((r) => {
        if (r.enabled === false || !(Number(r.target_buyer_price) > 0)) return false;
        const ruleMp = String(r.marketplace || "").trim().toLowerCase();
        if (ruleMp && ruleMp !== mpKey && !(mpKey === "wildberries" && ruleMp === "wb")) {
          // Keep legacy rules without marketplace if they match current tab history.
          if (ruleMp === "ozon" || ruleMp === "wildberries" || ruleMp === "yandex" || ruleMp === "wb") {
            return false;
          }
        }
        if (r.history_id && historyIds.has(Number(r.history_id))) return true;
        if (r.offer_id && historyOffers.has(String(r.offer_id))) return true;
        if (mpKey === "wildberries" && r.nm_id && historyNm.has(String(r.nm_id))) return true;
        return false;
      });
      if (!active.length) {
        throw new Error("Нет активных правил удержания на этой площадке. Включите удержание у товаров в таблице.");
      }

      // Yandex: no SPP — plan locally and push offer prices via Partner API.
      if (mpKey === "yandex") {
        const plans = active.map((r) => {
          const row =
            history.find((h) => Number(h.id) === Number(r.history_id)) ||
            history.find((h) => String(h.offer_id) === String(r.offer_id));
          const oldPrice = Number(row?.product?.price || 0);
          const target = Number(r.target_buyer_price);
          return {
            offer_id: r.offer_id,
            nm_id: r.nm_id,
            old_price: oldPrice,
            new_price: target,
            target_buyer_price: target,
            needs_change: Math.abs(target - oldPrice) >= 1,
            reason: `Цель покупателя ${target} ₽ (Яндекс Маркет: цена оффера)`,
          };
        });
        setRepricePlans(plans);
        if (!apply) {
          setStatus(`План удержания Яндекс: ${plans.filter((p) => p.needs_change).length} позиций.`);
          return;
        }
        const rows = active.map((r) => ({
          offer_id: r.offer_id,
          product_id: marketplaceIdsFromRow(
            history.find((h) => String(h.offer_id) === String(r.offer_id)) || {},
          ).productId,
          price: r.target_buyer_price,
        }));
        const data = await sendPriceStockRows(rows);
        if (data?.sandbox) {
          setStatus(data.message || "Тестовый режим: цены на Яндекс Маркет не отправлены.");
          return;
        }
        setStatus(`Удержание Яндекс: отправлено ${rows.length} цен.`);
        return;
      }

      // Ozon / WB: backend plan + apply (min_price / SPP-aware).
      if (mpKey === "ozon" && apply) {
        if (!keysForm.price_protect_enabled && !settings?.price_protect_enabled) {
          updateKeysForm({ price_protect_enabled: true, ozon_disable_auto_actions: true });
          await authFetch(`${base}/settings/`, {
            method: "PATCH",
            body: JSON.stringify({ price_protect_enabled: true, ozon_disable_auto_actions: true }),
          });
        }
      }
      const res = await authFetch(`${base}/reprice/spp/`, {
        method: "POST",
        body: JSON.stringify({ apply, rules: active, marketplace: mpKey }),
      });
      if (!res.ok) throw new Error(await readError(res));
      const data = await res.json();
      setRepricePlans(data.plans || []);
      const changes = (data.plans || []).filter((p) => p.needs_change).length;
      const label = mpKey === "wildberries" ? "WB" : "Ozon";
      if (apply) {
        const applied = (data.applied || []).filter((x) => x.applied).length;
        setStatus(
          data.sandbox
            ? `План ${label}: ${changes} к изменению (тестовый режим — цены не отправлены).`
            : `Удержание ${label}: отправлено ${applied} цен из ${changes} запланированных.`,
        );
      } else {
        setStatus(`План удержания ${label}: ${changes} позиций нужно поправить под целевую цену покупателя.`);
      }
    });
  }

  function productFromHistory(row) {
    const p = row?.product || {};
    const images = (Array.isArray(p.images) ? p.images : []).map((img) => {
      if (typeof img === "string") {
        return { url: img, public_url: img };
      }
      return {
        ...img,
        public_url: img.public_url || img.disk_url || img.url || "",
        url: img.url || img.public_url || "",
      };
    });
    return {
      offer_id: p.offer_id || row.offer_id || "",
      vendor_code: p.vendor_code || row.vendor_code || p.offer_id || row.offer_id || "",
      nm_id: p.nm_id ?? row.nm_id,
      product_id: p.product_id ?? row.product_id,
      name: p.name || "",
      brand: p.brand || "",
      price: p.price != null ? String(p.price) : "",
      stock: p.stock != null ? String(p.stock) : "0",
      description: p.description || "",
      barcode: p.barcode || "",
      category: p.category != null ? String(p.category) : "",
      type: p.type != null ? String(p.type) : "",
      characteristics: p.characteristics || {},
      images,
    };
  }

  function closeProductSheet() {
    setProductSheetOpen(false);
  }

  function openEditorFromHistory(row, { sheet = false } = {}) {
    setProduct(productFromHistory(row));
    setEditingHistoryId(row.id);
    setStatus(`Редактирование ${row.offer_id}. Измените поля и нажмите «Сохранить на площадке».`);
    if (row.product?.category) {
      loadAttributesForCategory(String(row.product.category), String(row.product.type || "")).catch(() => {});
    }
    if (sheet) {
      setProductSheetOpen(true);
      return;
    }
    setProductSheetOpen(false);
    setTab("create");
  }

  async function fetchProductForEdit(offerId) {
    await withBusy("fetch-product", async () => {
      if (!offerId) throw new Error("Укажите артикул.");
      const res = await authFetch(`${base}/products/fetch/`, {
        method: "POST",
        body: JSON.stringify({ marketplace: mp, offer_id: offerId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Не удалось загрузить товар.");
      setProduct({ ...emptyProduct(), ...data.product });
      setEditingHistoryId(null);
      setTab("create");
      setStatus(`Загружено с ${mp === "wildberries" ? "Wildberries" : mp === "yandex" ? "Яндекс Маркет" : "Ozon"}: ${offerId}`);
      if (data.product?.category) {
        loadAttributesForCategory(String(data.product.category), String(data.product.type || "")).catch(() => {});
      }
    });
  }

  async function checkImportStatus(row) {
    await withBusy("import-status", async () => {
      const data = await refreshImportStatus(row);
      const err = (data.items || []).map((x) => x.errors).filter(Boolean).join("; ");
      setStatus(
        err
          ? `Статус импорта: ${productStatusLabel(data.import_status)}. ${err}`
          : `Статус импорта Ozon: ${productStatusLabel(data.import_status || "pending")}`,
      );
    });
  }

  async function syncCatalogFromMarketplace() {
    await withBusy("catalog-sync", async () => {
      const res = await authFetch(`${base}/products/sync-catalog/`, {
        method: "POST",
        body: JSON.stringify({ marketplace: mp, limit: 50 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(humanizeMarketplaceError(data.detail || data.message || `Ошибка ${res.status}`, res.status));
      await loadHistory();
      setStatus(
        `Каталог подтянут: новых ${data.created || 0}, обновлено ${data.updated || 0}` +
          (data.skipped ? `, пропущено ${data.skipped}` : "") +
          ".",
      );
    });
  }

  function cloneProductToOtherMp() {
    const target = mp === "wildberries" ? "ozon" : "wildberries";
    const snapshot = {
      ...emptyProduct(),
      offer_id: product.offer_id,
      vendor_code: product.vendor_code || product.offer_id,
      name: product.name,
      brand: product.brand,
      price: product.price,
      stock: product.stock,
      description: product.description,
      barcode: product.barcode,
      images: Array.isArray(product.images) ? product.images.map((img) => ({ ...img })) : [],
    };
    setMp(target);
    setProduct(snapshot);
    setEditingHistoryId(null);
    setAttributeFields([]);
    setAttributeMirrors([]);
    setAttributeDictOptions({});
    setAttributesHint("");
    setCategoryOptions([]);
    setOzonCategoryTree([]);
    setWbParents([]);
    setTab("create");
    setStatus(
      `Карточка скопирована на ${target === "ozon" ? "Ozon" : "Wildberries"}. Выберите категорию этой площадки и нажмите «Выгрузить».`,
    );
  }

  function saveCurrentAsTemplate() {
    setTemplateForm({
      name: product.name || product.offer_id || "Шаблон",
      brand: product.brand || "",
      description_text: product.description || "",
      price: product.price || "",
      stock: String(product.stock || "0"),
    });
    setTab("manage");
    setStatus("Заполнена форма шаблона внизу «Управления». Нажмите «Сохранить шаблон».");
  }

  async function loadOrders() {
    await withBusy("orders", async () => {
      const payload =
        mp === "wildberries"
          ? {}
          : mp === "yandex"
            ? {
                status: orderStatusFilter || "PROCESSING",
                limit: 50,
              }
            : {
                dir: "DESC",
                filter: {
                  since: daysAgoIso(14),
                  to: new Date().toISOString().slice(0, 19) + "Z",
                  ...(orderStatusFilter ? { status: orderStatusFilter } : {}),
                  ...(warehouseId ? { warehouse_id: Number(warehouseId) } : {}),
                },
                limit: 50,
                cursor: "",
                with: { analytics_data: true, financial_data: true },
              };
      const data = await mpCall("orders.list", payload);
      if (data?.sandbox) {
        setOrderRows([]);
        setStatus(data.message || "Тестовый режим: заказы не загружены.");
        return;
      }
      const rows = normalizeOrders(data, mp);
      setOrderRows(rows);
      setLive(null);
      setStatus(rows.length ? `Заказов: ${rows.length}` : "Заказов не найдено.");
    });
  }

  async function linkOrderToChat(row) {
    await withBusy("order-chat", async () => {
      const res = await authFetch(`${base}/orders/link-chat/`, {
        method: "POST",
        body: JSON.stringify({
          marketplace: mp,
          order_id: row.number || row.id,
          text: `Заказ ${mp === "wildberries" ? "WB" : mp === "yandex" ? "Яндекс" : "Ozon"} ${row.number || row.id}${row.sku ? ` · ${row.sku}` : ""}`,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(humanizeMarketplaceError(data.detail || "Не удалось связать с чатом", res.status));
      setStatus(`Заказ сохранён в чат Вместе (conversation #${data.conversation_id}).`);
    });
  }

  async function loadOpsSummaryClick() {
    await withBusy("ops", loadOpsSummary);
    setStatus("Сводка за 24 часа обновлена.");
  }

  async function cancelOrder(row) {
    const label = row.number || row.id;
    if (
      !(await confirmDialog({
        title: "Отменить заказ?",
        message: `Отменить заказ ${label}?`,
        confirmLabel: "Отменить заказ",
      }))
    ) {
      return;
    }
    await withBusy("order-cancel", async () => {
      if (mp === "wildberries") {
        showLive(await mpCall("orders.cancel", {}, { id: row.id }));
      } else if (mp === "yandex") {
        showLive(
          await mpCall(
            "orders.status",
            { order: { status: "CANCELLED" } },
            { orderId: row.id || row.number },
          ),
        );
      } else {
        showLive(
          await mpCall("orders.cancel", {
            posting_number: row.number,
            cancel_reason_id: 352, // Прочее
          }),
        );
      }
      setStatus(`Запрос на отмену ${label} отправлен.`);
      await loadOrders();
    });
  }

  async function shipOrder(row) {
    if (mp !== "ozon") {
      setStatus("Отгрузка из кабинета пока для Ozon FBS.");
      return;
    }
    if (
      !(await confirmDialog({
        title: "Отгрузить заказ?",
        message: `Собрать и отгрузить отправление ${row.number}?`,
        confirmLabel: "Отгрузить",
        danger: false,
      }))
    ) {
      return;
    }
    await withBusy("order-ship", async () => {
      const products = (row.raw?.products || [])
        .map((p) => ({
          product_id: Number(p.sku || p.product_id || 0),
          quantity: Number(p.quantity || 1),
        }))
        .filter((p) => p.product_id);
      if (!products.length) throw new Error("В отправлении нет товаров с SKU. Отгрузка невозможна.");
      showLive(
        await mpCall("orders.ship", {
          posting_number: row.number,
          packages: [{ products }],
        }),
      );
      setStatus(`Отправление ${row.number} передано в сборку/отгрузку. Через ~1 мин можно печатать этикетку.`);
      await loadOrders();
    });
  }

  async function printOrderLabel(row) {
    await withBusy("order-label", async () => {
      const body =
        mp === "wildberries"
          ? { marketplace: "wildberries", order_ids: [Number(row.id || row.number)] }
          : mp === "yandex"
            ? { marketplace: "yandex", order_id: row.id || row.number }
            : { marketplace: "ozon", posting_numbers: [row.number] };
      const res = await authFetch(`${base}/orders/label/`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      const ctype = res.headers.get("content-type") || "";
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(
          data.detail || "Не удалось получить этикетку. Обычно нужно подождать 45-60 сек после сборки.",
        );
      }
      if (!ctype.includes("pdf")) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || data.message || "Площадка не вернула PDF.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const prefix = mp === "wildberries" ? "wb" : mp === "yandex" ? "ym" : "ozon";
      a.download = `${prefix}-label-${String(row.number).replace(/[^\w.-]+/g, "_")}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      setStatus(`Этикетка ${row.number} скачана.`);
    });
  }

  async function printProductLabel(row) {
    await withBusy("product-label", async () => {
      const product = row?.product || {};
      const res = await authFetch(`${base}/products/label/`, {
        method: "POST",
        body: JSON.stringify({
          history_id: row?.id,
          offer_id: row?.offer_id || product.offer_id || "",
          name: product.name || "",
          barcode: product.barcode || row?.barcode || "",
          price: product.price != null ? String(product.price) : "",
          copies: 1,
        }),
      });
      const ctype = res.headers.get("content-type") || "";
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Не удалось сформировать этикетку товара.");
      }
      if (!ctype.includes("pdf")) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.detail || "Сервер не вернул PDF этикетки.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `label-${String(row?.offer_id || row?.id || "product").replace(/[^\w.-]+/g, "_")}.pdf`;
      a.click();
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      setStatus(`Этикетка ${row?.offer_id || ""} готова к печати.`);
    });
  }

  async function loadReviews() {
    await withBusy("reviews", async () => {
      const unanswered = reviewsUnansweredOnly;
      let data;
      if (mp === "wildberries") {
        data = await mpCall(
          "feedbacks.list",
          { isAnswered: !unanswered, take: 50, skip: 0 },
          { isAnswered: !unanswered, take: 50, skip: 0 },
        );
      } else {
        data = await mpCall("reviews.list", {
          filter: unanswered ? { processed: false } : {},
          limit: 50,
          sort_dir: "DESC",
          last_id: "",
        });
      }
      if (data?.sandbox) {
        setReviewRows([]);
        setStatus(data.message || "Тестовый режим: отзывы не загружены.");
        return;
      }
      let rows = normalizeReviews(data, mp);
      if (unanswered) rows = rows.filter((r) => !r.answered);
      setReviewRows(rows);
      setLive(null);
      setStatus(rows.length ? `Отзывов: ${rows.length}${unanswered ? " (без ответа)" : ""}` : "Отзывов не найдено.");
    });
  }

  function openReplyDraft(kind, row) {
    setReplyDraft({
      open: true,
      kind,
      id: row.id,
      text: "",
      label: kind === "question" ? `Вопрос: ${row.text?.slice(0, 80) || row.id}` : `Отзыв ${row.rating}: ${row.text?.slice(0, 80) || row.id}`,
    });
    setSelectedReplyTemplateId("");
  }

  function applySelectedReplyTemplate() {
    const t = replyTemplates.find((x) => String(x.id) === String(selectedReplyTemplateId));
    if (!t) return;
    setReplyDraft((d) => ({ ...d, text: t.body || "" }));
  }

  async function submitReplyDraft() {
    const answer = String(replyDraft.text || "").trim();
    if (!answer) throw new Error("Введите текст ответа.");
    await withBusy("review-answer", async () => {
      if (replyDraft.kind === "question") {
        showLive(await mpCall("questions.answer", { id: replyDraft.id, text: answer, answer: { text: answer } }));
        setStatus("Ответ на вопрос отправлен.");
        setReplyDraft({ open: false, kind: "review", id: null, text: "", label: "" });
        await loadQuestions();
        return;
      }
      if (mp === "wildberries") {
        showLive(await mpCall("feedbacks.answer", { id: replyDraft.id, text: answer }));
      } else {
        showLive(
          await mpCall("reviews.answer", {
            review_id: replyDraft.id,
            text: answer,
            mark_review_as_processed: true,
          }),
        );
      }
      setStatus("Ответ на отзыв отправлен.");
      setReplyDraft({ open: false, kind: "review", id: null, text: "", label: "" });
      await loadReviews();
    });
  }

  async function answerReview(row) {
    openReplyDraft("review", row);
  }

  async function answerQuestion(row) {
    openReplyDraft("question", row);
  }

  function exportHistoryCsv() {
    const rows = filteredHistory.map((h) => {
      const ids = marketplaceIdsFromRow(h);
      return [
        h.offer_id || "",
        ids.vendorCode || "",
        ids.nmId || "",
        ids.productId || "",
        h.product?.name || "",
        h.product?.brand || "",
        h.product?.price ?? "",
        h.product?.stock ?? "",
        h.status || "",
        importStatusLabel(h),
        h.updated_at || "",
      ];
    });
    downloadCsv(
      `marketplace-history-${mp}-${new Date().toISOString().slice(0, 10)}.csv`,
      ["offer_id", "vendor_code", "nm_id", "product_id", "name", "brand", "price", "stock", "status", "import_status", "updated_at"],
      rows,
    );
    setStatus(`Экспортировано в CSV: ${rows.length}`);
  }

  async function exportHistoryServer(format = "csv") {
    await withBusy("export", async () => {
      const res = await authFetch(
        `${base}/export/?export=${encodeURIComponent(format)}&marketplace=${mp === "wildberries" ? "wildberries" : mp === "yandex" ? "yandex" : "ozon"}`,
      );
      if (!res.ok) throw new Error(await readError(res));
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = format === "xlsx" ? "marketplace-history.xlsx" : "marketplace-history.csv";
      a.click();
      URL.revokeObjectURL(url);
      setStatus(format === "xlsx" ? "Excel скачан." : "CSV с сервера скачан.");
    });
  }

  async function generateBarcode() {
    await withBusy("barcode", async () => {
      const productId = product.product_id || product.productId;
      const body = {
        marketplace: mp,
        count: 1,
      };
      if (mp === "ozon") {
        if (productId) {
          body.product_ids = [productId];
        } else {
          body.local = true;
        }
      }
      const res = await authFetch(`${base}/barcodes/generate/`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Не удалось сгенерировать штрихкод.");
      if (data.sandbox) throw new Error(data.message || "Тестовый режим.");
      const code = (data.barcodes || [])[0];
      if (!code) throw new Error("Площадка не вернула штрихкод.");
      setProduct((p) => ({ ...p, barcode: String(code) }));
      setStatus(
        data.source === "local"
          ? `Локальный штрихкод для новой карточки: ${code}`
          : `Штрихкод с площадки: ${code}`,
      );
    });
  }

  async function loadApiLogs() {
    await withBusy("logs", async () => {
      const mpKey = mp === "wildberries" ? "wildberries" : mp === "yandex" ? "yandex" : "ozon";
      const res = await authFetch(`${base}/logs/?limit=100&marketplace=${mpKey}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Не удалось загрузить логи.");
      setLogRows(data.results || []);
      setStatus(`Логов: ${(data.results || []).length}`);
    });
  }

  async function loadFinance() {
    await withBusy("finance", async () => {
      if (mp === "ozon") {
        const from = ozonTimestampDaysAgo(7);
        const to = ozonTimestampNow();
        // Ozon accrual/by-day. Старый transaction/list отключён. Бэкенд обходит период по дням.
        const fin = await mpCall("finance.list", {
          filter: { date: { from, to } },
          max_days: 7,
        });
        if (fin?.sandbox) {
          setFinanceRows([]);
          setStatus(fin.message || "Тестовый режим.");
          return;
        }
        const ops = fin?.result?.operations || fin?.operations || extractRecords(fin);
        setFinanceRows(Array.isArray(ops) ? ops.slice(0, 80) : []);
        const acts = await mpCall("actions.list");
        const list = acts?.result || acts?.actions || extractRecords(acts);
        setActionRows(Array.isArray(list) ? list.slice(0, 80) : []);
        setStatus(`Финансы: ${(Array.isArray(ops) ? ops : []).length}, акций: ${(Array.isArray(list) ? list : []).length}`);
        return;
      }
      // WB: reportDetailByPeriod → нормализованный срез
      const payload = {
        dateFrom: daysAgoIso(30).slice(0, 10),
        dateTo: new Date().toISOString().slice(0, 10),
      };
      const salesData = await mpCall("analytics.sales", payload, payload);
      if (salesData?.sandbox) {
        setFinanceRows([]);
        setStatus(salesData.message || "Тестовый режим.");
        return;
      }
      const rows = Array.isArray(salesData) ? salesData : extractAnalyticsRecords(salesData);
      const agg = aggregateBuhRows(rows);
      setFinanceRows(
        (agg.by_day || []).map((d) => ({
          operation_date: d.date,
          operation_type: "WB period",
          amount: d.for_pay,
          operation_type_name: `шт ${d.qty}`,
        })),
      );
      setActionRows(
        (agg.by_brand || []).slice(0, 40).map((b) => ({
          id: b.brand,
          title: b.brand,
          name: `шт ${b.qty} · ${Number(b.for_pay).toLocaleString("ru-RU")} ₽`,
          date_start: "бренд",
          date_end: "",
        })),
      );
      setStatus(`WB финансы: к выплате ${agg.kpis.for_pay.toLocaleString("ru-RU")} ₽ за 30 дн.`);
    });
  }

  async function runSync() {
    await withBusy("sync", async () => {
      const res = await authFetch(`${base}/sync/`, { method: "POST", body: "{}" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Синхронизация не запущена.");
      await loadSettings({ syncForm: false });
      await loadHistory();
      if (data.dedup || data.result?.dedup) {
        setStatus("Синк уже выполняется. Подождите минуту и обновите историю.");
        return;
      }
      if (data.eager) {
        const r = data.result || {};
        setStatus(
          `Синк: ok=${r.ok || 0}, failed=${r.failed || 0}, pending=${r.pending_left ?? "—"}.`,
        );
      } else {
        setStatus(`Синк поставлен в очередь (${data.task_id || "ok"}).`);
      }
    });
  }

  async function rotateWebhookSecret() {
    await withBusy("webhook", async () => {
      const res = await authFetch(`${base}/settings/`, {
        method: "PATCH",
        body: JSON.stringify({ rotate_webhook_secret: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || "Не удалось создать secret.");
      setSettings(data);
      setWebhookSecretOnce(data.webhook_secret || "");
      setStatus("Webhook secret создан. Скопируйте сейчас, повторно не показывается.");
    });
  }

  function exportOrdersCsv() {
    downloadCsv(
      `marketplace-orders-${mp}-${new Date().toISOString().slice(0, 10)}.csv`,
      ["number", "status", "date", "sku", "price", "title"],
      orderRows.map((r) => [r.number, r.status, r.date, r.sku, r.price, r.title || ""]),
    );
    setStatus(`Экспорт заказов: ${orderRows.length}`);
  }

  function exportReviewsCsv() {
    downloadCsv(
      `marketplace-reviews-${mp}-${new Date().toISOString().slice(0, 10)}.csv`,
      ["id", "rating", "product", "date", "text"],
      reviewRows.map((r) => [r.id, r.rating, r.product, r.date, r.text]),
    );
    setStatus(`Экспорт отзывов: ${reviewRows.length}`);
  }

  async function loadWarehouses() {
    await withBusy("wh", async () => {
      const payload = mp === "ozon" ? { limit: 100, cursor: "" } : {};
      const data = await mpCall("warehouses.list", payload);
      if (data?.sandbox) {
        setWarehouseOptions([]);
        setStatus(data.message || "Тестовый режим: склады не загружены.");
        return;
      }
      const result = data?.result && typeof data.result === "object" ? data.result : data;
      const rows = Array.isArray(data)
        ? data
        : result?.warehouses || result?.result || data?.warehouses || extractRecords(data);
      const options = (Array.isArray(rows) ? rows : [])
        .map((w) => ({
          id: String(w.warehouse_id || w.id || w.warehouseId || w.officeId || ""),
          name: String(w.name || w.title || w.warehouse_name || `Склад ${w.warehouse_id || w.id || ""}`).trim(),
          is_rfbs: Boolean(w.is_rfbs ?? w.isRFBS),
        }))
        .filter((w) => w.id);
      setWarehouseOptions(options);
      setLive(null);
      const stored = readStoredWarehouse(mp);
      const pick = options.find((o) => o.id === stored) || options[0];
      if (pick) selectWarehouse(pick.id);
      setStatus(options.length ? `Складов: ${options.length}` : "Склады не найдены. Проверьте ключи и боевой режим.");
    });
  }

  function normalizeSupplies(data) {
    const list = data?.supplies || extractRecords(data);
    return (Array.isArray(list) ? list : []).map((row, i) => ({
      key: String(row.id || i),
      id: String(row.id || ""),
      name: row.name || `Поставка ${row.id || i + 1}`,
      done: Boolean(row.done),
      closedAt: row.closedAt || row.closed_at || "",
      createdAt: row.createdAt || row.created_at || "",
      cargoType: row.cargoType ?? row.cargo_type,
      raw: row,
    }));
  }

  async function loadSupplies() {
    await withBusy("supplies", async () => {
      if (mp !== "wildberries") throw new Error("Поставки FBS только для Wildberries.");
      const data = await mpCall("supplies.list", { limit: 1000 });
      if (data?.sandbox) {
        setSupplyRows([]);
        setStatus(data.message || "Тестовый режим.");
        return;
      }
      const rows = normalizeSupplies(data);
      setSupplyRows(rows);
      setLive(null);
      if (!selectedSupplyId && rows[0]) setSelectedSupplyId(rows[0].id);
      setStatus(rows.length ? `Поставок WB: ${rows.length}` : "Открытых поставок нет. Создайте новую.");
    });
  }

  async function createSupply() {
    await withBusy("supply-create", async () => {
      if (mp !== "wildberries") throw new Error("Поставки только для Wildberries.");
      const name = String(supplyName || "").trim() || `Поставка ${new Date().toLocaleString("ru-RU")}`;
      const data = await mpCall("supplies.create", { name });
      if (data?.sandbox) throw new Error(data.message || "Тестовый режим.");
      const id = String(data?.id || "");
      setSupplyName("");
      await loadSupplies();
      if (id) setSelectedSupplyId(id);
      setStatus(id ? `Поставка создана: ${id}` : "Поставка создана.");
    });
  }

  async function deliverSupply(id) {
    const supplyId = String(id || selectedSupplyId || "").trim();
    if (!supplyId) throw new Error("Выберите поставку.");
    if (
      !(await confirmDialog({
        title: "Передать в доставку?",
        message: `Передать поставку ${supplyId} в доставку? После этого добавить заказы нельзя.`,
        confirmLabel: "Передать",
        danger: false,
      }))
    ) {
      return;
    }
    await withBusy("supply-deliver", async () => {
      const data = await mpCall("supplies.deliver", {}, { id: supplyId });
      if (data?.sandbox) throw new Error(data.message || "Тестовый режим.");
      await loadSupplies();
      setStatus(`Поставка ${supplyId} передана в доставку.`);
    });
  }

  async function deleteSupply(id) {
    const supplyId = String(id || "").trim();
    if (!supplyId) return;
    if (
      !(await confirmDialog({
        title: "Удалить поставку?",
        message: `Удалить пустую поставку ${supplyId}?`,
        confirmLabel: "Удалить",
      }))
    ) {
      return;
    }
    await withBusy("supply-delete", async () => {
      const data = await mpCall("supplies.delete", {}, { id: supplyId });
      if (data?.sandbox) throw new Error(data.message || "Тестовый режим.");
      if (selectedSupplyId === supplyId) setSelectedSupplyId("");
      await loadSupplies();
      setStatus(`Поставка ${supplyId} удалена.`);
    });
  }

  async function addOrderToSupply(orderRow) {
    if (mp !== "wildberries") {
      setStatus("Добавление в поставку только для заказов Wildberries.");
      return;
    }
    const supplyId = String(selectedSupplyId || "").trim();
    if (!supplyId) {
      setStatus("Сначала выберите или создайте поставку во вкладке «Поставки».");
      return;
    }
    const orderId = orderRow?.id;
    if (orderId == null || orderId === "") throw new Error("Нет ID заказа.");
    if (
      !(await confirmDialog({
        title: "Добавить в поставку?",
        message: `Добавить заказ ${orderRow.number} в поставку ${supplyId}?`,
        confirmLabel: "Добавить",
        danger: false,
      }))
    ) {
      return;
    }
    await withBusy("supply-add", async () => {
      const data = await mpCall("supplies.add_order", {}, { id: supplyId, orderId });
      if (data?.sandbox) throw new Error(data.message || "Тестовый режим.");
      setStatus(`Заказ ${orderRow.number} добавлен в поставку ${supplyId}.`);
      await loadOrders();
    });
  }

  async function loadAnalytics() {
    await withBusy("analytics", async () => {
      let salesData;
      let stocksData = null;
      if (mp === "wildberries") {
        const payload = { dateFrom: daysAgoIso(30).slice(0, 10), dateTo: new Date().toISOString().slice(0, 10) };
        salesData = await mpCall("analytics.sales", payload, payload);
        try {
          stocksData = await mpCall("analytics.stocks", { dateFrom: daysAgoIso(1).slice(0, 10) }, { dateFrom: daysAgoIso(1).slice(0, 10) });
        } catch {
          stocksData = null;
        }
      } else {
        salesData = await mpCall("analytics.data", {
          date_from: daysAgoIso(30).slice(0, 10),
          date_to: new Date().toISOString().slice(0, 10),
          metrics: ["revenue", "ordered_units"],
          dimension: ["sku"],
          limit: 50,
          offset: 0,
        });
        try {
          stocksData = await mpCall("analytics.stocks", {
            limit: 100,
            offset: 0,
            warehouse_type: "ALL",
          });
        } catch {
          stocksData = null;
        }
      }
      const charts = parseAnalyticsCharts(salesData, mp);
      charts.stocks = parseStocksChart(stocksData, mp);
      setAnalyticsCharts(charts);
      showLive(salesData);
      setStatus(
        charts.sales.length || charts.stocks.length
          ? `Аналитика: SKU ${charts.sales.length}, складов ${charts.stocks.length}.`
          : "Данных аналитики мало. Проверьте боевой режим и период.",
      );
    });
  }

  async function loadQuestions() {
    await withBusy("questions", async () => {
      if (mp !== "wildberries") throw new Error("Вопросы покупателей только для Wildberries.");
      const unanswered = reviewsUnansweredOnly;
      const data = await mpCall(
        "questions.list",
        { isAnswered: !unanswered, take: 50, skip: 0 },
        { isAnswered: !unanswered, take: 50, skip: 0 },
      );
      if (data?.sandbox) {
        setQuestionRows([]);
        setStatus(data.message || "Тестовый режим.");
        return;
      }
      let rows = normalizeQuestions(data);
      if (unanswered) rows = rows.filter((r) => !r.answered);
      setQuestionRows(rows);
      setLive(null);
      setStatus(rows.length ? `Вопросов WB: ${rows.length}${unanswered ? " (без ответа)" : ""}` : "Вопросов нет.");
    });
  }

  async function saveReplyTemplate(e) {
    e.preventDefault();
    await withBusy("reply-tpl", async () => {
      const res = await authFetch(`${base}/reply-templates/`, {
        method: "POST",
        body: JSON.stringify({
          ...replyTemplateForm,
          marketplace: mp === "wildberries" ? "wildberries" : mp === "yandex" ? "yandex" : "ozon",
        }),
      });
      if (!res.ok) throw new Error(await readError(res));
      setReplyTemplateForm({ name: "", kind: "review", body: "" });
      await loadReplyTemplates();
      setStatus("Шаблон ответа сохранён.");
    });
  }

  async function deleteReplyTemplate(id) {
    await authFetch(`${base}/reply-templates/${id}/`, { method: "DELETE" });
    await loadReplyTemplates();
  }

  async function loadCategories() {
    setLive(null);
    await loadCategoryOptions();
    setStatus(
      mp === "wildberries"
        ? "Категории WB загружены. Выберите предмет в «Создать товар»."
        : "Категории Ozon загружены. Выберите категорию в «Создать товар».",
    );
  }

  async function saveTemplate(e) {
    e.preventDefault();
    await withBusy("tpl", async () => {
      const res = await authFetch(`${base}/templates/`, {
        method: "POST",
        body: JSON.stringify({
          ...templateForm,
          marketplace: mp,
          price: templateForm.price || 0,
          stock: Number(templateForm.stock || 0),
        }),
      });
      if (!res.ok) throw new Error(await readError(res));
      setTemplateForm({ name: "", brand: "", description_text: "", price: "", stock: "0" });
      await loadTemplates();
      setStatus("Шаблон сохранён.");
    });
  }

  async function deleteTemplate(id) {
    await authFetch(`${base}/templates/${id}/`, { method: "DELETE" });
    await loadTemplates();
  }

  function applyTemplate(t) {
    setProduct((p) => ({
      ...p,
      brand: t.brand || p.brand,
      description: t.description_text || p.description,
      price: t.price || p.price,
      stock: String(t.stock ?? p.stock),
    }));
    setTab("create");
    setMenuOpen(false);
    setStatus(`Подставлен шаблон «${t.name}».`);
  }

  const isSandbox = settings?.environment !== "prod";
  const filteredHistory = useMemo(
    () =>
      history.filter((h) => {
        if (!search) return true;
        const q = search.toLowerCase();
        const ids = marketplaceIdsFromRow(h);
        return (
          String(h.offer_id || "").toLowerCase().includes(q) ||
          String(h.product?.name || "").toLowerCase().includes(q) ||
          String(ids.vendorCode || "").toLowerCase().includes(q) ||
          String(ids.nmId || "").includes(q) ||
          String(ids.productId || "").includes(q) ||
          String(variantGroupKey(h) || "").toLowerCase().includes(q)
        );
      }),
    [history, search],
  );

  const groupedProductRows = useMemo(() => {
    const groups = new Map();
    const singles = [];
    for (const row of filteredHistory) {
      const gk = variantGroupKey(row);
      if (!gk) {
        singles.push({ type: "row", row });
        continue;
      }
      if (!groups.has(gk)) groups.set(gk, []);
      groups.get(gk).push(row);
    }
    const out = [];
    for (const [gk, rows] of groups.entries()) {
      if (rows.length === 1) {
        out.push({ type: "row", row: rows[0] });
      } else {
        out.push({ type: "group", groupId: gk, rows });
      }
    }
    for (const s of singles) out.push(s);
    return out;
  }, [filteredHistory]);

  useEffect(() => {
    setSelectedProductIds([]);
    setPriceHoldDraft({});
    setRepricePlans([]);
  }, [mp]);
  const tabMeta = TABS.find(([id]) => id === tab) || [];
  const tabLabel = tabMeta[2] || tabMeta[1] || "";
  const hasMpKeys = Boolean(settings?.has_ozon_api_key || settings?.has_wb_api_key || settings?.has_yandex_market);
  const mpLabel = mp === "wildberries" ? "Wildberries" : mp === "yandex" ? "Яндекс Маркет" : "Ozon";
  const hasSuccessfulImport = historyHasSuccessfulImport(history);
  const showOnboard =
    isBeginner &&
    Boolean(settings) &&
    !onboardDismissed &&
    canViewKeys &&
    (!hasMpKeys || (canManageCatalog && !hasSuccessfulImport));
  const visibleTabs = useMemo(
    () =>
      TABS.filter(([id]) => {
        if (isBeginner && !BEGINNER_TAB_IDS.has(id)) return false;
        if (["create", "products", "analytics"].includes(id)) return canManageCatalog;
        if (id === "manage") return canViewKeys || canManageCatalog;
        if (["today", "orders", "supplies", "reviews", "finance"].includes(id)) return canManageOrders || canManageCatalog;
        if (id === "logs") return canViewKeys || canManageCatalog || canManageOrders;
        return true;
      }),
    [canManageCatalog, canManageOrders, canViewKeys, isBeginner],
  );

  function goTab(id) {
    setTab(id);
    setMenuOpen(false);
    setMenuPos(null);
    setNotifOpen(false);
  }

  useEffect(() => {
    if (!visibleTabs.some(([id]) => id === tab) && visibleTabs.length) {
      setTab(visibleTabs[0][0]);
    }
  }, [visibleTabs, tab]);

  useEffect(() => {
    if (!settings || onboardDismissed) return;
    if (hasMpKeys && hasSuccessfulImport) {
      writeOnboardDone();
      setOnboardDismissed(true);
    } else if (!hasMpKeys) {
      setOnboardStep(1);
    } else if (!hasSuccessfulImport) {
      setOnboardStep((s) => Math.max(s, 2));
    }
  }, [settings, hasMpKeys, hasSuccessfulImport, onboardDismissed]);

  function switchUiMode(mode) {
    setUiMode(mode);
    writeMpUiMode(mode);
    setMenuOpen(false);
    if (mode === "beginner" && tab !== "today" && BEGINNER_TAB_IDS.has("today") && canManageOrders) {
      setTab("today");
    }
  }

  function finishOnboard() {
    writeOnboardDone();
    setOnboardDismissed(true);
    setTab(canManageCatalog ? "create" : canManageOrders ? "today" : "manage");
  }
  const ozonCategoryValue = product.category && product.type ? `${product.category}:${product.type}` : "";
  const categoriesReady = mp === "wildberries" ? wbParents.length > 0 : ozonCategoryTree.length > 0;
  const requiredAttributeCount = attributeFields.filter((f) => f.required).length;
  const requiredAttrs = useMemo(() => attributeFields.filter((f) => f.required), [attributeFields]);
  const optionalAttrs = useMemo(() => attributeFields.filter((f) => !f.required), [attributeFields]);
  const visibility = useMemo(() => buildVisibilityChecklist(product, mp, attributeFields), [product, mp, attributeFields]);
  const mediaLimits = mediaLimitsFor(mp);
  const mediaCounts = countMediaItems(product.images);
  const notifications = useMemo(
    () =>
      buildMarketplaceNotifications({
        alerts,
        orderRows,
        reviewRows,
        opsSummary,
        mpLabel,
      }),
    [alerts, orderRows, reviewRows, opsSummary, mpLabel],
  );
  const notifByTab = useMemo(() => countNotificationsByTab(notifications), [notifications]);
  const alertCount = notifications.length;
  const alertsPreview = notificationSummary(notifications);
  const filteredReplyTemplates = useMemo(
    () =>
      replyTemplates.filter(
        (t) =>
          (t.marketplace === "any" || t.marketplace === mp || (mp === "wildberries" ? t.marketplace === "wildberries" : t.marketplace === "ozon")) &&
          (!replyDraft.open || t.kind === replyDraft.kind),
      ),
    [replyTemplates, mp, replyDraft.open, replyDraft.kind],
  );

  return (
    <section
      className={`card full-width cafe-provider mp-workspace ${mp === "wildberries" ? "mp-wb" : mp === "yandex" ? "mp-ym" : "mp-ozon"} ${isBeginner ? "mp-ui-beginner" : "mp-ui-advanced"} ${isSandbox ? "mp-is-sandbox" : "mp-is-live"}`}
    >
      <header className="mp-topbar">
        <div className="mp-topbar-brand">
          <h2>Маркетплейсы</h2>
          <p className="mp-topbar-sub">{mpLabel}</p>
        </div>

        <div className="mp-toggle" role="group" aria-label="Площадка">
          <button
            type="button"
            className={mp === "ozon" ? "is-active" : ""}
            onClick={() => {
              mpAutoPickedRef.current = true;
              setMp("ozon");
            }}
          >
            Ozon
          </button>
          <button
            type="button"
            className={mp === "wildberries" ? "is-active" : ""}
            onClick={() => {
              mpAutoPickedRef.current = true;
              setMp("wildberries");
            }}
          >
            WB
          </button>
          <button
            type="button"
            className={mp === "yandex" ? "is-active" : ""}
            onClick={() => {
              mpAutoPickedRef.current = true;
              setMp("yandex");
            }}
          >
            Яндекс
          </button>
        </div>

        <div className="mp-topbar-tools">
          <div className="mp-ui-mode" role="group" aria-label="Режим интерфейса">
            <button type="button" className={isBeginner ? "is-active" : ""} onClick={() => switchUiMode("beginner")}>
              Простой
            </button>
            <button type="button" className={!isBeginner ? "is-active" : ""} onClick={() => switchUiMode("advanced")}>
              Все функции
            </button>
          </div>
          <button
            type="button"
            className={`mp-inbox-btn${notifOpen ? " is-open" : ""}`}
            onClick={() => {
              setNotifOpen((v) => !v);
              setMenuOpen(false);
              if (!alerts) withBusy("alerts", loadAlerts);
            }}
            aria-expanded={notifOpen}
            aria-label={alertCount ? `Уведомления, ${alertCount}` : "Уведомления"}
            title="Все уведомления"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden fill="currentColor">
              <path d="M12 22a2.2 2.2 0 0 0 2.2-2.2h-4.4A2.2 2.2 0 0 0 12 22zm7-6.2V11a7 7 0 1 0-14 0v4.8L3 17.6V19h18v-1.4l-2-1.8z" />
            </svg>
            {alertCount > 0 ? <span className="mp-badge">{alertCount > 99 ? "99+" : alertCount}</span> : null}
          </button>
          <div className="mp-menu mp-menu-mobile">
            <button
              ref={menuBtnRef}
              type="button"
              className="mp-menu-btn"
              onClick={() => {
                setNotifOpen(false);
                setMenuOpen((v) => {
                  const next = !v;
                  if (next && menuBtnRef.current) {
                    const r = menuBtnRef.current.getBoundingClientRect();
                    setMenuPos({ top: Math.round(r.bottom + 8), right: Math.round(window.innerWidth - r.right) });
                  } else {
                    setMenuPos(null);
                  }
                  return next;
                });
              }}
              aria-expanded={menuOpen}
              aria-label="Меню разделов"
              title="Разделы"
            >
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden fill="currentColor">
                <path d="M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h18v2H3v-2z" />
              </svg>
            </button>
            {menuOpen && menuPos
              ? createPortal(
                  <div
                    className="mp-menu-drop mp-menu-drop-portal"
                    role="menu"
                    style={{ top: menuPos.top, right: menuPos.right }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {visibleTabs.map(([id, shortLabel, fullLabel]) => {
                      const n = notifByTab[id] || 0;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="menuitem"
                          className={tab === id ? "is-active" : ""}
                          onClick={() => goTab(id)}
                        >
                          <span>{fullLabel || shortLabel}</span>
                          {n > 0 ? <span className="mp-badge mp-badge-inline">{n}</span> : null}
                        </button>
                      );
                    })}
                    <div className="mp-menu-sep" role="separator" />
                    <button
                      type="button"
                      role="menuitem"
                      className={isBeginner ? "is-active" : ""}
                      onClick={() => {
                        switchUiMode("beginner");
                        setMenuOpen(false);
                        setMenuPos(null);
                      }}
                    >
                      Простой интерфейс
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className={!isBeginner ? "is-active" : ""}
                      onClick={() => {
                        switchUiMode("advanced");
                        setMenuOpen(false);
                        setMenuPos(null);
                      }}
                    >
                      Все функции
                    </button>
                  </div>,
                  document.body,
                )
              : null}
          </div>
        </div>
      </header>

      <div className="mp-shell">
        <aside className="mp-side">
          <div
            className={`mp-env-switch mp-env-switch-side ${isSandbox ? "is-sandbox" : "is-live"}`}
            role="group"
            aria-label="Режим работы с площадками"
          >
            <span className="mp-env-switch-label">Режим</span>
            <button
              type="button"
              className={isSandbox ? "is-active" : ""}
              disabled={busy === "env" || !canViewKeys}
              onClick={() => switchEnvironment("sandbox")}
              title="Тестовый: запросы на площадки не уходят"
            >
              Тестовый
            </button>
            <button
              type="button"
              className={!isSandbox ? "is-active is-live" : ""}
              disabled={busy === "env" || !canViewKeys}
              onClick={() => switchEnvironment("prod")}
              title="Боевой: реальные выгрузки, заказы и цены"
            >
              {busy === "env" ? "…" : "Боевой"}
            </button>
          </div>
          <nav className="mp-nav" aria-label="Разделы маркетплейсов">
            {visibleTabs.map(([id, shortLabel, fullLabel]) => {
              const n = notifByTab[id] || 0;
              return (
                <button
                  key={id}
                  type="button"
                  className={`mp-nav-item${tab === id ? " is-active" : ""}`}
                  onClick={() => goTab(id)}
                  title={fullLabel || shortLabel}
                >
                  <span className="mp-nav-item-label">{shortLabel}</span>
                  {n > 0 ? <span className="mp-badge mp-badge-inline">{n}</span> : null}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="mp-nav-mobile" role="navigation" aria-label="Разделы">
          <div
            className={`mp-env-switch mp-env-switch-mobile ${isSandbox ? "is-sandbox" : "is-live"}`}
            role="group"
            aria-label="Режим работы с площадками"
          >
            <span className="mp-env-switch-label">Режим</span>
            <button
              type="button"
              className={isSandbox ? "is-active" : ""}
              disabled={busy === "env" || !canViewKeys}
              onClick={() => switchEnvironment("sandbox")}
            >
              Тестовый
            </button>
            <button
              type="button"
              className={!isSandbox ? "is-active is-live" : ""}
              disabled={busy === "env" || !canViewKeys}
              onClick={() => switchEnvironment("prod")}
            >
              {busy === "env" ? "…" : "Боевой"}
            </button>
          </div>
          {visibleTabs.map(([id, shortLabel]) => {
            const n = notifByTab[id] || 0;
            return (
              <button
                key={`m-${id}`}
                type="button"
                className={`mp-nav-pill${tab === id ? " is-active" : ""}`}
                onClick={() => goTab(id)}
              >
                {shortLabel}
                {n > 0 ? <span className="mp-badge mp-badge-inline">{n}</span> : null}
              </button>
            );
          })}
        </div>

        <div className="mp-main">

      {notifOpen ? (
        <div className="mp-inbox" role="region" aria-label="Уведомления">
          <div className="mp-inbox-head">
            <div>
              <strong>Уведомления</strong>
              <p className="muted small">{alertsPreview}</p>
            </div>
            <div className="mp-actions">
              <button type="button" className="ghost-btn" disabled={busy === "alerts"} onClick={() => withBusy("alerts", loadAlerts)}>
                Обновить
              </button>
              <button type="button" className="ghost-btn" onClick={() => setNotifOpen(false)}>
                Закрыть
              </button>
            </div>
          </div>
          {alertCount ? (
            <ul className="mp-inbox-list">
              {notifications.map((item) => (
                <li key={item.id} className={`mp-inbox-item mp-sev-${item.severity || "info"}`}>
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.body}</p>
                  </div>
                  <button
                    type="button"
                    className="mp-btn"
                    onClick={() => {
                      setTab(item.tab);
                      setNotifOpen(false);
                      setMenuOpen(false);
                    }}
                  >
                    {item.cta || "Открыть"}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted mp-inbox-empty">Нет новых сообщений. Заказы, остатки и ошибки появятся здесь.</p>
          )}
        </div>
      ) : null}

      {showOnboard ? (
        <div className="mp-onboard" role="region" aria-label="Онбординг">
          <div className="mp-onboard-head">
            <div>
              <strong>Быстрый старт</strong>
              <p className="muted small">Сначала ключи, затем фото, затем первая карточка. После этого откроется дневной путь «Сегодня».</p>
            </div>
            <button type="button" className="ghost-btn" onClick={finishOnboard}>
              Пропустить
            </button>
          </div>
          <div className="mp-onboard-steps" role="tablist">
            {[
              { n: 1, label: "Ключи" },
              { n: 2, label: "Фото" },
              { n: 3, label: "Карточка" },
            ].map((s) => (
              <button
                key={s.n}
                type="button"
                role="tab"
                aria-selected={onboardStep === s.n}
                className={`mp-onboard-step${onboardStep === s.n ? " is-on" : ""}${onboardStep > s.n ? " is-done" : ""}`}
                onClick={() => setOnboardStep(s.n)}
              >
                <span>{s.n}</span>
                {s.label}
              </button>
            ))}
          </div>

          {onboardStep === 1 ? (
            <form
              className="cafe-form-panel mp-onboard-panel"
              onSubmit={async (e) => {
                e.preventDefault();
                if (await saveKeys(e, { verify: true })) setOnboardStep(2);
              }}
            >
              <h3>1. Ключи площадки</h3>
              <p className="muted small">
                Вставьте ключ Ozon, WB и/или Яндекс Маркета. Перед продолжением ключи проверяются на площадке. Режим
                «Тестовый / Боевой» всегда в шапке сверху.
              </p>
              <div className="mp-env-pick" role="group" aria-label="Режим">
                <button
                  type="button"
                  className={`mp-env-card${isSandbox ? " is-active is-sandbox" : ""}`}
                  disabled={busy === "env"}
                  onClick={() => switchEnvironment("sandbox")}
                >
                  <span className="mp-env-card-title">Тестовый</span>
                  <span className="mp-env-card-text">Безопасно: запросы на площадки не уходят</span>
                  {isSandbox ? <span className="mp-env-card-badge">Сейчас</span> : null}
                </button>
                <button
                  type="button"
                  className={`mp-env-card${!isSandbox ? " is-active is-live" : ""}`}
                  disabled={busy === "env"}
                  onClick={() => switchEnvironment("prod")}
                >
                  <span className="mp-env-card-title">Боевой</span>
                  <span className="mp-env-card-text">Реальные выгрузки, цены и заказы</span>
                  {!isSandbox ? <span className="mp-env-card-badge">Сейчас</span> : null}
                </button>
              </div>
              <div className="cafe-form-grid">
                <label>
                  Ozon Client ID
                  <input value={keysForm.ozon_client_id} onChange={(e) => updateKeysForm({ ozon_client_id: e.target.value })} />
                </label>
                <label>
                  Ozon API Key
                  <input type="password" autoComplete="off" value={keysForm.ozon_api_key} onChange={(e) => updateKeysForm({ ozon_api_key: e.target.value })} />
                </label>
                <label>
                  Wildberries API Key
                  <input type="password" autoComplete="off" value={keysForm.wb_api_key} onChange={(e) => updateKeysForm({ wb_api_key: e.target.value })} />
                </label>
                <label>
                  Яндекс Маркет Api-Key
                  <input
                    type="password"
                    autoComplete="off"
                    value={keysForm.yandex_market_api_key}
                    onChange={(e) => updateKeysForm({ yandex_market_api_key: e.target.value })}
                  />
                </label>
                <label>
                  Яндекс Campaign ID
                  <input
                    value={keysForm.yandex_market_campaign_id}
                    onChange={(e) => updateKeysForm({ yandex_market_campaign_id: e.target.value })}
                  />
                </label>
              </div>
              <div className="mp-actions">
                <button type="submit" disabled={busy === "keys"}>
                  {busy === "keys" ? "Проверка…" : "Проверить и дальше"}
                </button>
              </div>
            </form>
          ) : null}

          {onboardStep === 2 ? (
            <div className="cafe-form-panel mp-onboard-panel">
              <h3>2. Фото для карточки</h3>
              <p className="muted small">
                Загрузите хотя бы одно фото. Через Яндекс Диск в карточку попадают публичные ссылки.
              </p>
              <div className="mp-actions">
                {settings?.has_yandex_disk ? (
                  <span className="muted small">Яндекс Диск подключён ✓</span>
                ) : (
                  <button type="button" disabled={busy === "disk" || !settings?.yandex_disk_oauth} onClick={connectYandexDisk}>
                    {busy === "disk" ? "Подключение…" : "Подключить Яндекс Диск"}
                  </button>
                )}
              </div>
              <div className="mp-media">
                <label className="mp-plus-btn">
                  + Фото
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    hidden
                    onChange={(e) => {
                      const files = [...(e.target.files || [])];
                      e.target.value = "";
                      if (files.length) uploadMedia(files);
                    }}
                  />
                </label>
                {(product.images || []).length ? (
                  <ul className="mp-media-list">
                    {(product.images || []).slice(0, 8).map((item, idx) => {
                      const src = typeof item === "string" ? item : item.previewUrl || item.url;
                      return (
                        <li key={idx}>
                          <img src={src} alt="" />
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="muted small">Пока нет фото. Нажмите «+ Фото».</p>
                )}
              </div>
              <div className="mp-actions">
                <button type="button" className="ghost-btn" onClick={() => setOnboardStep(1)}>
                  Назад
                </button>
                <button
                  type="button"
                  className="mp-btn mp-btn-primary"
                  onClick={() => {
                    setOnboardStep(3);
                    setTab("create");
                  }}
                >
                  Дальше к карточке
                </button>
              </div>
            </div>
          ) : null}

          {onboardStep === 3 ? (
            <div className="cafe-form-panel mp-onboard-panel">
              <h3>3. Первая карточка</h3>
              <p className="muted small">
                Откройте форму: артикул, название, категория, цена, фото с HTTPS, затем «Выгрузить» в боевом режиме.
                Онбординг закроется после успешного импорта, не sandbox и не pending.
              </p>
              <div className="mp-actions">
                <button type="button" className="ghost-btn" onClick={() => setOnboardStep(2)}>
                  Назад
                </button>
                <button
                  type="button"
                  className="mp-btn mp-btn-primary"
                  onClick={() => {
                    setTab("create");
                  }}
                >
                  Открыть форму создания
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {isSandbox ? (
        <div className="mp-mode-banner" role="status">
          <div>
            <strong>Тестовый режим</strong>
            <p>
              Запросы на площадки не уходят. Боевой — переключатель в шапке
              {canViewKeys ? "" : " (нужен доступ к ключам)"}.
            </p>
          </div>
          {canViewKeys ? (
            <button type="button" className="mp-btn mp-btn-primary" disabled={busy === "env"} onClick={() => switchEnvironment("prod")}>
              Включить боевой
            </button>
          ) : (
            <button type="button" className="mp-btn" onClick={() => goTab("manage")}>
              Открыть настройки
            </button>
          )}
        </div>
      ) : null}

      <div className="mp-page-head">
        <h3 className="mp-page-title">{tabLabel}</h3>
        {tab === "manage" ? (
          <p className="mp-page-sub">Ключи API, режим, цены, уведомления и склады</p>
        ) : tab === "today" ? (
          <p className="mp-page-sub">Дневной путь: что сделать прямо сейчас на {mpLabel}</p>
        ) : null}
      </div>

      {status ? <p className="status mp-status-line">{status}</p> : null}
      {alertCount > 0 ? (
        <div className={`mp-alerts-fold${alertsOpen ? " is-open" : ""}`} role="region" aria-label="Алерты">
          <button
            type="button"
            className="mp-alerts-fold-toggle"
            aria-expanded={alertsOpen}
            onClick={() => setAlertsOpen((v) => !v)}
          >
            <span className="mp-alerts-chevron" aria-hidden>
              {alertsOpen ? "▾" : "▸"}
            </span>
            <span className="mp-alerts-fold-copy">
              <strong>Нужно внимание · {alertCount}</strong>
              <em>{alertsPreview}</em>
            </span>
          </button>
          {alertsOpen ? (
            <ul className="mp-alerts-fold-list">
              {notifications.map((item) => (
                <li key={item.id} className={`mp-alerts-fold-item mp-sev-${item.severity || "info"}`}>
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.body}</p>
                  </div>
                  <button
                    type="button"
                    className="mp-btn"
                    onClick={() => {
                      setTab(item.tab);
                      setNotifOpen(false);
                    }}
                  >
                    {item.cta || "Открыть"}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {(tab === "create" || productSheetOpen) && (
        <>
          {productSheetOpen
            ? createPortal(
                <div className="mp-product-sheet-overlay" role="presentation" onClick={closeProductSheet} />,
                document.body,
              )
            : null}
          <div
            className={productSheetOpen ? "mp-product-sheet mp-product-sheet--open" : "mp-stack"}
            role={productSheetOpen ? "dialog" : undefined}
            aria-modal={productSheetOpen ? "true" : undefined}
            aria-label={productSheetOpen ? "Карточка товара" : undefined}
            onClick={productSheetOpen ? (e) => e.stopPropagation() : undefined}
          >
            {productSheetOpen ? (
              <div className="mp-product-sheet-head">
                <div>
                  <h3>Карточка · {product.offer_id || product.name || "товар"}</h3>
                </div>
                <div className="mp-product-sheet-head-actions">
                  <button
                    type="button"
                    className="ghost-btn"
                    onClick={() => {
                      setProductSheetOpen(false);
                      setTab("create");
                    }}
                  >
                    На вкладку
                  </button>
                  <button type="button" className="mp-lightbox-close" aria-label="Закрыть" onClick={closeProductSheet}>
                    ×
                  </button>
                </div>
              </div>
            ) : null}
          {mp === "yandex" ? (
            <div className="cafe-form-panel">
              <h3>Яндекс Маркет</h3>
              <p className="muted">
                Доступны ключи, проверка API, подтягивание каталога, заказы, цены/остатки и ярлыки. Выгрузка новых
                карточек на Маркет появится позже. Этикетки на товары из истории печатаются кнопкой «Этикетка».
              </p>
            </div>
          ) : null}
          <form className="cafe-form-panel" onSubmit={submitOne}>
            <h3>{editingHistoryId ? `Редактирование · ${product.offer_id || "—"}` : "Карточка товара"}</h3>
            <div className="cafe-form-grid">
              <label>
                Артикул
                <input value={product.offer_id} onChange={(e) => setProduct((p) => ({ ...p, offer_id: e.target.value }))} required />
              </label>
              <label>
                Название
                <input value={product.name} onChange={(e) => setProduct((p) => ({ ...p, name: e.target.value }))} required />
              </label>
              <label>
                Бренд
                <input value={product.brand} onChange={(e) => setProduct((p) => ({ ...p, brand: e.target.value }))} />
              </label>
              <label>
                Цена, ₽
                <input value={product.price} onChange={(e) => setProduct((p) => ({ ...p, price: e.target.value }))} />
              </label>
              <label>
                Остаток
                <input value={product.stock} onChange={(e) => setProduct((p) => ({ ...p, stock: e.target.value }))} />
              </label>
              <label>
                Штрихкод
                <div className="mp-inline-field">
                  <input value={product.barcode} onChange={(e) => setProduct((p) => ({ ...p, barcode: e.target.value }))} />
                  <button type="button" className="ghost-btn" disabled={busy === "barcode"} onClick={generateBarcode} title={mp === "ozon" && !product.product_id ? "Локальный EAN-13 для новой карточки" : "Сгенерировать на площадке"}>
                    {busy === "barcode" ? "…" : "Сгенерировать"}
                  </button>
                </div>
              </label>
              <div className="cafe-form-span2 mp-category-block">
                <div className="mp-media-head">
                  <h3>Категория и характеристики</h3>
                  <button type="button" className="ghost-btn" disabled={busy === "cats"} onClick={loadCategoryOptions}>
                    {busy === "cats" ? "Загрузка…" : "Загрузить с площадки"}
                  </button>
                </div>
                {mp === "wildberries" ? (
                  <label>
                    Предмет (subjectID)
                    <MarketplaceCategoryPicker
                      marketplace="wildberries"
                      value={product.category}
                      parents={wbParents}
                      subjects={categoryOptions}
                      parentId={wbParentId}
                      onParentChange={loadWbSubjectsForParent}
                      subjectsLoading={wbSubjectsLoading}
                      onChange={onWbCategoryPick}
                      placeholder="Выберите предмет"
                      disabled={!categoriesReady}
                    />
                  </label>
                ) : (
                  <label>
                    Категория и тип
                    <MarketplaceCategoryPicker
                      marketplace="ozon"
                      tree={ozonCategoryTree}
                      value={ozonCategoryValue}
                      onChange={onOzonCategoryPick}
                      placeholder="Выберите категорию"
                      disabled={!categoriesReady}
                    />
                  </label>
                )}
                {!categoriesReady ? (
                  <p className="muted small">
                    Нажмите «Загрузить с площадки» в боевом режиме. Категории подтянутся по уровням без зависания.
                  </p>
                ) : null}
                {attributesHint ? <p className="muted small">{attributesHint}</p> : null}
                {attributeFields.length ? (
                  <>
                    <div className="mp-visibility-card">
                      <div className="mp-visibility-head">
                        <strong>Видимость карточки</strong>
                        <span className={`mp-visibility-score ${visibility.percent >= 80 ? "is-good" : visibility.percent >= 50 ? "is-mid" : "is-low"}`}>
                          {visibility.percent}%
                        </span>
                      </div>
                      <div className="mp-visibility-track" aria-hidden="true">
                        <div className="mp-visibility-fill" style={{ width: `${visibility.percent}%` }} />
                      </div>
                      <p className="muted small">Заполните пункты ниже. Так рекомендует Ozon для поиска и конверсии.</p>
                      <ul className="mp-visibility-list">
                        {visibility.items.map((item) => (
                          <li key={item.id} className={item.done ? "is-done" : item.partial ? "is-partial" : ""}>
                            <span className="mp-visibility-mark">{item.done ? "✓" : item.partial ? "…" : "○"}</span>
                            <span>
                              <strong>{item.label}</strong>
                              <em>{item.hint}</em>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    {requiredAttrs.length ? (
                      <>
                        <h4 className="mp-attrs-title">Обязательные характеристики</h4>
                        <div className="mp-attrs-grid">
                          {requiredAttrs.map((field) => {
                            const value = product.characteristics?.[field.id] || "";
                            const dictOptions = attributeDictOptions[field.id] || [];
                            const inputType = mp === "wildberries" ? wbCharcInputType(field.charcType) : "text";
                            return (
                              <label key={field.id} className="mp-attr-required">
                                {field.name} *
                                {field.unit ? ` (${field.unit})` : ""}
                                {field.dictionaryId && dictOptions.length ? (
                                  <SearchableSelect
                                    value={value}
                                    options={dictOptions.map((opt) => ({ value: opt.id, label: opt.label }))}
                                    onChange={(next) => setCharacteristic(field.id, next)}
                                    placeholder="Выберите значение"
                                    searchPlaceholder={`Поиск: ${field.name}`}
                                  />
                                ) : (
                                  <input
                                    type={inputType}
                                    value={value}
                                    onChange={(e) => setCharacteristic(field.id, e.target.value)}
                                    placeholder="Обязательно"
                                  />
                                )}
                              </label>
                            );
                          })}
                        </div>
                      </>
                    ) : null}
                    {optionalAttrs.length ? (
                      <>
                        <h4 className="mp-attrs-title">Необязательные характеристики</h4>
                        <div className="mp-attrs-grid">
                          {optionalAttrs.map((field) => {
                            const value = product.characteristics?.[field.id] || "";
                            const dictOptions = attributeDictOptions[field.id] || [];
                            const inputType = mp === "wildberries" ? wbCharcInputType(field.charcType) : "text";
                            return (
                              <label key={field.id}>
                                {field.name}
                                {field.unit ? ` (${field.unit})` : ""}
                                {field.dictionaryId && dictOptions.length ? (
                                  <SearchableSelect
                                    value={value}
                                    options={dictOptions.map((opt) => ({ value: opt.id, label: opt.label }))}
                                    onChange={(next) => setCharacteristic(field.id, next)}
                                    placeholder="Необязательно"
                                    searchPlaceholder={`Поиск: ${field.name}`}
                                  />
                                ) : (
                                  <input
                                    type={inputType}
                                    value={value}
                                    onChange={(e) => setCharacteristic(field.id, e.target.value)}
                                    placeholder="Необязательно"
                                  />
                                )}
                              </label>
                            );
                          })}
                        </div>
                      </>
                    ) : null}
                  </>
                ) : null}
                {requiredAttributeCount ? (
                  <p className="muted small">Обязательных характеристик: {requiredAttributeCount}</p>
                ) : null}
                <div className="cafe-form-grid">
                  <label>
                    Категория (id вручную)
                    <input value={product.category} onChange={(e) => setProduct((p) => ({ ...p, category: e.target.value }))} />
                  </label>
                  {mp === "ozon" ? (
                    <label>
                      Тип (id вручную)
                      <input value={product.type} onChange={(e) => setProduct((p) => ({ ...p, type: e.target.value }))} />
                    </label>
                  ) : null}
                </div>
              </div>
              <label className="cafe-form-span2">
                Описание
                <textarea rows={4} value={product.description} onChange={(e) => setProduct((p) => ({ ...p, description: e.target.value }))} />
              </label>
              <div className="cafe-form-span2 mp-media">
                <div className="mp-media-head">
                  <h3>Медиа</h3>
                  <label className="mp-plus-btn" title="Загрузить фото (можно несколько)">
                    <PlusIcon />
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      hidden
                      onChange={(e) => {
                        uploadMedia(e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <p className="muted small">
                  Фото: {mediaCounts.photos} / {mediaLimits.photos}
                  {mediaLimits.videos ? ` · Видео: ${mediaCounts.videos} / ${mediaLimits.videos}` : ""}
                  {mp === "ozon"
                    ? " · На Ozon видео уходит в карточку отдельным блоком."
                    : " · На WB видео в API карточки не отправляется. Здесь только превью."}
                </p>
                {(product.images || []).length ? (
                  <ul className="mp-media-list">
                    {(product.images || []).map((item) => {
                      const url = item.url || item;
                      const src = mediaSrc(item);
                      const name = item.name || url;
                      const isVideo = isVideoMediaItem(item) || /\.webm($|\?)/i.test(src);
                      return (
                        <li key={url}>
                          {isVideo ? (
                            <video src={src} muted playsInline preload="metadata" onClick={() => setViewer({ url: src, name, isVideo: true })} />
                          ) : (
                            <img src={src} alt="" onClick={() => setViewer({ url: src, name, isVideo: false })} />
                          )}
                          <span title={name}>{name}</span>
                          <button type="button" className="mp-trash-btn" title="Убрать" aria-label="Убрать" onClick={() => removeImage(url)}>
                            <TrashIcon />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="muted small">Файлы ещё не загружены. Нажмите плюс, чтобы добавить фото.</p>
                )}
                <div className="mp-card-slide-box">
                  <h4>Свои шаблоны слайдов</h4>
                  <p className="muted small">
                    Редактор как в фоторедакторе: текст, фигуры, кисть, ластик, растягивание объектов. Сохраните
                    шаблон и сгенерируйте PNG поверх фото товара.
                  </p>
                  <div className="mp-card-slide-row">
                    <label>
                      Шаблон
                      <select
                        value={selectedCardDesignId}
                        onChange={(e) => setSelectedCardDesignId(e.target.value)}
                      >
                        {!cardDesigns.length ? <option value="">Нет сохранённых</option> : null}
                        {cardDesigns.map((d) => (
                          <option key={d.id} value={String(d.id)}>
                            {d.name} · {LAYOUT_OPTIONS.find((l) => l.id === d.layout)?.label || d.layout}
                          </option>
                        ))}
                      </select>
                    </label>
                    <p className="muted small mp-card-slide-hint">
                      {(() => {
                        const sel = cardDesigns.find((d) => String(d.id) === String(selectedCardDesignId));
                        if (!sel) return "Сначала создайте шаблон или добавьте стартовые.";
                        return LAYOUT_OPTIONS.find((l) => l.id === sel.layout)?.hint || "";
                      })()}
                    </p>
                    <button
                      type="button"
                      className="mp-btn mp-btn-primary"
                      disabled={busy === "slide" || (!selectedCardDesignId && !cardDesignEditorOpen)}
                      onClick={generateTemplateSlide}
                    >
                      {busy === "slide" ? `Собираем слайд${dots}` : "Сгенерировать слайд в медиа"}
                    </button>
                  </div>
                  <div className="mp-card-design-actions">
                    <button type="button" className="ghost-btn" disabled={busy === "card-design"} onClick={openNewCardDesign}>
                      Создать шаблон
                    </button>
                    <button
                      type="button"
                      className="ghost-btn"
                      disabled={!selectedCardDesignId || busy === "card-design"}
                      onClick={() => openEditCardDesign(selectedCardDesignId)}
                    >
                      Редактировать
                    </button>
                    <button
                      type="button"
                      className="ghost-btn"
                      disabled={busy === "card-design"}
                      onClick={seedCardDesigns}
                      title="Готовые макеты. Их можно сразу править"
                    >
                      {busy === "card-design" ? `Стартовые…${dots}` : "Стартовые шаблоны"}
                    </button>
                    <button
                      type="button"
                      className="ghost-btn"
                      disabled={!selectedCardDesignId || busy === "card-design"}
                      onClick={() => deleteCardDesign(selectedCardDesignId)}
                    >
                      Удалить
                    </button>
                  </div>
                  {cardDesignEditorOpen ? (
                    <div className="mp-card-design-editor">
                      <div className="mp-card-design-editor-head">
                        <strong>{cardDesignForm.id ? "Редактирование шаблона" : "Новый шаблон"}</strong>
                        <button type="button" className="ghost-btn" onClick={() => setCardDesignEditorOpen(false)}>
                          Закрыть
                        </button>
                      </div>
                      <div className="mp-card-design-grid mp-card-design-grid--compact">
                        <label>
                          Название шаблона
                          <input
                            value={cardDesignForm.name}
                            onChange={(e) => setCardDesignForm((f) => ({ ...f, name: e.target.value }))}
                            maxLength={180}
                          />
                        </label>
                        <label>
                          Стартовый макет
                          <select
                            value={cardDesignForm.layout}
                            onChange={(e) => setCardDesignForm((f) => ({ ...f, layout: e.target.value }))}
                          >
                            {LAYOUT_OPTIONS.map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <CardSlideCanvasEditor
                        key={`cs-ed-${cardDesignForm.id || "new"}-${cardDesignEditorOpen}`}
                        canvasJson={cardDesignForm.canvas}
                        layout={cardDesignForm.layout}
                        style={cardDesignForm.style}
                        productImageUrl={(() => {
                          const photos = (Array.isArray(product?.images) ? product.images : []).filter((x) => {
                            if (typeof x === "string") return true;
                            return x?.kind !== "video";
                          });
                          const first = photos[0];
                          if (!first) return "";
                          if (typeof first === "string") return first;
                          return first.previewUrl || first.url || first.public_url || "";
                        })()}
                        onChange={(canvas) => setCardDesignForm((f) => ({ ...f, canvas }))}
                      />
                      <div className="mp-card-design-save">
                        <button
                          type="button"
                          className="mp-btn mp-btn-primary"
                          disabled={busy === "card-design"}
                          onClick={saveCardDesignForm}
                        >
                          {busy === "card-design" ? `Сохраняем${dots}` : "Сохранить шаблон"}
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
            <div className="mp-actions">
              <button type="button" className="ghost-btn" disabled={!settings?.ai_enabled || busy === "ai"} onClick={generateDescription}>
                {settings?.ai_enabled
                  ? busy === "ai"
                    ? `Сгенерировать ИИ описание${dots}`
                    : "Сгенерировать ИИ описание"
                  : "ИИ выключен"}
              </button>
              <button
                type="button"
                className="ghost-btn"
                disabled={busy === "video" || (mp === "wildberries" && mediaCounts.videos >= mediaLimits.videos)}
                onClick={generateVideo}
                title={mp === "wildberries" ? "Превью в кабинете; на WB через cards/upload видео не уходит" : "Видео отправится на Ozon при выгрузке"}
              >
                {busy === "video"
                  ? `Сгенерировать видео карточки${dots}`
                  : mp === "ozon"
                    ? "Сгенерировать видео (Ozon)"
                    : "Сгенерировать превью-видео"}
              </button>
              <button type="submit" disabled={busy === "create"}>
                {busy === "create" ? "Выгрузка…" : editingHistoryId ? "Сохранить на площадке" : "Выгрузить"}
              </button>
              {!isBeginner ? (
                <>
                  <button type="button" className="mp-btn" disabled={!product.offer_id && !product.name} onClick={cloneProductToOtherMp}>
                    Клонировать на {mp === "ozon" ? "WB" : "Ozon"}
                  </button>
                  <button type="button" className="mp-btn" disabled={!product.name && !product.offer_id} onClick={saveCurrentAsTemplate}>
                    В шаблон
                  </button>
                </>
              ) : null}
              {editingHistoryId || productSheetOpen ? (
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => {
                    setProduct(emptyProduct());
                    setEditingHistoryId(null);
                    setAttributeFields([]);
                    setAttributeMirrors([]);
                    setAttributeDictOptions({});
                    setAttributesHint("");
                    setProductSheetOpen(false);
                  }}
                >
                  Отмена
                </button>
              ) : null}
            </div>
            {settings?.ai_enabled ? (
              <label className="field-label">
                Особенности для ИИ (через запятую)
                <input value={aiFeatures} onChange={(e) => setAiFeatures(e.target.value)} />
              </label>
            ) : null}
          </form>

          {!isBeginner ? (
          <div className="cafe-form-panel mp-panel mp-advanced-only">
            <div className="mp-media-head">
              <h3>Пакетная выгрузка</h3>
              <button type="button" className="mp-plus-btn" title="Добавить строку" onClick={() => setBatch((rows) => [...rows, emptyProduct()])}>
                <PlusIcon />
              </button>
            </div>
            <p className="muted small">Несколько артикулов сразу, без полного заполнения карточки.</p>
            {batch.map((row, i) => (
              <div key={i} className="mp-batch-row">
                <input placeholder="Артикул" value={row.offer_id} onChange={(e) => setBatch((rows) => rows.map((r, idx) => (idx === i ? { ...r, offer_id: e.target.value } : r)))} />
                <input placeholder="Название" value={row.name} onChange={(e) => setBatch((rows) => rows.map((r, idx) => (idx === i ? { ...r, name: e.target.value } : r)))} />
                <input placeholder="Цена" value={row.price} onChange={(e) => setBatch((rows) => rows.map((r, idx) => (idx === i ? { ...r, price: e.target.value } : r)))} />
              </div>
            ))}
            <div className="mp-actions">
              <button type="button" className="mp-btn mp-btn-primary" disabled={busy === "batch"} onClick={submitBatch}>
                Выгрузить пакет
              </button>
            </div>

            <div className="mp-csv-block">
              <h3>Импорт из CSV</h3>
              <p className="muted small">Колонки: offer_id, name, brand, price, stock, description (разделитель ; или ,).</p>
              <textarea
                className="mp-csv-area"
                rows={7}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={"offer_id,name,brand,price,stock,description\nSKU-1,Товар,Бренд,1290,10,Описание"}
              />
              <div className="mp-actions">
                <button type="button" className="mp-btn mp-btn-primary" disabled={busy === "csv"} onClick={submitCsv}>
                  Выгрузить CSV
                </button>
                <button type="button" className="mp-btn" disabled={!filteredHistory.length} onClick={exportHistoryCsv}>
                  Скачать историю
                </button>
              </div>
            </div>

            <div className="mp-templates-block">
              <h4>Шаблоны</h4>
              <p className="muted small">
                Шаблон подставляет бренд, цену, остаток и описание в форму слева. Артикул, категорию и фото
                добавьте сами. Новые шаблоны создаются в «Управление» или кнопкой «В шаблон» у формы создания.
              </p>
              {templates.length ? (
                <div className="mp-templates">
                  {templates.map((t) => (
                    <button key={t.id} type="button" className="mp-btn" onClick={() => applyTemplate(t)}>
                      {t.name}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="muted small">Пока нет шаблонов.</p>
              )}
            </div>
          </div>
          ) : (
            <p className="muted small mp-beginner-hint">
              Пакетная выгрузка, CSV и шаблоны доступны в режиме «Все функции».
            </p>
          )}
          </div>
        </>
      )}

      {tab === "products" && (
        <div className="cafe-form-panel mp-panel mp-products-panel">
          <div className="mp-toolbar">
            <input
              className="mp-toolbar-search"
              placeholder="Поиск: артикул, название, код площадки…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="mp-toolbar-actions">
              <button
                type="button"
                className="mp-btn mp-btn-icon"
                onClick={loadHistory}
                title="Обновить"
                aria-label="Обновить"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
                  <path
                    fill="currentColor"
                    d="M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 1 0 7.75 10h-2.1A6 6 0 1 1 12 6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"
                  />
                </svg>
              </button>
              <button type="button" className="mp-btn" disabled={busy === "catalog-sync"} onClick={syncCatalogFromMarketplace}>
                {busy === "catalog-sync" ? "Тянем…" : "Подтянуть с площадки"}
              </button>
              <button type="button" className="mp-btn" disabled={!filteredHistory.length} onClick={exportHistoryCsv}>
                CSV
              </button>
              <button type="button" className="mp-btn" disabled={busy === "export"} onClick={() => exportHistoryServer("xlsx")}>
                Excel
              </button>
              <button
                type="button"
                className="mp-btn mp-btn-primary"
                disabled={busy === "fetch-product" || !search.trim()}
                onClick={() => fetchProductForEdit(search.trim())}
              >
                Открыть по артикулу
              </button>
            </div>
          </div>

          <div className="mp-products-tools">
            <div className="mp-products-merge">
              {mp === "yandex" ? (
                <span className="muted small">Объединение вариантов для Яндекс Маркета пока не поддерживается.</span>
              ) : (
                <>
              <input
                className="mp-merge-name"
                placeholder={mp === "wildberries" ? "Имя группы (опц.)" : "Название модели для склейки"}
                value={mergeModelName}
                onChange={(e) => setMergeModelName(e.target.value)}
              />
              <button
                type="button"
                className="mp-btn mp-btn-primary"
                disabled={busy === "merge" || selectedProductIds.length < 2}
                onClick={() => mergeSelectedProducts({ ungroup: false })}
              >
                {busy === "merge" ? "Объединяем…" : `Объединить (${selectedProductIds.length})`}
              </button>
              <button
                type="button"
                className="mp-btn"
                disabled={busy === "ungroup" || !selectedProductIds.length}
                onClick={() => mergeSelectedProducts({ ungroup: true })}
              >
                Разъединить
              </button>
              <span className="muted small">
                {mp === "wildberries"
                  ? "WB: склейка вариантов (цвета) через imtID / moveNm"
                  : "Ozon: общее «Название модели» (8292) у выбранных SKU"}
              </span>
                </>
              )}
            </div>
            <div className="mp-products-hold">
              <button type="button" className="mp-btn" disabled={busy === "spp-plan"} onClick={() => runSppReprice({ apply: false })}>
                {busy === "spp-plan" ? "Считаем…" : "План удержания цен"}
              </button>
              <button
                type="button"
                className="mp-btn mp-btn-primary"
                disabled={busy === "spp-apply"}
                onClick={() => runSppReprice({ apply: true })}
              >
                {busy === "spp-apply" ? "Отправляем…" : "Удержать цены сейчас"}
              </button>
              <span className="muted small">
                {mp === "wildberries"
                  ? "WB: цель для покупателя с учётом скидки площадки. Авто ~каждые 10 мин."
                  : mp === "yandex"
                    ? "Яндекс: выставляет цену оффера под цель покупателя. Автоудержание пока только вручную."
                    : "Ozon: цель + мин. цена и запрет автоакций. Авто ~каждые 10 мин."}
              </span>
            </div>
          </div>

          <MpDualHScroll className="mp-table-wrap mp-table-wrap--products" depsKey={`${mp}-${filteredHistory.length}-${search}`}>
            <table className="mp-table mp-table-products">
              <thead>
                <tr>
                  <th className="mp-col-check">
                    <input
                      type="checkbox"
                      aria-label="Выбрать все"
                      checked={Boolean(filteredHistory.length) && filteredHistory.every((r) => selectedProductIds.includes(r.id))}
                      onChange={toggleSelectAllFiltered}
                    />
                  </th>
                  <th className="mp-col-thumb">Фото</th>
                  <th>Артикул</th>
                  <th>{mp === "wildberries" ? "Артикул WB" : mp === "yandex" ? "Shop SKU" : "Offer ID"}</th>
                  <th>{mp === "wildberries" ? "nmID" : mp === "yandex" ? "Market SKU" : "Код Ozon"}</th>
                  <th>Название</th>
                  <th>Цена</th>
                  <th>Удержание</th>
                  <th>Ост.</th>
                  <th>Статус</th>
                  {mp === "ozon" ? <th>Загрузка</th> : null}
                  <th className="mp-col-menu">Этикетка</th>
                </tr>
              </thead>
              <tbody>
                {groupedProductRows.map((entry) => {
                  const renderRow = (row, { nested = false } = {}) => {
                    const ids = marketplaceIdsFromRow(row);
                    const menuOpenRow = rowMenuId === row.id;
                    const thumb = productThumbUrl(row);
                    const hold = holdDraftFor(row);
                    const selected = selectedProductIds.includes(row.id);
                    return (
                      <tr
                        key={row.id}
                        className={`${selected ? "mp-row-selected" : ""} ${nested ? "mp-row-variant" : ""} mp-product-row`}
                        onClick={(e) => {
                          if (e.target.closest("input, button, a, label, .mp-hold-inline, .mp-kebab, .mp-product-thumb")) return;
                          openEditorFromHistory(row, { sheet: true });
                        }}
                      >
                        <td className="mp-col-check">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleProductSelect(row.id)}
                            aria-label={`Выбрать ${row.offer_id}`}
                          />
                        </td>
                        <td className="mp-col-thumb">
                          {thumb ? (
                            <button
                              type="button"
                              className="mp-product-thumb-btn"
                              title="Открыть фото"
                              onClick={(e) => {
                                e.stopPropagation();
                                setViewer({ url: thumb, name: row.product?.name || row.offer_id || "", isVideo: false });
                              }}
                            >
                              <img className="mp-product-thumb" src={thumb} alt="" loading="lazy" />
                            </button>
                          ) : (
                            <span className="mp-product-thumb mp-product-thumb--empty" aria-hidden />
                          )}
                        </td>
                        <td>{row.offer_id}</td>
                        <td>{formatMarketplaceId(ids.vendorCode)}</td>
                        <td>{formatMarketplaceId(mp === "wildberries" ? ids.nmId : ids.productId)}</td>
                        <td className="mp-cell-name" title={row.product?.name || ""}>
                          {row.product?.name || "—"}
                          {variantGroupKey(row) ? (
                            <span className="mp-variant-tag" title={variantGroupKey(row)}>
                              вариант
                            </span>
                          ) : null}
                        </td>
                        <td>{row.product?.price || "—"}</td>
                        <td className="mp-cell-hold">
                          <div className="mp-hold-inline">
                            <input
                              type="number"
                              min={0}
                              step="1"
                              className="mp-hold-input"
                              title="Целевая цена для покупателя"
                              value={hold.target_buyer_price}
                              onChange={(e) => updateHoldDraft(row, { target_buyer_price: e.target.value })}
                              placeholder="Цель ₽"
                            />
                            {mp === "wildberries" ? (
                              <input
                                type="number"
                                min={0}
                                max={99}
                                step="0.1"
                                className="mp-hold-input mp-hold-input--spp"
                                title="Скидка площадки, %"
                                value={hold.spp_percent}
                                onChange={(e) => updateHoldDraft(row, { spp_percent: e.target.value })}
                                placeholder="Скидка%"
                              />
                            ) : null}
                            <button
                              type="button"
                              className={`mp-hold-toggle ${hold.enabled ? "is-on" : ""}`}
                              title={hold.enabled ? "Выключить удержание" : "Включить удержание"}
                              disabled={busy === `price-hold-${row.id}` || busy === "price-hold"}
                              onClick={() => toggleHoldForRow(row)}
                            >
                              {hold.enabled ? "Вкл" : "Выкл"}
                            </button>
                          </div>
                        </td>
                        <td>{row.product?.stock ?? "—"}</td>
                        <td>
                          <span className={`mp-pill mp-pill--${String(row.status || "").slice(0, 12)}`}>
                            {productStatusLabel(row.status)}
                          </span>
                        </td>
                        {mp === "ozon" ? (
                          <td>
                            {importStatusLabel(row)}
                            {row.import_errors ? (
                              <span className="muted small" title={row.import_errors}>
                                {" "}
                                ⚠
                              </span>
                            ) : null}
                          </td>
                        ) : null}
                        <td className="mp-col-menu">
                          <div className="mp-row-quick">
                            <button
                              type="button"
                              className="mp-label-quick"
                              title="Быстрая печать этикетки на товар"
                              disabled={busy === "product-label"}
                              onClick={(e) => {
                                e.stopPropagation();
                                printProductLabel(row);
                              }}
                            >
                              {busy === "product-label" ? "…" : "Этикетка"}
                            </button>
                            <div className="mp-kebab">
                              <button
                                type="button"
                                className="mp-kebab-btn"
                                aria-label="Действия"
                                aria-expanded={menuOpenRow}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (menuOpenRow) {
                                    setRowMenuId(null);
                                    setRowMenuPos(null);
                                    return;
                                  }
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const menuH = 200;
                                  const openUp = rect.bottom + menuH > window.innerHeight - 8;
                                  setRowMenuPos({
                                    top: openUp ? Math.max(8, rect.top - menuH) : rect.bottom + 4,
                                    right: Math.max(8, window.innerWidth - rect.right),
                                  });
                                  setRowMenuId(row.id);
                                }}
                              >
                                ⋮
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    );
                  };

                  if (entry.type === "group") {
                    const collapsed = Boolean(collapsedGroups[entry.groupId]);
                    const head = entry.rows[0];
                    return (
                      <Fragment key={`g-${entry.groupId}`}>
                        <tr className="mp-group-head">
                          <td colSpan={mp === "ozon" ? 12 : 11}>
                            <button
                              type="button"
                              className="mp-group-toggle"
                              onClick={() =>
                                setCollapsedGroups((prev) => ({ ...prev, [entry.groupId]: !prev[entry.groupId] }))
                              }
                            >
                              {collapsed ? "▸" : "▾"} Группа · {entry.rows.length} вар. · {entry.groupId}
                            </button>
                          </td>
                        </tr>
                        {!collapsed ? entry.rows.map((row) => renderRow(row, { nested: true })) : renderRow(head, { nested: true })}
                      </Fragment>
                    );
                  }
                  return renderRow(entry.row);
                })}
              </tbody>
            </table>
            {!filteredHistory.length ? (
              <EmptyState title="Каталог пуст">
                <p className="muted">Создайте карточку товара или нажмите «Подтянуть с площадки».</p>
              </EmptyState>
            ) : null}
          </MpDualHScroll>
          {repricePlans.length ? (
            <div className="mp-reprice-plans">
              <h4>План удержания</h4>
              <ul className="mp-need-list">
                {repricePlans.slice(0, 12).map((p, idx) => (
                  <li key={`${p.offer_id || p.nm_id}-${idx}`}>
                    {p.offer_id || p.nm_id}: {p.old_price} → {p.new_price} ₽
                    {p.needs_change ? "" : " (без изменений)"}
                    <span className="muted small"> — {p.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {rowMenuId && rowMenuPos
            ? createPortal(
                <div
                  className="mp-kebab-menu mp-kebab-menu-fixed"
                  role="menu"
                  style={{ top: rowMenuPos.top, right: rowMenuPos.right }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {(() => {
                    const row = filteredHistory.find((h) => h.id === rowMenuId) || history.find((h) => h.id === rowMenuId);
                    if (!row) return null;
                    return (
                      <>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setRowMenuId(null);
                            setRowMenuPos(null);
                            openEditorFromHistory(row, { sheet: true });
                          }}
                        >
                          Редактировать
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setRowMenuId(null);
                            setRowMenuPos(null);
                            fillPriceStockFromHistory(row);
                          }}
                        >
                          Цены и остатки
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          disabled={busy === "product-label"}
                          onClick={() => {
                            setRowMenuId(null);
                            setRowMenuPos(null);
                            printProductLabel(row);
                          }}
                        >
                          Печать этикетки
                        </button>
                        {mp === "ozon" && row.import_task_id ? (
                          <button
                            type="button"
                            role="menuitem"
                            disabled={busy === "import-status"}
                            onClick={() => {
                              setRowMenuId(null);
                              setRowMenuPos(null);
                              checkImportStatus(row);
                            }}
                          >
                            Статус импорта
                          </button>
                        ) : null}
                        {mp === "yandex" ? null : (
                        <button
                          type="button"
                          role="menuitem"
                          className="mp-kebab-danger"
                          onClick={() => {
                            setRowMenuId(null);
                            setRowMenuPos(null);
                            deleteProduct(row);
                          }}
                        >
                          Удалить на площадке
                        </button>
                        )}
                      </>
                    );
                  })()}
                </div>,
                document.body,
              )
            : null}
        </div>
      )}

      {tab === "manage" && (
        <div className="mp-stack">
          <div className="cafe-form-panel">
            <h3>Что нужно для функций</h3>
            <ul className="mp-need-list">
              <li>
                <strong>Ozon / WB / Яндекс Маркет:</strong> ключи ниже. Реальные запросы только в режиме «Боевой».
              </li>
              <li>
                <strong>ИИ-описание:</strong> {settings?.ai_enabled ? `включено (${settings.ai_model || "OpenRouter"}).` : "выключено. На сервере задайте OPENROUTER_API_KEY."}
              </li>
              <li>
                <strong>Яндекс Диск:</strong>{" "}
                {settings?.has_yandex_disk
                  ? "подключён. В карточку уходят публичные URL с Диска."
                  : settings?.yandex_disk_oauth
                    ? "нажмите «Подключить Яндекс Диск»."
                    : "на сервере не заданы YANDEX_OAUTH_CLIENT_ID/SECRET."}
              </li>
              <li>
                <strong>Видео карточки:</strong> собирается в браузере из фото. На Ozon уходит в карточку. На WB только превью в кабинете, API cards/upload видео не принимает.
              </li>
            </ul>
          </div>
          {canViewKeys ? (
          <form className="cafe-form-panel" onSubmit={saveKeys}>
            <h3>Ключи площадок</h3>
            <p className="muted small">
              Режим (тестовый / боевой) переключается в шапке. Здесь — ключи API организации.
            </p>
            <div className="mp-env-pick" role="group" aria-label="Режим работы">
              <button
                type="button"
                className={`mp-env-card${isSandbox ? " is-active is-sandbox" : ""}`}
                disabled={busy === "env"}
                onClick={() => switchEnvironment("sandbox")}
              >
                <span className="mp-env-card-title">Тестовый режим</span>
                <span className="mp-env-card-text">Запросы на площадки не уходят — безопасно настраивать ключи и формы.</span>
                {isSandbox ? <span className="mp-env-card-badge">Сейчас</span> : null}
              </button>
              <button
                type="button"
                className={`mp-env-card${!isSandbox ? " is-active is-live" : ""}`}
                disabled={busy === "env"}
                onClick={() => switchEnvironment("prod")}
              >
                <span className="mp-env-card-title">Боевой режим</span>
                <span className="mp-env-card-text">Реальные выгрузки, цены и заказы. Включайте только осознанно.</span>
                {!isSandbox ? <span className="mp-env-card-badge">Сейчас</span> : null}
              </button>
            </div>
            <div className="cafe-form-grid">
              <label>
                Ozon Client ID
                <input value={keysForm.ozon_client_id} onChange={(e) => updateKeysForm({ ozon_client_id: e.target.value })} />
              </label>
              <label>
                Ozon API Key
                <input type="password" autoComplete="off" value={keysForm.ozon_api_key} onChange={(e) => updateKeysForm({ ozon_api_key: e.target.value })} />
              </label>
              <label>
                Wildberries API Key
                <input type="password" autoComplete="off" value={keysForm.wb_api_key} onChange={(e) => updateKeysForm({ wb_api_key: e.target.value })} />
              </label>
              <label>
                Яндекс Маркет Api-Key
                <input
                  type="password"
                  autoComplete="off"
                  value={keysForm.yandex_market_api_key}
                  onChange={(e) => updateKeysForm({ yandex_market_api_key: e.target.value })}
                  placeholder="ACMA:…"
                />
              </label>
              <label>
                Яндекс Маркет Campaign ID
                <input
                  value={keysForm.yandex_market_campaign_id}
                  onChange={(e) => updateKeysForm({ yandex_market_campaign_id: e.target.value })}
                  placeholder="из кабинета → API и модули"
                />
              </label>
              <div className="cafe-form-span2 mp-disk-row">
                <span>Яндекс Диск</span>
                <div className="mp-actions">
                  {settings?.has_yandex_disk ? (
                    <button type="button" className="ghost-btn" disabled={busy === "disk"} onClick={disconnectYandexDisk}>
                      Отключить Диск
                    </button>
                  ) : (
                    <button type="button" disabled={busy === "disk" || !settings?.yandex_disk_oauth} onClick={connectYandexDisk}>
                      {busy === "disk" ? "Подключение…" : "Подключить Яндекс Диск"}
                    </button>
                  )}
                </div>
              </div>
            </div>
            <button type="submit" disabled={busy === "keys"}>
              Сохранить ключи
            </button>
          </form>
          ) : (
            <div className="cafe-form-panel">
              <p className="muted">Ключи площадок скрыты. Нет права «видеть/менять ключи». Настраивает руководитель в «Сотрудники».</p>
            </div>
          )}

          <div className="cafe-form-panel">
            <h3>Контроль цены и алерты</h3>
            <p className="muted small">
              При выгрузке цен задаём нижний порог и (для Ozon) запрет автоакций. Настройки сохраняются вместе с ключами.
            </p>
            <div className="mp-price-control">
              <label className="mp-switch-row">
                <span className="mp-switch-text">
                  <strong>Защитить цену от автоскидок и акций</strong>
                  <em>Площадка не опустит цену ниже вашего минимума при автоакциях</em>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(keysForm.price_protect_enabled)}
                  onChange={(e) => updateKeysForm({ price_protect_enabled: e.target.checked })}
                />
              </label>
              <label className="mp-switch-row">
                <span className="mp-switch-text">
                  <strong>Ozon: не подключать товар к автоакциям при смене цены</strong>
                  <em>Площадка не будет сама втягивать товар в акции при обновлении цены</em>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(keysForm.ozon_disable_auto_actions)}
                  onChange={(e) => updateKeysForm({ ozon_disable_auto_actions: e.target.checked })}
                />
              </label>
              <div className="cafe-form-grid">
                <label>
                  Макс. снижение цены, %
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={keysForm.price_min_floor_percent}
                    onChange={(e) => updateKeysForm({ price_min_floor_percent: e.target.value })}
                    disabled={!keysForm.price_protect_enabled}
                  />
                  <span className="muted small">
                    Пример: цена 1000 ₽ и 10% → минимум 900 ₽. Ниже Ozon не опустит через акции.
                  </span>
                </label>
                <label>
                  Порог низкого остатка, шт.
                  <input
                    type="number"
                    min={0}
                    value={keysForm.low_stock_threshold}
                    onChange={(e) => updateKeysForm({ low_stock_threshold: e.target.value })}
                  />
                  <span className="muted small">Алерт, если в истории остаток ≤ этого числа.</span>
                </label>
              </div>
            </div>
            <label className="mp-switch-row">
              <span className="mp-switch-text">
                <strong>Удержание цены покупателя (авто, каждые ~10 мин)</strong>
                <em>
                  Пока включено — раз в ~10 минут сверяем цены на площадке и подкручиваем вашу цену, чтобы покупатель видел нужную сумму после скидок.
                  Если что-то сломается — запись в «Логи» и письмо на почту поддержки. Правила — во вкладке «Товары».
                </em>
              </span>
              <input
                type="checkbox"
                checked={Boolean(keysForm.spp_reprice_enabled)}
                onChange={(e) => updateKeysForm({ spp_reprice_enabled: e.target.checked })}
              />
            </label>
            <p className="muted small">
              Активных правил удержания: {(keysForm.spp_rules || []).filter((r) => r.enabled !== false && Number(r.target_buyer_price) > 0).length}
            </p>
            <button type="button" className="mp-btn" disabled={busy === "keys"} onClick={saveKeys}>
              Сохранить контроль цены
            </button>
            {alerts ? (
              <div className="mp-alerts-detail">
                <h4>Сейчас</h4>
                <ul className="mp-need-list">
                  <li>
                    Низкий остаток (≤ {alerts.low_stock_threshold}): {alerts.counts?.low_stock || 0}
                    {alerts.low_stock?.slice(0, 5).map((x) => (
                      <span key={x.id} className="muted small">
                        {" "}
                        · {x.offer_id} ({x.stock})
                      </span>
                    ))}
                    {(alerts.counts?.low_stock || 0) > 0 ? (
                      <p className="muted small">Что делать: пополните остаток во вкладке Управление → цены/остатки или на складе площадки.</p>
                    ) : null}
                  </li>
                  <li>
                    Failed-импорт: {alerts.counts?.failed_imports || 0}
                    {alerts.failed_imports?.slice(0, 3).map((x) => (
                      <span key={x.id} className="muted small">
                        {" "}
                        · {x.offer_id}
                      </span>
                    ))}
                    {(alerts.counts?.failed_imports || 0) > 0 ? (
                      <p className="muted small">
                        Что делать: откройте товар в «Товарах» → статус импорта / ошибка, исправьте атрибуты или фото и выгрузите снова.
                      </p>
                    ) : null}
                  </li>
                  <li>
                    Ошибки в логах: {alerts.counts?.log_errors || 0}
                    {(alerts.log_errors || []).slice(0, 3).map((x) => (
                      <div key={x.id} className="mp-alert-log-hint">
                        <code>{x.status_code || "—"}</code> {x.hint || x.error}
                      </div>
                    ))}
                    {(alerts.counts?.log_errors || 0) > 0 ? (
                      <p className="muted small">
                        Только актуальные сбои: если запрос уже прошёл успешно, алерт пропадёт после «Обновить».
                        История остаётся во вкладке «Логи». При 401/403 проверьте ключи во вкладке «Ключи».
                      </p>
                    ) : null}
                  </li>
                </ul>
                <div className="mp-actions">
                  <button type="button" className="ghost-btn" onClick={() => withBusy("alerts", loadAlerts)}>
                    Обновить алерты
                  </button>
                  <button
                    type="button"
                    className="mp-btn"
                    onClick={() => {
                      setTab("logs");
                      setMenuOpen(false);
                    }}
                  >
                    Открыть логи
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          {canViewKeys ? (
            <div className="cafe-form-panel">
              <h3>Уведомления Telegram / push</h3>
              <p className="muted small">
                Telegram: тот же чат организации, что в разделе «Организация → Уведомления и мессенджеры»
                {settings?.telegram_ready
                  ? " (подключён)."
                  : " Пока не подключён. Откройте Организацию, включите Telegram и привяжите чат."}{" "}
                Push уходит на устройства с приложением.
              </p>
              <div className="mp-price-control">
                <label className="mp-switch-row">
                  <span className="mp-switch-text">
                    <strong>Telegram</strong>
                    <em>Сообщения в org-чат бота</em>
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(keysForm.notify_telegram)}
                    onChange={(e) => updateKeysForm({ notify_telegram: e.target.checked })}
                  />
                </label>
                <label className="mp-switch-row">
                  <span className="mp-switch-text">
                    <strong>Push / in-app</strong>
                    <em>Владелец и сотрудники с правами маркетплейсов</em>
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(keysForm.notify_push)}
                    onChange={(e) => updateKeysForm({ notify_push: e.target.checked })}
                  />
                </label>
                <label className="mp-switch-row">
                  <span className="mp-switch-text">
                    <strong>Новые заказы</strong>
                    <em>Опрос площадки раз в ~10 мин</em>
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(keysForm.notify_on_new_orders)}
                    onChange={(e) => updateKeysForm({ notify_on_new_orders: e.target.checked })}
                  />
                </label>
                <label className="mp-switch-row">
                  <span className="mp-switch-text">
                    <strong>Ошибки синка</strong>
                    <em>Failed-импорт и сбои фоновых задач</em>
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(keysForm.notify_on_sync_errors)}
                    onChange={(e) => updateKeysForm({ notify_on_sync_errors: e.target.checked })}
                  />
                </label>
              </div>
              <button type="button" className="mp-btn" disabled={busy === "keys"} onClick={saveKeys}>
                Сохранить уведомления
              </button>
            </div>
          ) : null}

          <div className="cafe-form-panel">
            <h3>Что сломалось за сутки</h3>
            <p className="muted small">Сводка failed-импортов и ошибок API за последние 24 часа. Фоновые задачи с retry и dedup-блокировкой.</p>
            <div className="mp-actions">
              <button type="button" className="mp-btn" disabled={busy === "ops"} onClick={loadOpsSummaryClick}>
                {busy === "ops" ? "Загрузка…" : "Обновить сводку"}
              </button>
            </div>
            {opsSummary ? (
              <ul className="mp-need-list">
                <li>Pending-импортов сейчас: {opsSummary.counts?.pending_imports || 0}</li>
                <li>Failed за {opsSummary.hours} ч: {opsSummary.counts?.failed_imports || 0}</li>
                <li>Ошибок в логах за {opsSummary.hours} ч: {opsSummary.counts?.log_errors || 0}</li>
                {(opsSummary.log_errors || []).slice(0, 5).map((x) => (
                  <li key={x.id} className="muted small">
                    <code>{x.status_code || "—"}</code> {x.hint || x.error}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small">Нажмите «Обновить сводку».</p>
            )}
          </div>

          <div className="cafe-form-panel">
            <h3>Статусы выгрузки и внешний сигнал</h3>
            <div className="mp-help-cards">
              <div className="mp-help-card">
                <strong>Что делает «Обновить статусы выгрузки»</strong>
                <p>
                  После выгрузки на Ozon карточка сначала в статусе «ожидает». Кнопка (и автозадача каждые 15 мин)
                  спрашивает у Ozon, уже готово или ошибка, и обновляет список в «Товарах». Для Яндекс Маркета
                  каталог подтягивается кнопкой «Подтянуть с площадки», эта кнопка статусы YM не обновляет.
                </p>
              </div>
              <div className="mp-help-card">
                <strong>Зачем webhook</strong>
                <p>
                  Это ссылка для вашего скрипта/сервиса: по секрету можно запустить ту же синхронизацию снаружи
                  (например из n8n или cron), без входа в кабинет.
                </p>
              </div>
            </div>
            <p className="muted small">
              {settings?.last_sync_at
                ? `Последний запуск: ${String(settings.last_sync_at).slice(0, 19).replace("T", " ")}.`
                : "Ещё не запускалась."}
            </p>
            <div className="mp-actions">
              <button type="button" className="mp-btn mp-btn-primary" disabled={busy === "sync"} onClick={runSync}>
                {busy === "sync" ? "Обновляем…" : "Обновить статусы выгрузки"}
              </button>
              <button type="button" className="mp-btn" disabled={busy === "webhook"} onClick={rotateWebhookSecret}>
                {settings?.has_webhook_secret ? "Обновить секрет webhook" : "Создать секрет webhook"}
              </button>
            </div>
            {settings?.webhook_url ? (
              <p className="muted small">
                Адрес: <code>{settings.webhook_url}</code>
              </p>
            ) : null}
            {webhookSecretOnce ? (
              <p className="status">
                Секрет (покажите один раз, скопируйте): <code>{webhookSecretOnce}</code>
              </p>
            ) : null}
          </div>

          <div className="cafe-form-panel">
            <h3>Цены, остатки, склады</h3>
            <div className="cafe-form-grid">
              <label>
                Ваш артикул
                <input value={priceStock.offer_id} onChange={(e) => setPriceStock((p) => ({ ...p, offer_id: e.target.value }))} />
              </label>
              {mp === "wildberries" ? (
                <label>
                  Код товара на WB
                  <input value={priceStock.nm_id} onChange={(e) => setPriceStock((p) => ({ ...p, nm_id: e.target.value }))} />
                </label>
              ) : null}
              <label>
                Цена
                <input value={priceStock.price} onChange={(e) => setPriceStock((p) => ({ ...p, price: e.target.value }))} />
              </label>
              <label>
                Остаток
                <input value={priceStock.stock} onChange={(e) => setPriceStock((p) => ({ ...p, stock: e.target.value }))} />
              </label>
              <label>
                Склад для остатков
                {warehouseOptions.length ? (
                  <select value={warehouseId} onChange={(e) => selectWarehouse(e.target.value)}>
                    <option value="">Выберите склад</option>
                    {warehouseOptions.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                        {w.is_rfbs ? " · rFBS" : ""} ({w.id})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={warehouseId}
                    onChange={(e) => selectWarehouse(e.target.value)}
                    placeholder="Нажмите «Загрузить склады»"
                  />
                )}
              </label>
            </div>
            <div className="mp-actions">
              <button type="button" className="mp-btn mp-btn-primary" disabled={busy === "prices"} onClick={applyPricesStocks}>
                Обновить одну строку
              </button>
              <button type="button" className="mp-btn" disabled={busy === "wh"} onClick={loadWarehouses}>
                Загрузить склады
              </button>
              <button type="button" className="mp-btn" disabled={busy === "cats"} onClick={loadCategories}>
                Загрузить категории
              </button>
              {mp === "wildberries" ? (
                <button
                  type="button"
                  className="mp-btn"
                  onClick={() => {
                    setTab("supplies");
                    setMenuOpen(false);
                  }}
                >
                  К поставкам WB
                </button>
              ) : null}
            </div>

            <h4>Массовое обновление (таблица)</h4>
            <p className="muted small">
              Для остатков нужен ID склада. Можно подставить из истории или вставить CSV с колонками offer_id,price,stock
              {mp === "wildberries" ? ", nm_id" : ", product_id"}.
            </p>
            <div className="mp-table-wrap">
              <table className="mp-table mp-bulk-table">
                <thead>
                  <tr>
                    <th>Артикул</th>
                    {mp === "wildberries" ? <th>nmID</th> : <th>product_id</th>}
                    <th>Цена</th>
                    <th>Остаток</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {bulkRows.map((row, idx) => (
                    <tr key={idx}>
                      <td>
                        <input
                          value={row.offer_id}
                          onChange={(e) =>
                            setBulkRows((rows) => rows.map((r, i) => (i === idx ? { ...r, offer_id: e.target.value } : r)))
                          }
                        />
                      </td>
                      <td>
                        <input
                          value={mp === "wildberries" ? row.nm_id : row.product_id}
                          onChange={(e) =>
                            setBulkRows((rows) =>
                              rows.map((r, i) =>
                                i === idx
                                  ? mp === "wildberries"
                                    ? { ...r, nm_id: e.target.value }
                                    : { ...r, product_id: e.target.value }
                                  : r,
                              ),
                            )
                          }
                        />
                      </td>
                      <td>
                        <input
                          value={row.price}
                          onChange={(e) =>
                            setBulkRows((rows) => rows.map((r, i) => (i === idx ? { ...r, price: e.target.value } : r)))
                          }
                        />
                      </td>
                      <td>
                        <input
                          value={row.stock}
                          onChange={(e) =>
                            setBulkRows((rows) => rows.map((r, i) => (i === idx ? { ...r, stock: e.target.value } : r)))
                          }
                        />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="ghost-btn"
                          onClick={() => setBulkRows((rows) => rows.filter((_, i) => i !== idx))}
                          aria-label="Удалить строку"
                        >
                          ×
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mp-actions">
              <button type="button" className="ghost-btn" onClick={() => setBulkRows((rows) => [...rows, emptyBulkRow()])}>
                + Строка
              </button>
              <button type="button" className="ghost-btn" onClick={fillBulkFromHistory}>
                Из истории
              </button>
              <button type="button" disabled={busy === "bulk-prices"} onClick={applyBulkPricesStocks}>
                {busy === "bulk-prices" ? "Отправка…" : "Отправить все"}
              </button>
            </div>
            <div className="mp-csv-block">
              <h4>CSV</h4>
              <p className="muted small">Вставьте таблицу целиком. Колонки: offer_id, price, stock (или ;).</p>
              <textarea
                className="mp-csv-area"
                rows={5}
                value={bulkCsv}
                onChange={(e) => setBulkCsv(e.target.value)}
                placeholder={"offer_id,price,stock\nSKU-1,1290,10\nSKU-2,990,5"}
              />
              <button type="button" className="mp-btn" onClick={importBulkCsv}>
                Загрузить CSV в таблицу
              </button>
            </div>

            <div className="mp-templates-block">
              <h4>Шаблоны карточек</h4>
              <p className="muted small">
                Шаблон это заготовка бренда, цены, остатка и текста описания. Примените его в «Создать товар», затем
                допишите артикул, категорию и фото. Можно сохранить текущую карточку как шаблон кнопкой ниже формы
                создания.
              </p>
              <form onSubmit={saveTemplate}>
                <div className="cafe-form-grid">
                  <label>
                    Название шаблона
                    <input value={templateForm.name} onChange={(e) => setTemplateForm((p) => ({ ...p, name: e.target.value }))} required />
                  </label>
                  <label>
                    Бренд
                    <input value={templateForm.brand} onChange={(e) => setTemplateForm((p) => ({ ...p, brand: e.target.value }))} />
                  </label>
                  <label>
                    Цена
                    <input value={templateForm.price} onChange={(e) => setTemplateForm((p) => ({ ...p, price: e.target.value }))} />
                  </label>
                  <label>
                    Остаток
                    <input value={templateForm.stock} onChange={(e) => setTemplateForm((p) => ({ ...p, stock: e.target.value }))} />
                  </label>
                  <label className="cafe-form-span2">
                    Текст описания
                    <textarea rows={3} value={templateForm.description_text} onChange={(e) => setTemplateForm((p) => ({ ...p, description_text: e.target.value }))} />
                  </label>
                </div>
                <button type="submit" className="mp-btn mp-btn-primary">
                  Сохранить шаблон
                </button>
              </form>
              {templates.map((t) => (
                <div key={t.id} className="mp-tpl-row">
                  <span>
                    {t.name} · {t.marketplace}
                  </span>
                  <div className="mp-actions">
                    <button type="button" className="mp-btn" onClick={() => applyTemplate(t)}>
                      Применить
                    </button>
                    <button type="button" className="ghost-btn" onClick={() => deleteTemplate(t.id)}>
                      Удалить
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {(tab === "orders" || tab === "today") && (
        <div className="cafe-form-panel mp-panel">
          {tab === "today" ? (
            <div className="mp-today-intro">
              <h3>Дневной путь</h3>
              <ol className="mp-today-steps">
                {mp === "ozon" ? (
                  <>
                    <li>
                      <strong>Заказы.</strong> Загрузите FBS-отправления
                    </li>
                    <li>
                      <strong>Сборка.</strong> Нажмите «Собрать», затем через около 1 мин
                    </li>
                    <li>
                      <strong>Этикетки.</strong> Печать PDF на отправление
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <strong>Поставка.</strong> Создайте или выберите ниже
                    </li>
                    <li>
                      <strong>Заказы.</strong> «В поставку» по сборочным заданиям
                    </li>
                    <li>
                      <strong>Отгрузка.</strong> «В доставку» у поставки
                    </li>
                  </>
                )}
              </ol>
            </div>
          ) : null}
          {tab === "today" && mp === "wildberries" ? (
            <div className="mp-today-supplies">
              <h4>Поставки WB</h4>
              <div className="mp-warehouse-bar">
                <label>
                  Новая поставка
                  <input
                    value={supplyName}
                    onChange={(e) => setSupplyName(e.target.value)}
                    placeholder={`Поставка ${new Date().toLocaleDateString("ru-RU")}`}
                  />
                </label>
                <button type="button" className="mp-btn mp-btn-primary" disabled={busy === "supply-create"} onClick={createSupply}>
                  {busy === "supply-create" ? "…" : "Создать"}
                </button>
                <button type="button" className="mp-btn" disabled={busy === "supplies"} onClick={loadSupplies}>
                  Обновить
                </button>
              </div>
              {supplyRows.filter((s) => !s.done).length ? (
                <ul className="mp-today-supply-list">
                  {supplyRows
                    .filter((s) => !s.done)
                    .slice(0, 6)
                    .map((row) => (
                      <li key={row.key}>
                        <button
                          type="button"
                          className={`mp-btn${selectedSupplyId === row.id ? " mp-btn-primary" : ""}`}
                          onClick={() => setSelectedSupplyId(row.id)}
                        >
                          {row.name || row.id}
                        </button>
                        <button type="button" className="mp-btn" disabled={busy === "supply-deliver"} onClick={() => deliverSupply(row.id)}>
                          В доставку
                        </button>
                      </li>
                    ))}
                </ul>
              ) : (
                <p className="muted small">Открытых поставок нет. Создайте первую.</p>
              )}
            </div>
          ) : null}
          <div className="mp-warehouse-bar">
            <label>
              Склад
              {warehouseOptions.length ? (
                <select value={warehouseId} onChange={(e) => selectWarehouse(e.target.value)}>
                  <option value="">Все / не выбран</option>
                  {warehouseOptions.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.id})
                    </option>
                  ))}
                </select>
              ) : (
                <input value={warehouseId} onChange={(e) => selectWarehouse(e.target.value)} placeholder="ID склада" />
              )}
            </label>
            <button type="button" className="mp-btn" disabled={busy === "wh"} onClick={loadWarehouses}>
              {busy === "wh" ? "…" : "Склады"}
            </button>
            {mp === "wildberries" ? (
              <label>
                Поставка для заказов
                <select value={selectedSupplyId} onChange={(e) => setSelectedSupplyId(e.target.value)}>
                  <option value="">Не выбрана</option>
                  {supplyRows
                    .filter((s) => !s.done)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.id})
                      </option>
                    ))}
                </select>
              </label>
            ) : null}
          </div>
          <div className="mp-actions">
            <button type="button" className="mp-btn mp-btn-primary" disabled={busy === "orders"} onClick={loadOrders}>
              Загрузить заказы
            </button>
            {!isBeginner ? (
              <button type="button" className="mp-btn" disabled={!orderRows.length} onClick={exportOrdersCsv}>
                Экспорт CSV
              </button>
            ) : null}
            {mp === "wildberries" && !isBeginner ? (
              <button type="button" className="mp-btn" disabled={busy === "supplies"} onClick={loadSupplies}>
                Обновить поставки
              </button>
            ) : null}
          </div>
          {mp === "ozon" ? (
            <div className="mp-actions">
              <label className="mp-inline-filter">
                Статус FBS
                <select value={orderStatusFilter} onChange={(e) => setOrderStatusFilter(e.target.value)}>
                  <option value="">Все за 14 дней</option>
                  <option value="awaiting_packaging">Ожидает сборки</option>
                  <option value="awaiting_deliver">Ожидает отгрузки</option>
                  <option value="delivering">Доставляется</option>
                  <option value="delivered">Доставлен</option>
                  <option value="cancelled">Отменён</option>
                </select>
              </label>
              <button type="button" className="mp-btn" disabled={busy === "orders"} onClick={loadOrders}>
                Применить фильтр
              </button>
            </div>
          ) : null}
          <p className="muted small">
            {mp === "ozon"
              ? "FBS: «Собрать» → через ~1 мин «Этикетка». Склад фильтрует список отправлений."
              : mp === "yandex"
                ? "Яндекс Маркет: загрузите заказы и печатайте ярлыки. Нужны Api-Key и Campaign ID во вкладке «Ключи»."
                : "WB FBS: «Этикетка» для сборочных заданий confirm/complete. Поставки во вкладке «Поставки»."}
          </p>
          <div className="mp-table-wrap">
            <table className="mp-table">
              <thead>
                <tr>
                  <th>Номер</th>
                  <th>Статус</th>
                  <th>Дата</th>
                  <th>Артикул / SKU</th>
                  <th>Цена</th>
                  {mp === "ozon" || mp === "yandex" ? <th>Товары</th> : null}
                  <th />
                </tr>
              </thead>
              <tbody>
                {orderRows.map((row) => (
                  <tr key={row.key}>
                    <td>{row.number}</td>
                    <td>
                      <span className={`mp-status mp-status--${String(row.status || "").replace(/[^a-z0-9_-]/gi, "")}`}>
                        {row.status_label || row.status}
                      </span>
                    </td>
                    <td>{row.date ? String(row.date).slice(0, 19).replace("T", " ") : "—"}</td>
                    <td>{row.sku || "—"}</td>
                    <td>{row.price || "—"}</td>
                    {mp === "ozon" || mp === "yandex" ? <td>{row.title || "—"}</td> : null}
                    <td className="mp-row-actions">
                      {mp === "ozon" ? (
                        <>
                          <button
                            type="button"
                            className="mp-btn"
                            disabled={busy === "order-ship" || row.status === "cancelled"}
                            onClick={() => shipOrder(row)}
                          >
                            Собрать
                          </button>
                          <button type="button" className="mp-btn" disabled={busy === "order-label"} onClick={() => printOrderLabel(row)}>
                            {busy === "order-label" ? "…" : "Этикетка"}
                          </button>
                        </>
                      ) : mp === "wildberries" ? (
                        <>
                          <button type="button" className="mp-btn" disabled={busy === "order-label"} onClick={() => printOrderLabel(row)}>
                            {busy === "order-label" ? "…" : "Этикетка"}
                          </button>
                          <button
                            type="button"
                            className="mp-btn"
                            disabled={busy === "supply-add" || !selectedSupplyId}
                            onClick={() => addOrderToSupply(row)}
                          >
                            В поставку
                          </button>
                        </>
                      ) : (
                        <button type="button" className="mp-btn" disabled={busy === "order-label"} onClick={() => printOrderLabel(row)}>
                          {busy === "order-label" ? "…" : "Этикетка"}
                        </button>
                      )}
                      <button
                        type="button"
                        className="ghost-btn"
                        disabled={busy === "order-chat"}
                        onClick={() => linkOrderToChat(row)}
                        title="Сохранить заказ в чат Вместе"
                      >
                        В чат
                      </button>
                      <button
                        type="button"
                        className="mp-btn"
                        disabled={busy === "order-cancel" || String(row.status).includes("cancel")}
                        onClick={() => cancelOrder(row)}
                      >
                        Отменить
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!orderRows.length ? <p className="muted">Заказов пока нет. Нажмите «Загрузить заказы».</p> : null}
          </div>
        </div>
      )}

      {tab === "supplies" && (
        <div className="cafe-form-panel mp-panel">
          {mp !== "wildberries" ? (
            <p className="muted">
              Поставки FBS, создание и закрытие, только для Wildberries. На Ozon используйте сборку и этикетки во вкладке «Заказы».
              Склады Ozon нужны для обновления остатков. Настройте ключи во вкладке «Ключи».
            </p>
          ) : (
            <>
              <h3>Поставки WB (FBS)</h3>
              <p className="muted small">
                Создайте поставку → во вкладке «Заказы» добавьте сборочные задания → «В доставку». Это закрывает поставку
                (аналог FBO-сборки на стороне продавца для FBS).
              </p>
              <div className="mp-warehouse-bar">
                <label>
                  Название новой поставки
                  <input
                    value={supplyName}
                    onChange={(e) => setSupplyName(e.target.value)}
                    placeholder={`Поставка ${new Date().toLocaleDateString("ru-RU")}`}
                  />
                </label>
                <button type="button" className="mp-btn mp-btn-primary" disabled={busy === "supply-create"} onClick={createSupply}>
                  {busy === "supply-create" ? "…" : "Создать"}
                </button>
                <button type="button" className="mp-btn" disabled={busy === "supplies"} onClick={loadSupplies}>
                  Обновить список
                </button>
              </div>
              <div className="mp-table-wrap">
                <table className="mp-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Название</th>
                      <th>Статус</th>
                      <th>Создана</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {supplyRows.map((row) => (
                      <tr key={row.key} className={selectedSupplyId === row.id ? "mp-row-selected" : ""}>
                        <td>
                          <button type="button" className="ghost-btn" onClick={() => setSelectedSupplyId(row.id)}>
                            {row.id}
                          </button>
                        </td>
                        <td>{row.name}</td>
                        <td>{row.done ? "Закрыта / в доставке" : "Открыта"}</td>
                        <td>{row.createdAt ? String(row.createdAt).slice(0, 19).replace("T", " ") : "—"}</td>
                        <td className="mp-row-actions">
                          {!row.done ? (
                            <button
                              type="button"
                              className="mp-btn mp-btn-primary"
                              disabled={busy === "supply-deliver"}
                              onClick={() => deliverSupply(row.id)}
                            >
                              В доставку
                            </button>
                          ) : null}
                          {!row.done ? (
                            <button type="button" className="mp-btn" disabled={busy === "supply-delete"} onClick={() => deleteSupply(row.id)}>
                              Удалить
                            </button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!supplyRows.length ? <p className="muted">Поставок нет. Создайте первую или нажмите «Обновить список».</p> : null}
              </div>
              {selectedSupplyId ? <p className="muted small">Выбрана для заказов: {selectedSupplyId}</p> : null}
            </>
          )}
        </div>
      )}

      {tab === "analytics" && (
        <MarketplaceAnalyticsPanel
          mp={mp}
          mpCall={mpCall}
          withBusy={withBusy}
          busy={busy}
          settings={settings}
          authFetch={authFetch}
          API_URL={API_URL}
          history={history}
          onStatus={setStatus}
          onSettingsSaved={setSettings}
        />
      )}

      {tab === "finance" && (
        <div>
          <div className="mp-actions">
            <button type="button" disabled={busy === "finance"} onClick={loadFinance}>
              {mp === "ozon" ? "Финансы и акции Ozon" : "Финансовый срез WB (30 дн.)"}
            </button>
          </div>
          {financeRows.length ? (
            <div className="mp-table-wrap">
              <h4>Операции</h4>
              <table className="mp-table">
                <thead>
                  <tr>
                    <th>Дата</th>
                    <th>Тип</th>
                    <th>Сумма</th>
                    <th>Описание</th>
                  </tr>
                </thead>
                <tbody>
                  {financeRows.map((row, i) => (
                    <tr key={row.operation_id || row.id || i}>
                      <td>{String(row.operation_date || row.date || "—").slice(0, 19)}</td>
                      <td>{row.operation_type || row.type || "—"}</td>
                      <td>{row.amount ?? row.accruals_for_sale ?? "—"}</td>
                      <td>{row.operation_type_name || row.name || row.posting?.posting_number || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {actionRows.length ? (
            <div className="mp-table-wrap">
              <h4>{mp === "ozon" ? "Акции" : "Топ брендов (из отчёта)"}</h4>
              <table className="mp-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Название</th>
                    <th>{mp === "ozon" ? "Даты" : "Детали"}</th>
                  </tr>
                </thead>
                <tbody>
                  {actionRows.map((row, i) => (
                    <tr key={row.id || i}>
                      <td>{row.id || "—"}</td>
                      <td>{row.title || row.name || "—"}</td>
                      <td>
                        {mp === "ozon"
                          ? `${row.date_start || row.action_start || "—"} до ${row.date_end || row.action_end || "—"}`
                          : row.name || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {!financeRows.length && !actionRows.length ? (
            <p className="muted">Нажмите кнопку загрузки (боевой режим + ключи площадки).</p>
          ) : null}
        </div>
      )}

      {tab === "logs" && (
        <div>
          <div className="mp-actions">
            <button type="button" disabled={busy === "logs"} onClick={loadApiLogs}>
              Обновить логи
            </button>
          </div>
          <div className="mp-table-wrap">
            <table className="mp-table">
              <thead>
                <tr>
                  <th>Время</th>
                  <th>MP</th>
                  <th>Метод</th>
                  <th>Код</th>
                  <th>Endpoint</th>
                  <th>Ошибка</th>
                </tr>
              </thead>
              <tbody>
                {logRows.map((row) => (
                  <tr key={row.id}>
                    <td>{String(row.created_at || "").slice(0, 19).replace("T", " ")}</td>
                    <td>{row.marketplace || "—"}</td>
                    <td>{row.method}</td>
                    <td>{row.status_code ?? "—"}</td>
                    <td className="mp-review-text" title={row.endpoint}>
                      {row.endpoint}
                    </td>
                    <td className="mp-review-text" title={row.error_message}>
                      {row.error_message || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!logRows.length ? <p className="muted">Логов пока нет. Выполните запрос к площадке.</p> : null}
          </div>
        </div>
      )}

      {tab === "reviews" && (
        <div className="mp-stack">
          <div className="mp-actions">
            <label className="mp-check">
              <input
                type="checkbox"
                checked={reviewsUnansweredOnly}
                onChange={(e) => setReviewsUnansweredOnly(e.target.checked)}
              />
              Без ответа
            </label>
            <button type="button" className="mp-btn mp-btn-primary" disabled={busy === "reviews"} onClick={loadReviews}>
              Отзывы
            </button>
            {mp === "wildberries" ? (
              <button type="button" className="mp-btn" disabled={busy === "questions"} onClick={loadQuestions}>
                Вопросы WB
              </button>
            ) : null}
            <button type="button" className="ghost-btn" disabled={!reviewRows.length} onClick={exportReviewsCsv}>
              Экспорт отзывов
            </button>
          </div>

          {replyDraft.open ? (
            <div className="cafe-form-panel mp-panel">
              <h3>Ответ</h3>
              <p className="muted small">{replyDraft.label}</p>
              <div className="mp-actions" style={{ marginBottom: 8 }}>
                <select value={selectedReplyTemplateId} onChange={(e) => setSelectedReplyTemplateId(e.target.value)}>
                  <option value="">Шаблон ответа…</option>
                  {filteredReplyTemplates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <button type="button" className="ghost-btn" disabled={!selectedReplyTemplateId} onClick={applySelectedReplyTemplate}>
                  Подставить
                </button>
              </div>
              <textarea
                rows={4}
                value={replyDraft.text}
                onChange={(e) => setReplyDraft((d) => ({ ...d, text: e.target.value }))}
                placeholder="Текст ответа покупателю"
              />
              <div className="mp-actions">
                <button type="button" className="mp-btn mp-btn-primary" disabled={busy === "review-answer"} onClick={submitReplyDraft}>
                  Отправить
                </button>
                <button type="button" className="ghost-btn" onClick={() => setReplyDraft({ open: false, kind: "review", id: null, text: "", label: "" })}>
                  Отмена
                </button>
              </div>
            </div>
          ) : null}

          <div className="cafe-form-panel mp-panel">
            <h3>Отзывы</h3>
            <div className="mp-table-wrap">
              <table className="mp-table">
                <thead>
                  <tr>
                    <th>Оценка</th>
                    <th>Товар</th>
                    <th>Дата</th>
                    <th>Текст</th>
                    <th>Статус</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {reviewRows.map((row) => (
                    <tr key={row.key}>
                      <td>{row.rating}</td>
                      <td>{row.product}</td>
                      <td>{row.date ? String(row.date).slice(0, 19).replace("T", " ") : "—"}</td>
                      <td className="mp-review-text" title={row.text}>
                        {row.text ? (row.text.length > 120 ? `${row.text.slice(0, 120)}…` : row.text) : "—"}
                      </td>
                      <td>{row.answered ? "есть ответ" : "без ответа"}</td>
                      <td className="mp-row-actions">
                        <button type="button" className="ghost-btn" disabled={busy === "review-answer"} onClick={() => answerReview(row)}>
                          Ответить
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!reviewRows.length ? <p className="muted">Отзывов пока нет. Нажмите «Отзывы».</p> : null}
            </div>
          </div>

          {mp === "wildberries" ? (
            <div className="cafe-form-panel mp-panel">
              <h3>Вопросы покупателей (WB)</h3>
              <div className="mp-table-wrap">
                <table className="mp-table">
                  <thead>
                    <tr>
                      <th>Товар</th>
                      <th>Дата</th>
                      <th>Вопрос</th>
                      <th>Статус</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {questionRows.map((row) => (
                      <tr key={row.key}>
                        <td>{row.product}</td>
                        <td>{row.date ? String(row.date).slice(0, 19).replace("T", " ") : "—"}</td>
                        <td className="mp-review-text" title={row.text}>
                          {row.text ? (row.text.length > 140 ? `${row.text.slice(0, 140)}…` : row.text) : "—"}
                        </td>
                        <td>{row.answered ? "есть ответ" : "без ответа"}</td>
                        <td className="mp-row-actions">
                          <button type="button" className="ghost-btn" disabled={busy === "review-answer"} onClick={() => answerQuestion(row)}>
                            Ответить
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!questionRows.length ? <p className="muted">Вопросов нет. Нажмите «Вопросы WB».</p> : null}
              </div>
            </div>
          ) : (
            <p className="muted small">Вопросы покупателей через API доступны для Wildberries. На Ozon ответы на отзывы выше.</p>
          )}

          <div className="cafe-form-panel mp-panel">
            <h3>Шаблоны ответов</h3>
            <p className="muted small">Готовые тексты для отзывов и вопросов подставляются в форму ответа.</p>
            <form onSubmit={saveReplyTemplate}>
              <div className="cafe-form-grid">
                <label>
                  Название
                  <input value={replyTemplateForm.name} onChange={(e) => setReplyTemplateForm((p) => ({ ...p, name: e.target.value }))} required />
                </label>
                <label>
                  Тип
                  <select value={replyTemplateForm.kind} onChange={(e) => setReplyTemplateForm((p) => ({ ...p, kind: e.target.value }))}>
                    <option value="review">Отзыв</option>
                    <option value="question">Вопрос</option>
                  </select>
                </label>
                <label className="cafe-form-span2">
                  Текст
                  <textarea rows={3} value={replyTemplateForm.body} onChange={(e) => setReplyTemplateForm((p) => ({ ...p, body: e.target.value }))} required />
                </label>
              </div>
              <button type="submit" className="mp-btn mp-btn-primary" disabled={busy === "reply-tpl"}>
                Сохранить шаблон
              </button>
            </form>
            {replyTemplates.map((t) => (
              <div key={t.id} className="mp-tpl-row">
                <span>
                  {t.name} · {t.kind === "question" ? "вопрос" : "отзыв"} · {t.marketplace}
                </span>
                <div className="mp-actions">
                  <button
                    type="button"
                    className="mp-btn"
                    onClick={() => {
                      setReplyDraft((d) => ({ ...d, open: d.open || false, text: t.body, kind: t.kind }));
                      setSelectedReplyTemplateId(String(t.id));
                      setStatus(`Шаблон «${t.name}» готов. Откройте отзыв или вопрос и нажмите «Ответить».`);
                    }}
                  >
                    Использовать
                  </button>
                  <button type="button" className="ghost-btn" onClick={() => deleteReplyTemplate(t.id)}>
                    Удалить
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {liveRows.length && tab === "analytics" && !analyticsCharts.sales.length && !analyticsCharts.stocks.length ? (
        <div className="cafe-form-panel mp-panel">
          <h3>Ответ площадки</h3>
          <ul className="mp-live-list">
            {liveRows.slice(0, 80).map((row, i) => (
              <li key={row.id || row.offer_id || row.posting_number || i}>
                <strong>{recordTitle(row)}</strong>
                {recordHint(row) ? <span className="muted small">{recordHint(row)}</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {viewer ? (
        <div className="mp-lightbox-overlay" role="presentation" onClick={() => setViewer(null)}>
          <div className="mp-lightbox" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="mp-lightbox-close" aria-label="Закрыть" onClick={() => setViewer(null)}>
              ×
            </button>
            {viewer.isVideo ? (
              <video src={viewer.url} controls autoPlay className="mp-lightbox-media" />
            ) : (
              <img src={viewer.url} alt="" className="mp-lightbox-media" />
            )}
            {viewer.name ? <p className="muted small mp-lightbox-caption">{viewer.name}</p> : null}
          </div>
        </div>
      ) : null}
        </div>
      </div>
    </section>
  );
}
