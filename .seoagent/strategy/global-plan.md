# Глобальный план SEO v2 — vsevmeste.space

Версия: **v2** · зафиксировано **2026-11-25** · горизонт **90 дней** (~до 2026-02-25).
Предыдущий v1 закрыл фундамент (кластеры, deepen, техника); v2 не повторяет «написать pillars».

Цель: стабильный органический поток владельцев салонов / СТО / кафе на регистрацию.
Честно: гарантий в SEO нет. Ниже — план, при выполнении которого трафик становится ожидаемым результатом. Без фаз A–B люди из поиска почти не придут, даже с идеальными текстами и каталогами.

---

## Исходная точка (факт на 2026-11-25)

- GSC: `sc-domain:vsevmeste.space`; бренд/домен с короткой историей impressions.
- **Индекс:** `/kafe` Indexed; `/salon`, `/avtoservis`, `/businesses` и ключевые коммерческие посты часто *Crawled / Discovered — not indexed* (`audit/indexing.md`, `audit/latest.md`). Метрика v1 фазы 0 (`/salon`+`/avtoservis` Indexed) **не выполнена**.
- **Контент:** кластеры salon / autoservice / cafe / compare закрыты; money deepen ≥1200w + FAQ/JSON-LD в репо/деплое; city `localNote`, OKF/llms — держать живыми.
- **Внешка:** десятки free-dir submits; live: VC×3, Zapustilis, IT-Podium, TheSaaSDir, CurlShip (nofollow до badge); много в moderation / owner-OTP (`strategy/outreach-placements.md`). Цель ≥15 referring domains ещё не достигнута.
- **Яндекс:** Вебмастер + ручной переобход money — сделано; Wordstat map ждёт ключ; РСЯ только блог (money запрещены).
- **Правила:** без PBN / линкспама; РСЯ не на money.

Узкое место сейчас не «нет статей», а **индексация money-URL + доведение внешних сигналов и Яндекса до измеримого трафика**.

```mermaid
flowchart TD
  indexGap[Money_pages_not_indexed] --> phaseA[Phase_A_Index_pressure]
  phaseA --> phaseB[Phase_B_Yandex_Wordstat]
  outreachQueue[Submitted_dirs_queue] --> phaseC[Phase_C_Authority_live]
  phaseA --> phaseD[Phase_D_Refresh_not_volume]
  phaseC --> phaseE[Phase_E_Brand_and_AEO]
  phaseB --> traffic[Organic_clicks_and_regs]
  phaseD --> traffic
  phaseE --> traffic
```

---

## Фаза A — Давление на индекс (дни 1–21) · P0

**Критерий готовности:** `/salon` и `/avtoservis` = Indexed; `/businesses` Indexed или явная причина отказа в GSC.

1. Weekly `seoagent indexing --max 40` + GSC Request indexing money + топ commercial spokes, когда есть квота:
   - `/` `/salon` `/avtoservis` `/kafe` `/businesses`
   - `/blog/zapis-vmesto-whatsapp`, compare YCLIENTS, `katalog-uslug-i-ceny`, `vidzhet-online-zapisi-na-sajt`, `programma-dlya-avtoservisa-chto-vybrat`, `qr-menyu-dlya-kafe-kak-zapustit`
2. IndexNow после каждого деплоя money/home.
3. Проверка live: SSR объём money ≥1200w; homepage не thin-shell (якоря на `/salon` `/avtoservis` `/kafe`); sitemap 200 и полный список блогов.
4. Если после 3 недель Indexed и **0** impressions на `/salon` — диагностика quality / дублей / canonical, не «ещё 50 статей».

**Метрика фазы:** `/salon` + `/avtoservis` = Indexed.

---

## Фаза B — Яндекс + Wordstat (параллельно A)

**Критерий:** показы в Яндексе по ≥5 посадочным; title/H1 сверены с топ-формулировками.

1. Разобрать «не индексируется» в Яндекс.Вебмастере по money + compare.
2. Когда есть ключ Wordstat: топ-30 по «онлайн запись», «программа салон», «программа автосервис», «qr меню», «yclients альтернатива» → обновить `strategy/keyword-url-map.md`; подтянуть title/H1 без смены URL.
3. Метрика / цели: цель «регистрация» + UTM из органики в Метрике.

**Метрика фазы:** Яндекс показывает показы по ≥5 посадочным.

---

## Фаза C — Авторитет: из очереди в live (недели 1–8)

**Критерий:** ≥15 referring domains / устойчивые live-listings; CurlShip dofollow если badge fetch ок.

