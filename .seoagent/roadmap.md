# Content / SEO roadmap — vsevmeste.space

**Глобальный план:** `.seoagent/strategy/global-plan.md` (**v2**, 2026-11-25)

Cluster order: salon-booking (ICP) → autoservice → cafe-qr → compare-crm

## Cluster: salon-booking

- [x] PILLAR  salon — "онлайн запись для салона красоты"
- [x] SUB     kak-nastroit-online-zapis-v-salone
- [x] SUB     zapis-vmesto-whatsapp
- [x] SUB     zapis-dlya-solo-mastera
- [x] LONG_TAIL napominaniya-o-zapisi-klientam
- [x] LONG_TAIL kak-snizit-neprihody-predoplata
- [x] LONG_TAIL kak-nastroit-zapis-neskolkih-masterov

## Cluster: autoservice

- [x] PILLAR  avtoservis
- [x] SUB     online-zapis-v-avtoservise
- [x] SUB     programma-dlya-avtoservisa-chto-vybrat
- [x] LONG_TAIL priemka-v-avtoservise-foto-defektov

## Cluster: cafe-qr

- [x] PILLAR  kafe
- [x] SUB     qr-menyu-dlya-kafe-kak-zapustit
- [x] LONG_TAIL ekran-kuhni-dlya-kafe

## Cluster: compare-crm

- [x] PILLAR  chem-vmeste-otlichaetsya-ot-yclients-i-dikidi
- [x] SUB     chem-vmeste-otlichaetsya-ot-aggregatorov

## Long-tails from cloud briefs

- [x] sinhronizaciya-s-google-i-yandex-kalendarem
- [x] telegram-napominaniya-organizacii

## Done (v1 фазы 0–1 / content) — архив

- [x] GSC sitemap resubmit + Inspection 36 URL (см. audit/phase0.md)
- [x] Deploy hardenings (Caddy fallback + edge OOM protect) `5145097` `4043cf2`
- [x] GSC Request indexing `/salon` `/avtoservis` (ожидаем Indexed)
- [x] Яндекс: токен OK; ручной переобход money URLs **DONE** 2026-11-24
- [x] РСЯ: слот только в блоге — money pages запрещены (`audit/yandex-rsya.md`)
- [x] IndexNow key file + money deepen deploy `8b97de1`
- [x] Deepen spokes + city → money links + keyword-url-map + OKF/llms + homepage SSR
- [x] Phase 4/5 start: city `localNote`; AEO checklist

## Article farm (2026-12-14)

- [x] Queue 24 Suggest-driven topics → `.seoagent/strategy/article-farm-queue.json`
- [x] Scripts: `scripts/blog-farm/{sync-sitemap,publish-from-meta,daily-nudge}.mjs`
- [x] Skills: `search-demand`, `blog-farm` (+ wire content-writer / keyword-research)
- [x] Sitemap rebuild: all on-disk blog HTML (was 15 → 62 URLs)
- [x] Batch 1 published: online-zapis-salon-krasoty-besplatno · programma-dlya-salona-krasoty-besplatno · programma-dlya-avtoservisa-besplatno
- [x] Batch 2 published: online-zapis-klientov-v-salone-krasoty · crm-dlya-salona-krasoty-chto-vybrat · programma-dlya-avtoservisa-android
- [x] Batch 3 published: zakaz-naryad-avtoservis-online · prilozhenie-dlya-zapisi-klientov-besplatno · online-zapis-na-manikyur
- [x] IndexNow + Yandex recrawl for farm URLs (2026-12-15)
- [ ] Daily GH Action `blog-farm.yml` + agent «продолжи ферму» → 3/day until queue empty (15 pending)
- [ ] After each deploy: IndexNow + Yandex recrawl new `/blog/*`

## Next increment (global plan **v2** — фазы A–E)

### A — Index pressure (P0)
- [x] Weekly `seoagent indexing --max 40` (2026-11-25): **23/40 Indexed (57%)**; `/salon` `/avtoservis` `/businesses` = Crawled-not-indexed; `/kafe` Indexed
- [x] GSC Request indexing 2026-11-25: `/salon` + `/avtoservis` + `/businesses` (успешно отправлены); spokes — next quota window
- [x] IndexNow Bing+Yandex 200 (home+money+6 spokes); live SSR: home~309w + money anchors OK; money ~1000–1050 space-words (ниже цели 1200 — следить после Indexed)

### B — Яндекс + Wordstat
- [ ] Вебмастер: разобрать «не индексируется» money + compare
- [ ] Wordstat ключ → топ-30 → обновить `strategy/keyword-url-map.md` + title/H1 align
- [ ] Метрика: цель регистрация + UTM organic

### C — Authority → live
- [ ] Owner email/OTP: LinkCentre, ExactSeek, FWS, Index, BetaList, PeerPush, yourhack, ShareYourStartup Turnstile (см. `outreach-placements.md`)
- [ ] Deploy Verified Tools badge → dofollow; CurlShip verify до `has_badge:true` (retry 2026-11-25: ok but «page could not be fetched»)
- [ ] Live check submitted dirs (SaaSolution, ManyTools, Startup Dope `sdnid_42cc897329174d37b4d49e72`, …); QuestStack retry after 2026-11-26T02:29Z
- [ ] 1 гостевой/мес (Habr outline ready); цель ≥15 referring domains — без PBN

### D — Refresh, не объём
- [ ] 1 refresh/нед thin/not-indexed spokes **после** Indexed pillars
- [ ] Не открывать marketplace/Vsayte SEO-кластер до organic regs из booking

### E — Brand + AEO
- [x] `seoagent facts --mark` 2026-11-25 (HEAD `3ee8b5a`; badge-only source churn)
- [ ] Ежемесячный AEO prompt checklist; RuStore/демо/мини-кейс 1×мес

