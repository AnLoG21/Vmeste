---
domain: vsevmeste.space
origin: https://vsevmeste.space
source_render: false
generated_at: 2026-12-14T14:21:38.810Z
findings: 1
source_evidence: .seoagent/audit/evidence.md
note: >-
  MACHINE-GENERATED findings report derived from the live-crawl evidence.
  The audit (audit/latest.md) BUILDS ON this file — it must carry every
  finding below forward (adding GSC context and prioritization on top),
  never re-derive or truncate the list. Do not hand-edit; re-run
  `seoagent crawl` to regenerate.
---

# Technical findings — vsevmeste.space (from the live crawl)

Derived by code from `.seoagent/audit/evidence.md` (crawled https://vsevmeste.space at 2026-12-14T14:21:38.810Z). Every finding below is **Confirmed** against that evidence. Reporting every one of these is non-negotiable — session economy trims bookkeeping, never findings.

## [Critical] 1 page serves a client-rendered shell — crawlers see no content

**Confirmed** · Evidence: evidence.md § https://vsevmeste.space/s/demo-shop — client-rendered shell

**Check:** `client_rendered_shell`

The server HTML for these pages is (near-)empty — a "Loading…" placeholder or a body with no in-body links. Search engines index what the initial HTML contains, so these pages look blank to crawlers.

Affected URLs:
- https://vsevmeste.space/s/demo-shop

**Why it matters:** A 200 OK with an empty body is treated as a soft 404 and gets deindexed; a content listing rendered this way also hides every page it links to from crawl discovery.

**Suggested fix:** Server-render or pre-render these routes (SSR/SSG/ISR) so the content and links are present in the initial HTML.

## 6 crawled pages are excluded from search on purpose

These pages were captured by the crawl but are held out of the page-scoped findings above: the site itself excludes them from Google, so on-page gaps on them cost no traffic. Listed here so nothing is dropped silently — if one of these should be indexable, that is the finding.

**1 page — canonical points at a different page on this site:**
- https://vsevmeste.space/city

**2 pages — blocked by a robots.txt `Disallow:` rule:**
- https://vsevmeste.space/w/demo-salon
- https://vsevmeste.space/w/demo-avtoinstruktor

**3 pages — not an HTML document (the server sent a non-HTML Content-Type — a web-app manifest, feed, JSON or XML file, not a page):**
- https://vsevmeste.space/downloads/vmeste-android.apk
- https://vsevmeste.space/legal/archive/offer-2026-07-27.md
- https://vsevmeste.space/legal/archive/privacy-2026-08-26.md

## Already present on the live site — never recommend adding these

The crawl confirms the following already exist in the live server HTML. If the repo source lacks any of them, the **repo source is stale — the live page already serves it; reconcile the source** with what is live. Never phrase these as "add X".

- https://vsevmeste.space/ — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Organization, WebSite, SoftwareApplication, BreadcrumbList, FAQPage)
- https://vsevmeste.space/businesses — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (WebPage, BreadcrumbList, SoftwareApplication, FAQPage)
- https://vsevmeste.space/city — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Organization, WebSite, SoftwareApplication, BreadcrumbList, FAQPage)
- https://vsevmeste.space/salon — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (WebPage, BreadcrumbList, SoftwareApplication, FAQPage)
- https://vsevmeste.space/avtoservis — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (WebPage, BreadcrumbList, SoftwareApplication, FAQPage)
- https://vsevmeste.space/avtoinstruktor — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (WebPage, BreadcrumbList, SoftwareApplication, FAQPage)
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
- https://vsevmeste.space/o/demo-salon — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (BeautySalon, BreadcrumbList)
- https://vsevmeste.space/w/demo-salon — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Organization, WebSite, SoftwareApplication, BreadcrumbList, FAQPage)
- https://vsevmeste.space/o/demo-cafe — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Restaurant, BreadcrumbList)
- https://vsevmeste.space/m/demo-cafe — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Restaurant, BreadcrumbList)
- https://vsevmeste.space/o/demo-autoservice — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (LocalBusiness, BreadcrumbList)
- https://vsevmeste.space/o/demo-avtoinstruktor — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (LocalBusiness, BreadcrumbList)
- https://vsevmeste.space/w/demo-avtoinstruktor — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Organization, WebSite, SoftwareApplication, BreadcrumbList, FAQPage)
- https://vsevmeste.space/o/demo-shop — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (LocalBusiness, BreadcrumbList)
- https://vsevmeste.space/s/demo-shop — <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema (Store, BreadcrumbList)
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
