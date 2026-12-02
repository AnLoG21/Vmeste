import { ackOpen, fetchOpenNext } from "./barrierApi.js";
import { dialBarrierNumber, ensureCallPermission } from "./barrierDial.js";

let running = false;
let timer = null;
let busy = false;
let authFetchRef = null;
let apiUrlRef = null;
let onStatusRef = null;
let lastDialAt = 0;
let lastDialNumber = "";

async function tick() {
  if (!running || busy || !authFetchRef || !apiUrlRef) return;
  busy = true;
  try {
    const data = await fetchOpenNext(authFetchRef, apiUrlRef);
    const job = data?.job;
    if (!job) {
      onStatusRef?.({ online: true, last: "idle" });
      return;
    }
    onStatusRef?.({
      online: true,
      last: `звонок #${job.id} → ${job.dial_number}`,
    });
    try {
      await dialBarrierNumber(job.dial_number);
      markDialed(job.dial_number);
      await ackOpen(authFetchRef, apiUrlRef, job.id, { ok: true });
      onStatusRef?.({ online: true, last: `готово #${job.id}` });
    } catch (e) {
      await ackOpen(authFetchRef, apiUrlRef, job.id, {
        ok: false,
        error: e?.message || "dial failed",
      });
      onStatusRef?.({ online: true, last: `ошибка #${job.id}` });
    }
  } catch (e) {
    onStatusRef?.({ online: false, last: e?.message || "poll error" });
  } finally {
    busy = false;
  }
}

function markDialed(number) {
  lastDialAt = Date.now();
  lastDialNumber = String(number || "");
}

function recentlyDialed(number) {
  return String(number || "") === lastDialNumber && Date.now() - lastDialAt < 8000;
}

/**
 * Owner-phone gateway: poll open queue and auto-dial (Automate analog).
 */
export function startBarrierGateway({ authFetch, API_URL, onStatus, intervalMs = 2500 } = {}) {
  authFetchRef = authFetch;
  apiUrlRef = API_URL;
  if (onStatus) onStatusRef = onStatus;
  if (running) {
    tick();
    return;
  }
  running = true;
  onStatusRef?.({ online: true, last: "шлюз включён" });
  ensureCallPermission().catch(() => {});
  tick();
  timer = setInterval(tick, intervalMs);
}

export function stopBarrierGateway() {
  running = false;
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  onStatusRef?.({ online: false, last: "шлюз выключен" });
  authFetchRef = null;
  apiUrlRef = null;
}

export function isBarrierGatewayRunning() {
  return running;
}

/** Wake poll immediately (e.g. after FCM). */
export function pokeBarrierGateway() {
  if (running) tick();
}

/**
 * Primary path for push/notification: dial immediately from payload.
 * Does not require the gateway poll loop (works on notification tap / foreground push).
 */
export async function handleBarrierOpenCommand({
  dialNumber,
  requestId,
  authFetch,
  API_URL,
} = {}) {
  const number = String(dialNumber || "").trim();
  const fetchFn = authFetch || authFetchRef;
  const api = API_URL || apiUrlRef;

  if (number) {
    if (recentlyDialed(number)) {
      onStatusRef?.({ online: true, last: "уже звонили" });
      return { ok: true, skipped: true };
    }
    try {
      await ensureCallPermission();
      await dialBarrierNumber(number);
      markDialed(number);
      if (requestId && fetchFn && api) {
        try {
          await ackOpen(fetchFn, api, requestId, { ok: true });
        } catch {
          /* poll path may have claimed/acked already */
        }
      }
      onStatusRef?.({ online: true, last: `звонок ${number}` });
      return { ok: true };
    } catch (e) {
      if (requestId && fetchFn && api) {
        try {
          await ackOpen(fetchFn, api, requestId, { ok: false, error: e?.message || "dial failed" });
        } catch {
          /* ignore */
        }
      }
      onStatusRef?.({ online: false, last: e?.message || "dial failed" });
      throw e;
    }
  }

  if (!running && fetchFn && api) {
    startBarrierGateway({ authFetch: fetchFn, API_URL: api });
  } else {
    pokeBarrierGateway();
  }
  return { ok: true, polled: true };
}
