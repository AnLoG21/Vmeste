import { useCallback, useEffect, useState } from "react";
import "./barrier.css";
import BarrierLogo from "./BarrierLogo.jsx";
import {
  isBarrierOwner,
  readGatewayEnabled,
  writeGatewayEnabled,
} from "./barrierAccess.js";
import {
  isBarrierGatewayRunning,
  startBarrierGateway,
  stopBarrierGateway,
} from "./barrierAgent.js";
import { ensureBarrierBatteryExemption, ensureCallPermission } from "./barrierDial.js";
import {
  createBarrier,
  createGrant,
  deleteBarrier,
  deleteGrant,
  fetchBarrierAccess,
  fetchOpenLatest,
  listBarriers,
  listGrants,
  openBarrier,
  updateBarrier,
} from "./barrierApi.js";

function friendlyApiError(err) {
  const status = err?.status;
  const msg = String(err?.message || "");
  if (status === 404 || /not found/i.test(msg)) {
    return "API шлагбаума недоступен (404). Нужен деплой бэкенда / migrate barrier.";
  }
  return msg || "Ошибка запроса";
}

export default function BarrierApp({ me, authFetch, API_URL, onExit }) {
  const ownerLocal = isBarrierOwner(me) || Boolean(me?.barrier_is_owner);
  const accessFromMe = ownerLocal || Boolean(me?.barrier_can_access);
  const [access, setAccess] = useState({
    can_access: accessFromMe,
    is_owner: ownerLocal,
  });
  // Don't block the whole screen on network — show shell immediately when access known.
  const [ready, setReady] = useState(accessFromMe);
  const [loadingData, setLoadingData] = useState(true);
  const [barriers, setBarriers] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [grants, setGrants] = useState([]);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("Шлагбаум");
  const [dialNumber, setDialNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [latest, setLatest] = useState(null);
  const [gatewayOn, setGatewayOn] = useState(() => readGatewayEnabled());
  const [gatewayStatus, setGatewayStatus] = useState({ online: false, last: "" });
  const [creatingNew, setCreatingNew] = useState(false);

  const isOwner = Boolean(access.is_owner || ownerLocal);
  const allowed = Boolean(access.can_access || isOwner);
  const selected =
    !creatingNew && selectedId != null
      ? barriers.find((b) => b.id === selectedId) || null
      : creatingNew
        ? null
        : barriers[0] || null;

  const refresh = useCallback(async () => {
    const [acc, list, jobWrap] = await Promise.all([
      fetchBarrierAccess(authFetch, API_URL),
      listBarriers(authFetch, API_URL),
      fetchOpenLatest(authFetch, API_URL).catch(() => ({ job: null })),
    ]);
    setAccess(acc || { can_access: false, is_owner: false });
    const rows = Array.isArray(list) ? list : [];
    setBarriers(rows);
    setLatest(jobWrap?.job || null);
    setSelectedId((prev) => {
      if (prev && rows.some((b) => b.id === prev)) return prev;
      return rows[0]?.id ?? null;
    });
    return rows;
  }, [authFetch, API_URL]);

  useEffect(() => {
    if (!authFetch || !API_URL) return undefined;
    let cancelled = false;
    setLoadingData(true);
    (async () => {
      try {
        await refresh();
      } catch (e) {
        if (!cancelled) setError(friendlyApiError(e));
      } finally {
        if (!cancelled) {
          setReady(true);
          setLoadingData(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authFetch, API_URL, refresh]);

  useEffect(() => {
    if (!ready) return;
    if (!allowed && typeof onExit === "function") onExit();
  }, [ready, allowed, onExit]);

  useEffect(() => {
    if (!isOwner || !selected?.id || !authFetch) {
      setGrants([]);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const g = await listGrants(authFetch, API_URL, selected.id);
        if (!cancelled) setGrants(Array.isArray(g) ? g : []);
      } catch (e) {
        if (!cancelled) {
          setGrants([]);
          if (e?.status === 404) setError(friendlyApiError(e));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isOwner, selected?.id, authFetch, API_URL]);

  useEffect(() => {
    if (!isOwner || !authFetch || !API_URL) return undefined;
    if (gatewayOn) {
      writeGatewayEnabled(true);
      startBarrierGateway({
        authFetch,
        API_URL,
        onStatus: (st) => {
          if (st && !st.online && /404|not found/i.test(String(st.last || ""))) {
            setGatewayStatus({
              online: false,
              last: "404 — бэкенд шлагбаума не задеплоен",
            });
            return;
          }
          setGatewayStatus(st || { online: false, last: "" });
        },
      });
      ensureCallPermission()
        .then((p) => {
          if (p?.granted) return ensureBarrierBatteryExemption();
          return null;
        })
        .catch(() => {});
    } else {
      writeGatewayEnabled(false);
      if (isBarrierGatewayRunning()) stopBarrierGateway();
      setGatewayStatus({ online: false, last: "шлюз выключен" });
    }
  }, [gatewayOn, isOwner, authFetch, API_URL]);

  useEffect(() => {
    if (selected && isOwner) {
      setName(selected.name || "Шлагбаум");
      setDialNumber(selected.dial_number || "");
    }
  }, [selected?.id, isOwner]); // eslint-disable-line react-hooks/exhaustive-deps

  async function onCreate(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const b = await createBarrier(authFetch, API_URL, { name, dial_number: dialNumber });
      setMsg("Шлагбаум сохранён");
      setDialNumber("");
      setCreatingNew(false);
      const rows = await refresh();
      if (b?.id) setSelectedId(b.id);
      else if (rows[0]) setSelectedId(rows[0].id);
    } catch (err) {
      setError(friendlyApiError(err) || "Не удалось создать");
    } finally {
      setBusy(false);
    }
  }

  async function onSaveSelected(e) {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError("");
    try {
      await updateBarrier(authFetch, API_URL, selected.id, {
        name: name || selected.name,
        dial_number: dialNumber || selected.dial_number,
      });
      setMsg("Сохранено");
      await refresh();
    } catch (err) {
      setError(friendlyApiError(err) || "Не удалось сохранить");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(barrierId) {
    if (!barrierId) return;
    if (!window.confirm("Удалить этот шлагбаум и все доступы?")) return;
    setBusy(true);
    setError("");
    try {
      await deleteBarrier(authFetch, API_URL, barrierId);
      setMsg("Шлагбаум удалён");
      setCreatingNew(false);
      await refresh();
    } catch (err) {
      setError(friendlyApiError(err) || "Не удалось удалить");
    } finally {
      setBusy(false);
    }
  }

  async function onGrant(e) {
    e.preventDefault();
    if (!selected) {
      setError("Сначала создайте или выберите шлагбаум");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await createGrant(authFetch, API_URL, selected.id, email.trim());
      setEmail("");
      setMsg("Доступ выдан — сервис появится у пользователя в «Сервисы»");
      const g = await listGrants(authFetch, API_URL, selected.id);
      setGrants(Array.isArray(g) ? g : []);
    } catch (err) {
      setError(friendlyApiError(err) || "Не удалось выдать доступ");
    } finally {
      setBusy(false);
    }
  }

  async function onRevoke(grantId) {
    if (!selected) return;
    setBusy(true);
    try {
      await deleteGrant(authFetch, API_URL, selected.id, grantId);
      setGrants((prev) => prev.filter((g) => g.id !== grantId));
    } catch (err) {
      setError(friendlyApiError(err) || "Не удалось отозвать");
    } finally {
      setBusy(false);
    }
  }

  async function onOpen(barrierId) {
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const job = await openBarrier(authFetch, API_URL, barrierId);
      setLatest(job);
      setMsg("Запрос отправлен на телефон владельца");
    } catch (err) {
      setError(friendlyApiError(err) || "Не удалось открыть");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) {
    return (
      <section className="card barrier-app cabinet-sheet">
        <p className="muted">Загрузка Шлагбаума…</p>
      </section>
    );
  }

  if (!allowed) {
    return (
      <section className="card barrier-app cabinet-sheet">
        <p>Нет доступа к Шлагбауму.</p>
        <button type="button" onClick={onExit}>
          Назад к сервисам
        </button>
      </section>
    );
  }

  return (
    <section className="card barrier-app cabinet-sheet">
      <div className="barrier-head">
        <div className="barrier-brand">
          <BarrierLogo size={40} />
          <div>
            <h2>Шлагбаум</h2>
            <p className="muted small" style={{ margin: 0 }}>
              {isOwner ? "Владелец · раздача доступа и GSM-шлюз" : "Открытие по кнопке"}
            </p>
          </div>
        </div>
        <button type="button" className="secondary" onClick={onExit}>
          ← Сервисы
        </button>
      </div>

      {error ? <p className="error">{error}</p> : null}
      {msg ? <p className="muted barrier-status">{msg}</p> : null}
      {loadingData ? <p className="muted barrier-status">Обновляю данные…</p> : null}

      {barriers.map((b) => (
        <div
          key={b.id}
          className={`barrier-card${selected?.id === b.id && !creatingNew ? " barrier-card--active" : ""}`}
        >
          <h3>{b.name}</h3>
          {isOwner && b.dial_number ? (
            <p className="muted small">Номер: {b.dial_number}</p>
          ) : (
            <p className="muted small">Нажмите — звонок пойдёт с телефона владельца</p>
          )}
          <div className="barrier-actions">
            <button
              type="button"
              className="barrier-open-btn"
              disabled={busy}
              onClick={() => onOpen(b.id)}
            >
              Открыть
            </button>
            {isOwner ? (
              <>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setCreatingNew(false);
                    setSelectedId(b.id);
                  }}
                >
                  Настроить / доступ
                </button>
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() => onDelete(b.id)}
                >
                  Удалить
                </button>
              </>
            ) : null}
          </div>
        </div>
      ))}

      {isOwner ? (
        <>
          <div className="barrier-card">
            <h3>Режим шлюза (аналог Automate)</h3>
            <p className="muted small">
              Нужны: разрешение «Телефон / совершать звонки» и отключение оптимизации батареи для
              «Вместе». Иначе на рабочем столе или блокировке Android может не доставить пуш и не
              начнёт звонок.
            </p>
            <div className="barrier-actions">
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  ensureCallPermission().then((p) => {
                    setMsg(
                      p.granted
                        ? "Разрешение на звонки получено"
                        : "Разрешение не выдано — откройте настройки приложения",
                    );
                  })
                }
              >
                Разрешить звонки
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() =>
                  ensureBarrierBatteryExemption().then((r) => {
                    setMsg(
                      r?.ignoring
                        ? "Оптимизация батареи уже отключена"
                        : "Откройте системный экран и разрешите работу в фоне",
                    );
                  })
                }
              >
                Фон без ограничений
              </button>
            </div>
            <label className="barrier-toggle">
              <input
                type="checkbox"
                checked={gatewayOn}
                onChange={(e) => setGatewayOn(e.target.checked)}
              />
              <span>Шлюз {gatewayOn ? "включён" : "выключен"}</span>
            </label>
            <p className="muted barrier-status">
              {gatewayStatus.online ? "● онлайн" : "○ офлайн"}
              {gatewayStatus.last ? ` · ${gatewayStatus.last}` : ""}
            </p>
          </div>

          <div className="barrier-card">
            <h3>{selected && !creatingNew ? "Настройки шлагбаума" : "Добавить шлагбаум"}</h3>
            <form className="barrier-form" onSubmit={selected && !creatingNew ? onSaveSelected : onCreate}>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Название"
                maxLength={120}
              />
              <input
                value={dialNumber}
                onChange={(e) => setDialNumber(e.target.value)}
                placeholder="Номер шлагбаума +7…"
                required={!selected || creatingNew}
                inputMode="tel"
              />
              <div className="barrier-actions">
                <button type="submit" disabled={busy}>
                  {selected && !creatingNew ? "Сохранить" : "Создать"}
                </button>
                {selected && !creatingNew ? (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setCreatingNew(true);
                      setSelectedId(null);
                      setName("Шлагбаум");
                      setDialNumber("");
                      setGrants([]);
                    }}
                  >
                    Новый
                  </button>
                ) : barriers.length ? (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => {
                      setCreatingNew(false);
                      setSelectedId(barriers[0].id);
                    }}
                  >
                    К списку
                  </button>
                ) : null}
              </div>
            </form>
          </div>

          <div className="barrier-card">
            <h3>Доступ по почте</h3>
            {!selected || creatingNew ? (
              <p className="muted small">Сначала создайте или выберите шлагбаум кнопкой «Настроить / доступ».</p>
            ) : (
              <>
                <p className="muted small">
                  Для «{selected.name}»: укажите email пользователя Вместе — у него появится этот сервис.
                </p>
                <form className="barrier-form" onSubmit={onGrant}>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    required
                    autoComplete="email"
                  />
                  <button type="submit" disabled={busy || !email.trim()}>
                    Выдать доступ
                  </button>
                </form>
                <ul className="barrier-grant-list">
                  {grants.map((g) => (
                    <li key={g.id}>
                      <span>
                        {g.email || g.username}
                        {g.username ? ` · @${g.username}` : ""}
                      </span>
                      <button type="button" className="secondary" onClick={() => onRevoke(g.id)}>
                        Отозвать
                      </button>
                    </li>
                  ))}
                  {!grants.length ? <li className="muted">Пока никому не выдано</li> : null}
                </ul>
              </>
            )}
          </div>
        </>
      ) : null}

      {latest ? (
        <p className="muted barrier-status">
          Последний запрос #{latest.id}: {latest.status}
          {latest.barrier_name ? ` · ${latest.barrier_name}` : ""}
        </p>
      ) : null}
    </section>
  );
}
