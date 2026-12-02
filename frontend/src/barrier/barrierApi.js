async function parse(res) {
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const detail =
      (data && (data.detail || data.email?.[0] || data.dial_number?.[0])) || `HTTP ${res.status}`;
    const err = new Error(typeof detail === "string" ? detail : `HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function fetchBarrierAccess(authFetch, API_URL) {
  return authFetch(`${API_URL}/barrier/access/`).then(parse);
}

export function listBarriers(authFetch, API_URL) {
  return authFetch(`${API_URL}/barrier/`).then(parse);
}

export function createBarrier(authFetch, API_URL, body) {
  return authFetch(`${API_URL}/barrier/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then(parse);
}

export function updateBarrier(authFetch, API_URL, id, body) {
  return authFetch(`${API_URL}/barrier/${id}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).then(parse);
}

export function deleteBarrier(authFetch, API_URL, id) {
  return authFetch(`${API_URL}/barrier/${id}/`, { method: "DELETE" }).then((res) => {
    if (!res.ok && res.status !== 204) {
      return parse(res);
    }
  });
}

export function listGrants(authFetch, API_URL, barrierId) {
  return authFetch(`${API_URL}/barrier/${barrierId}/grants/`).then(parse);
}

export function createGrant(authFetch, API_URL, barrierId, email) {
  return authFetch(`${API_URL}/barrier/${barrierId}/grants/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  }).then(parse);
}

export function deleteGrant(authFetch, API_URL, barrierId, grantId) {
  return authFetch(`${API_URL}/barrier/${barrierId}/grants/${grantId}/`, { method: "DELETE" }).then(
    (res) => {
      if (!res.ok && res.status !== 204) throw new Error(`HTTP ${res.status}`);
    },
  );
}

export function openBarrier(authFetch, API_URL, barrierId) {
  return authFetch(`${API_URL}/barrier/${barrierId}/open/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  }).then(parse);
}

export function fetchOpenNext(authFetch, API_URL) {
  return authFetch(`${API_URL}/barrier/open/next/`).then(parse);
}

export function ackOpen(authFetch, API_URL, requestId, { ok = true, error = "" } = {}) {
  return authFetch(`${API_URL}/barrier/open/${requestId}/ack/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ok, error }),
  }).then(parse);
}

export function fetchOpenLatest(authFetch, API_URL) {
  return authFetch(`${API_URL}/barrier/open/latest/`).then(parse);
}
