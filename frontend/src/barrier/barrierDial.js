import { Capacitor, registerPlugin } from "@capacitor/core";

const BarrierDial = registerPlugin("BarrierDial");

/**
 * Place a real outgoing call from the owner phone.
 * Android: TelecomManager / ACTION_CALL via native plugin (never dialer-only).
 * Web: tel: fallback (browser cannot auto-call).
 */
export async function dialBarrierNumber(number) {
  const n = String(number || "").trim();
  if (!n) throw new Error("Нет номера шлагбаума");

  if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android") {
    const perm = await ensureCallPermission();
    if (!perm.granted) {
      throw new Error("Разрешите звонки в настройках Android для приложения Вместе");
    }
    const res = await BarrierDial.dial({ number: n });
    return { ok: true, mode: res?.mode || "call" };
  }

  // Browser cannot place a call without user confirmation.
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

/**
 * OEM battery savers often drop FCM when the app is backgrounded — ask once to exempt.
 */
export async function ensureBarrierBatteryExemption() {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") {
    return { ignoring: true };
  }
  try {
    const st = await BarrierDial.checkBatteryOptimization();
    if (st?.ignoring) return { ignoring: true };
    await BarrierDial.requestBatteryOptimizationExemption();
    return { ignoring: false, opened: true };
  } catch {
    return { ignoring: false };
  }
}
