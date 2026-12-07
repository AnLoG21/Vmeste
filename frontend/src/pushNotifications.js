import { Capacitor } from "@capacitor/core";
import { API_URL } from "./config.js";

let startedForToken = "";

async function postToken(authFetch, token, platform) {
  if (!token || !authFetch) return;
  try {
    await authFetch(`${API_URL}/notifications/push/register/`, {
      method: "POST",
      body: JSON.stringify({ token, platform }),
    });
  } catch {
    /* ignore */
  }
}

/**
 * Register for push on Capacitor native apps (FCM HTTP v1 + service account on server).
 */
export async function initPushNotifications(authFetch, accessToken = "") {
  if (!authFetch || !Capacitor.isNativePlatform()) return;
  const key = String(accessToken || "anon");
  if (startedForToken === key) return;
  startedForToken = key;

  try {
    const { PushNotifications } = await import("@capacitor/push-notifications");
    let perm = await PushNotifications.checkPermissions();
    if (perm.receive !== "granted") {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== "granted") {
      startedForToken = "";
      return;
    }

    await PushNotifications.removeAllListeners();

    if (Capacitor.getPlatform() === "android") {
      try {
        await PushNotifications.createChannel({
          id: "vmeste_default",
          name: "Вместе",
          description: "Записи, заказы, чаты",
          importance: 5,
          visibility: 1,
          vibration: true,
        });
      } catch {
        /* channel may already exist */
      }
      try {
        await PushNotifications.createChannel({
          id: "vmeste_barrier_calls",
          name: "Шлагбаум — звонки",
          description: "Автозвонок для открытия шлагбаума",
          importance: 5,
          visibility: 1,
          vibration: true,
        });
      } catch {
        /* channel may already exist */
      }
    }

    PushNotifications.addListener("registration", (token) => {
      const platform = Capacitor.getPlatform() === "ios" ? "ios" : "android";
      postToken(authFetch, token?.value, platform);
    });

    PushNotifications.addListener("registrationError", () => {
      startedForToken = "";
    });

    PushNotifications.addListener("pushNotificationReceived", (notification) => {
      // Foreground: surface chat/booking deep-links without requiring a tap.
      const data = notification?.data || {};
      if (data.conversation_id) {
        try {
          window.dispatchEvent(
            new CustomEvent("vmeste:open-chat", { detail: { conversationId: Number(data.conversation_id) } })
          );
        } catch {
          /* ignore */
        }
      }
      if (data.view === "barrier" || data.kind === "barrier_open") {
        try {
          window.dispatchEvent(
            new CustomEvent("vmeste:barrier-open", {
              detail: {
                requestId: data.request_id || data.requestId,
                barrierId: data.barrier_id || data.barrierId,
                dialNumber: data.dial_number || data.dialNumber,
              },
            })
          );
        } catch {
          /* ignore */
        }
      }
    });

    PushNotifications.addListener("pushNotificationActionPerformed", (action) => {
      const data = action?.notification?.data || {};
      if (data.conversation_id) {
        try {
          window.dispatchEvent(
            new CustomEvent("vmeste:open-chat", { detail: { conversationId: Number(data.conversation_id) } })
          );
        } catch {
          /* ignore */
        }
      }
      if (data.view === "bookings" || data.booking_id) {
        try {
          window.dispatchEvent(new CustomEvent("vmeste:open-bookings", { detail: { bookingId: data.booking_id } }));
        } catch {
          /* ignore */
        }
      }
      if (data.view === "cafe_orders" || data.kind === "cafe_new_order" || data.kind === "cafe_waiter_call") {
        try {
          window.dispatchEvent(
            new CustomEvent("vmeste:open-cafe-orders", {
              detail: { orderId: data.order_id, tab: data.tab || "" },
            })
          );
        } catch {
          /* ignore */
        }
      }
      if (data.view === "vmagazine" || data.kind === "shop_order") {
        try {
          window.dispatchEvent(
            new CustomEvent("vmeste:open-vmagazine", {
              detail: { orderId: data.order_id, status: data.status || "" },
            })
          );
        } catch {
          /* ignore */
        }
      }
      if (data.view === "loyalty" || data.kind === "loyalty_package") {
        try {
          window.dispatchEvent(new CustomEvent("vmeste:open-loyalty", { detail: {} }));
        } catch {
          /* ignore */
        }
      }
      if (data.view === "inspections" || data.inspection_id) {
        try {
          window.dispatchEvent(
            new CustomEvent("vmeste:open-inspections", { detail: { inspectionId: data.inspection_id } })
          );
        } catch {
          /* ignore */
        }
      }
      if (data.view === "client_map" || data.event === "waitlist_open") {
        try {
          window.dispatchEvent(
            new CustomEvent("vmeste:open-map", {
              detail: { providerId: data.provider_id, serviceId: data.service_id },
            })
          );
        } catch {
          /* ignore */
        }
      }
      if (data.view === "barrier" || data.kind === "barrier_open") {
        try {
          window.dispatchEvent(
            new CustomEvent("vmeste:barrier-open", {
              detail: {
                requestId: data.request_id || data.requestId,
                barrierId: data.barrier_id || data.barrierId,
                dialNumber: data.dial_number || data.dialNumber,
              },
            })
          );
          window.dispatchEvent(new CustomEvent("vmeste:open-barrier", { detail: {} }));
        } catch {
          /* ignore */
        }
      }
    });

    await PushNotifications.register();
  } catch {
    startedForToken = "";
  }
}

export function resetPushRegistration() {
  startedForToken = "";
}

/** Browser Notification API fallback (tab must be allowed). */
export async function maybeRequestWebNotificationPermission() {
  if (typeof Notification === "undefined") return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  try {
    const p = await Notification.requestPermission();
    return p === "granted";
  } catch {
    return false;
  }
}

export function showLocalBrowserNotification(title, body) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  try {
    // eslint-disable-next-line no-new
    new Notification(title || "Вместе", { body: body || "", icon: "/favicon.png" });
  } catch {
    /* ignore */
  }
}
