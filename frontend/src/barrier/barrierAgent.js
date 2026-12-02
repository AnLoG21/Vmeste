import { ackOpen, fetchOpenNext } from "./barrierApi.js";
import { dialBarrierNumber } from "./barrierDial.js";

let running = false;
let timer = null;
let busy = false;
let authFetchRef = null;
let apiUrlRef = null;
let onStatusRef = null;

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

/**
 * Owner-phone gateway: poll open queue and auto-dial (Automate analog).
 */
export function startBarrierGateway({ authFetch, API_URL, onStatus, intervalMs = 2500 } = {}) {
  authFetchRef = authFetch;
  apiUrlRef = API_URL;
  onStatusRef = onStatus;
  if (running) {
    tick();
    return;
  }
  running = true;
  onStatusRef?.({ online: true, last: "шлюз включён" });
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
