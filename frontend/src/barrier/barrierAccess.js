/** Owner of the Шлагбаум microservice — only this account can grant access by email. */
export const BARRIER_OWNER_USERNAMES = ["a.loginov150"];

export const BARRIER_GATEWAY_KEY = "vmeste_barrier_gateway";

export function isBarrierOwner(me) {
  const u = String(me?.username || "")
    .trim()
    .toLowerCase();
  if (!u) return false;
  return BARRIER_OWNER_USERNAMES.some((x) => x.toLowerCase() === u);
}

export function readGatewayEnabled() {
  try {
    return localStorage.getItem(BARRIER_GATEWAY_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeGatewayEnabled(on) {
  try {
    if (on) localStorage.setItem(BARRIER_GATEWAY_KEY, "1");
    else localStorage.removeItem(BARRIER_GATEWAY_KEY);
  } catch {
    /* ignore */
  }
}
