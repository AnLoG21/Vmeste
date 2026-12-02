import { Capacitor, registerPlugin } from "@capacitor/core";

const BarrierDial = registerPlugin("BarrierDial");

/**
 * Place a call to the barrier GSM number from the owner phone.
 * Native Android: ACTION_CALL (Automate-like). Web: tel: fallback.
 */
export async function dialBarrierNumber(number) {
  const n = String(number || "").trim();
  if (!n) throw new Error("Нет номера шлагбаума");

  if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android") {
    try {
      const res = await BarrierDial.dial({ number: n });
      return { ok: true, mode: res?.mode || "call" };
    } catch (e) {
      // Fallback: open dialer UI
      window.location.href = `tel:${n}`;
      return { ok: true, mode: "tel_fallback", error: e?.message || "" };
    }
  }

  window.location.href = `tel:${n}`;
  return { ok: true, mode: "tel" };
}

export async function ensureCallPermission() {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") {
    return { granted: false, native: false };
  }
  try {
    const check = await BarrierDial.checkPermission();
    if (check?.granted) return { granted: true, native: true };
    const asked = await BarrierDial.requestPermission();
    return { granted: Boolean(asked?.granted), native: true };
  } catch {
    return { granted: false, native: true };
  }
}
