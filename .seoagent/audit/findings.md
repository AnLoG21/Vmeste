---
domain: vsevmeste.space
origin: https://vsevmeste.space
source_render: false
generated_at: 2026-12-11T12:04:25.953Z
findings: 3
source_evidence: .seoagent/audit/evidence.md
note: >-
  MACHINE-GENERATED findings report derived from the live-crawl evidence.
  The audit (audit/latest.md) BUILDS ON this file — it must carry every
  finding below forward (adding GSC context and prioritization on top),
  never re-derive or truncate the list. Do not hand-edit; re-run
  `seoagent crawl` to regenerate.
---

# Technical findings — vsevmeste.space (from the live crawl)

Derived by code from `.seoagent/audit/evidence.md` (crawled https://vsevmeste.space at 2026-12-11T12:04:25.953Z). Every finding below is **Confirmed** against that evidence. Reporting every one of these is non-negotiable — session economy trims bookkeeping, never findings.

## [High] 1 discovered page could not be crawled — evidence is incomplete

**Confirmed** · Evidence: evidence.md § Pages NOT captured

**Check:** `crawl_incomplete`

These URLs were discovered by the crawl (sitemap, nav links, or repo routes) but did not return a usable 2xx response even after retries and a sequential re-fetch. The crawl is INCOMPLETE: every other finding in this report is a lower bound, and no check result exists for these pages — an uncaptured page must never be treated as passing. The crawled pages that link to them are listed under "Linked from" — that is where the broken links are.

Affected URLs:
- https://vsevmeste.space/o/demo-cafe (HTTP 500)

Linked from:
- https://vsevmeste.space/m/demo-cafe

**Why it matters:** Linked or sitemap-listed URLs that error waste crawl budget, break user journeys, and (if they used to rank) bleed accumulated authority — and every page the crawl could not capture is a blind spot in this audit.

**Suggested fix:** Fix or 301-redirect each URL (remove permanently dead ones from the sitemap and internal links); if the failure was network/timeout, re-run `seoagent crawl` to complete the evidence before treating the audit as final.

## [Medium] 1 crawled page is missing from sitemap.xml (80 URLs listed vs 81 pages discovered live)

**Confirmed** · Evidence: evidence.md § sitemap.xml — 80 URLs

**Check:** `sitemap_coverage_gap`

These pages are live and reachable (the crawl fetched them via nav links or discovery) but sitemap.xml does not list them.

Affected URLs:
- https://vsevmeste.space/m/demo-cafe

**Why it matters:** Pages absent from the sitemap depend entirely on link discovery, get crawled less often, and signal an unmaintained sitemap to search engines.

**Suggested fix:** Regenerate the sitemap to include every canonical public URL (prefer a framework-generated sitemap so it stays current), then resubmit it to Search Console.

## [Medium] 1 page has multiple H1s

**Confirmed** · Evidence: evidence.md § Site-wide rollup — Pages with multiple H1s

**Check:** `h1_multiple`

These pages serve more than one `<h1>` in the document, sending conflicting topic signals.

Affected URLs:
- https://vsevmeste.space/

**Why it matters:** A single clear H1 tells crawlers (and AI answer engines) what the page is about; multiple H1s dilute that signal.

**Suggested fix:** Keep exactly one `<h1>` per page and demote the others to `<h2>`/`<h3>`.

## 4 crawled pages are excluded from search on purpose

These pages were captured by the crawl but are held out of the page-scoped findings above: the site itself excludes them from Google, so on-page gaps on them cost no traffic. Listed here so nothing is dropped silently — if one of these should be indexable, that is the finding.

**1 page — blocked by a robots.txt `Disallow:` rule:**
- https://vsevmeste.space/w/demo-salon

**3 pages — not an HTML document (the server sent a non-HTML Content-Type — a web-app manifest, feed, JSON or XML file, not a page):**
- https://vsevmeste.space/downloads/vmeste-android.apk
- https://vsevmeste.space/legal/archive/offer-2026-07-27.md
- https://vsevmeste.space/legal/archive/privacy-2026-08-26.md

## Already present on the live site — never recommend adding these

The crawl confirms the following already exist in the live server HTML. If the repo source lacks any of them, the **repo source is stale — the live page already serves it; reconcile the source** with what is live. Never phrase these as "add X".

- https://vsevmeste.space/ — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Organization, WebSite, SoftwareApplication, BreadcrumbList, FAQPage)
- https://vsevmeste.space/businesses — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (WebPage, BreadcrumbList, SoftwareApplication, FAQPage)
- https://vsevmeste.space/salon — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (WebPage, BreadcrumbList, SoftwareApplication, FAQPage)
- https://vsevmeste.space/avtoservis — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (WebPage, BreadcrumbList, SoftwareApplication, FAQPage)
- https://vsevmeste.space/kafe — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (WebPage, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Blog)
- https://vsevmeste.space/blog/abonementy-i-loyalnost-v-salone — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/analitika-dlya-vladelca-salona — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/besplatnyj-tarif-vmeste-chto-vhodit — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/chaty-i-soobshcheniya-o-zapisi — <title>, meta description, canonical, Open Graph tags, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/chem-vmeste-otlichaetsya-ot-aggregatorov — <title>, meta description, canonical, Open Graph tags, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/chem-vmeste-otlichaetsya-ot-yclients-i-dikidi — <title>, meta description, canonical, Open Graph tags, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/ekran-kuhni-dlya-kafe — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/galereya-i-grafik-organizacii — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/golosovye-napominaniya-o-zapisi — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/individualnaya-avtomatizaciya — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/kabinet-klienta-istoria-vizitov — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/kabinet-sellera-ozon-wildberries — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/kak-dobavit-sotrudnika-i-prava — <title>, meta description, canonical, Open Graph tags, JSON-LD schema (HowTo, Article, BreadcrumbList)
- https://vsevmeste.space/blog/kak-nastroit-intervaly-raboty — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (HowTo, Article, BreadcrumbList)
- https://vsevmeste.space/blog/kak-nastroit-online-zapis-v-salone — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/kak-nastroit-zapis-neskolkih-masterov — <title>, meta description, canonical, Open Graph tags, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/kak-otkryt-demo-kabinet — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (HowTo, Article, BreadcrumbList)
- https://vsevmeste.space/blog/kak-perejti-s-drugoj-crm — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (HowTo, Article, BreadcrumbList)
- https://vsevmeste.space/blog/kak-podelitsya-ssylkoj-zapisi-klientam — <title>, meta description, canonical, Open Graph tags, JSON-LD schema (HowTo, Article, BreadcrumbList)
- https://vsevmeste.space/blog/kak-privlech-klientov-cherez-kartu — <title>, meta description, canonical, Open Graph tags, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/kak-snizit-neprihody-predoplata — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/kak-zapisat-klienta-iz-kabineta — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (HowTo, Article, BreadcrumbList)
- https://vsevmeste.space/blog/kak-zapustit-biznes-na-vmeste-za-15-minut — <title>, meta description, canonical, Open Graph tags, JSON-LD schema (Article, BreadcrumbList, HowTo)
- https://vsevmeste.space/blog/kak-zapustit-vitrinu-magazina — <title>, meta description, canonical, Open Graph tags, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/kalendar-zapisey-v-kabinete — <title>, meta description, canonical, Open Graph tags, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/katalog-uslug-i-ceny — <title>, meta description, canonical, Open Graph tags, JSON-LD schema (HowTo, Article, BreadcrumbList)
- https://vsevmeste.space/blog/menyu-s-foto-i-kbzhu-v-kafe — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/napominaniya-o-zapisi-klientam — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (HowTo, Article, BreadcrumbList)
- https://vsevmeste.space/blog/neskolko-filialov-v-odnom-kabinete — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/ochered-ozhidaniya-esli-net-slotov — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/online-zapis-v-avtoservise — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/oplata-zakazov-v-kafe — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/otzyvy-i-rejting-organizacii — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/plan-zala-i-qr-stolov-v-kafe — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/podtverzhdenie-i-otmena-zapisi — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/priemka-v-avtoservise-foto-defektov — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/prilozhenie-android-dlya-salona — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/programma-dlya-avtoservisa-chto-vybrat — <title>, meta description, canonical, Open Graph tags, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/promokod-na-tarif-biznes — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/publichnaya-stranica-organizacii — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/qr-menyu-dlya-kafe-kak-zapustit — <title>, meta description, canonical, Open Graph tags, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/registraciya-i-podtverzhdenie-email — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (HowTo, Article, BreadcrumbList)
- https://vsevmeste.space/blog/samovyvoz-iz-magazina — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/sinhronizaciya-s-google-i-yandex-kalendarem — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (HowTo, Article, BreadcrumbList)
- https://vsevmeste.space/blog/sms-napominaniya-o-zapisi — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/telegram-napominaniya-organizacii — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/udalenie-akkaunta-i-152-fz — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/uvedomleniya-v-max — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/vidzhet-online-zapisi-na-sajt — <title>, meta description, canonical, Open Graph tags, JSON-LD schema (Article, BreadcrumbList, HowTo)
- https://vsevmeste.space/blog/vin-i-statusy-remonta — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/vkvartire-arenda-i-pokupka — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/vmagazine-poisk-magazinov — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/vmenyu-recepty-i-lenta — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/vmeste-v-moskve — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/vmeste-v-sankt-peterburge — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/blog/whatsapp-ishodyashchie-napominaniya — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/zapis-dlya-solo-mastera — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/zapis-vmesto-whatsapp — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList, FAQPage)
- https://vsevmeste.space/blog/zony-dostavki-na-karte — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Article, BreadcrumbList)
- https://vsevmeste.space/apps — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (WebPage, BreadcrumbList, FAQPage)
- https://vsevmeste.space/android — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (WebPage, BreadcrumbList, SoftwareApplication)
- https://vsevmeste.space/contacts — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Organization, BreadcrumbList, ContactPage)
- https://vsevmeste.space/offer — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (BreadcrumbList, WebPage)
- https://vsevmeste.space/privacy — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (BreadcrumbList, WebPage)
- https://vsevmeste.space/city/moscow — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (CollectionPage, BreadcrumbList, FAQPage)
- https://vsevmeste.space/city/spb — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (CollectionPage, BreadcrumbList, FAQPage)
- https://vsevmeste.space/city/ekaterinburg — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (CollectionPage, BreadcrumbList, FAQPage)
- https://vsevmeste.space/city/kazan — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (CollectionPage, BreadcrumbList, FAQPage)
- https://vsevmeste.space/city/novosibirsk — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (CollectionPage, BreadcrumbList, FAQPage)
- https://vsevmeste.space/city/nizhny — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (CollectionPage, BreadcrumbList, FAQPage)
- https://vsevmeste.space/city/rostov — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (CollectionPage, BreadcrumbList, FAQPage)
- https://vsevmeste.space/city/krasnodar — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (CollectionPage, BreadcrumbList, FAQPage)
- https://vsevmeste.space/city/samara — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (CollectionPage, BreadcrumbList, FAQPage)
- https://vsevmeste.space/city/chelyabinsk — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (CollectionPage, BreadcrumbList, FAQPage)
- https://vsevmeste.space/w/demo-salon — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Organization, WebSite, SoftwareApplication, BreadcrumbList, FAQPage)
- https://vsevmeste.space/m/demo-cafe — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Restaurant, BreadcrumbList)