1. Owner-пакет писем/OTP (LinkCentre, ExactSeek, FreeWebSubmission, Index/Dodo, BetaList, PeerPush, yourhack, Share Your Startup Turnstile, …) — без этого очередь не конвертируется. Трекер: `strategy/outreach-placements.md`.
2. Deploy Verified Tools badge → dofollow path; CurlShip verify cron до `has_badge:true`.
3. 1 качественный гостевой/экспертный в месяц (Habr outline: `.seoagent/content/drafts/habr-online-zapis-vmesto-whatsapp.md`) вместо ещё 30 low-DR dirs.
4. QuestStack free API retry после сетевого лимита; Startup Dope track `sdnid_42cc897329174d37b4d49e72`.
5. Запрет: PBN, массовый спам, платные dofollow без ROI-оценки.

**Метрика фазы:** ≥15 referring domains с тематических/нейтральных источников; бренд-impressions в GSC.

---

## Фаза D — Refresh, не объём (недели 3–12)

**Критерий:** GSC impressions по небренду > 0; 1 refresh/нед по данным, не «ради статьи».

1. Refresh thin / not-indexed spokes **после** того как pillars Indexed.
2. Внутренние ссылки: city → money; blog hubs → pillars; CTA money на high-intent постах (уже частично).
3. Не открывать marketplace / Vsayte SEO-кластер, пока booking не даёт регистрации.

**Метрика фазы:** рост уникальных посадочных с кликами; доля organic в регистрациях > 10% (ориентир к 6 мес).

---

## Фаза E — Бренд + AEO (параллельно C–D)

**Критерий:** бренд-impressions «вместе / vsevmeste»; OKF/llms актуальны фактам.

1. Держать `.well-known/okf/` + `llms.txt` в sync с Facts (`seoagent facts` при stale / `facts_stale` в doctor).
2. Ежемесячный прогон `audit/aeo-prompt-checklist.md`.
3. RuStore / демо (`/w/demo-salon`, `/m/demo-cafe`) / мини-кейс 1×мес как brand + SEO-эхо.
4. Следить, что AI-ответы не врут про тариф / WhatsApp (только исходящие).

**Метрика фазы:** упоминания/цитаты в AI-ответах (ручной набор промптов раз в месяц).

---

## Операционный ритм (каждую неделю)

| День | Действие |
|---|---|
| Пн | `seoagent sync` → inbox; `seoagent indexing` snapshot |
| Ср | 1 refresh или Wordstat/title align |
| Пт | 1 outreach follow-up (live check / owner ack) или 1 гостевой шаг |
| Раз в 2 нед | IndexLift на `/salon` + `/` ; сравнить score/warnings |
| Ежемесячно | Отчёт: indexed %, impressions, clicks, registrations from organic |

Каденс агента: открывать Cursor Agent и говорить «продолжи SEO / process inbox» (см. `schedule` в `project.md`).

---

## Приоритет на ближайшие 30 дней (строго)

1. Проиндексировать: `/salon` `/avtoservis` `/businesses` + commercial spokes (фаза A).
2. Owner email/OTP → live listings + Verified Tools / CurlShip badge (фаза C).
3. Wordstat → title/H1 align (фаза B).
4. 1 Habr / экспертный материал.
5. Facts / OKF freshness.
6. **Не** писать новые pillars без GSC-сигнала на money.

---

## Что считать «люди начали приходить»

Не «позиция 1 по yclients». Рабочие пороги:

| Срок | Сигнал успеха |
|---|---|
| 2–3 недели | `/salon` + `/avtoservis` Indexed |
| 4–6 недель | Небренд impressions; первые long-tail clicks |
| 8–12 недель | Регистрации с organic (GSC + Метрика) каждую неделю |
| 6 месяцев | Organic — узнаваемый канал рядом с сарафаном/рекламой |

Если после фаз A–B (индекс + Яндекс) за 8 недель **ноль** impressions на `/salon` — чинить не «ещё 50 статей», а доступность, noindex/canonical, качество/дубли и внешние сигналы.

---

## Зависимости вне SEO-команды

- Продукт: демо `/w/demo-salon` и `/m/demo-cafe` всегда живые.
- Саппорт/контент: 1 реальный мини-кейс в месяц (с разрешением) сильнее 10 абстрактных гайдов.
- Маркетинг: нельзя ждать только SEO — параллельно RuStore, карты, короткие демо-видео под те же запросы.
- Owner: inbox OTP/email confirms — без этого фаза C буксует.
