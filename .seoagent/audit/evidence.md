---
domain: vsevmeste.space
origin: https://vsevmeste.space
origin_source: live_url
source_render: false
captured_at: 2026-12-14T14:21:38.810Z
pages_crawled: 94
pages_discovered: 94
pages_captured: 94
capture_complete: true
note: >-
  Live-crawl evidence base. Every fact here was fetched from the live site.
  The audit must ground all Confirmed claims on THIS file, never on repo
  source or priors. Do NOT recommend adding schema / robots rules /
  canonical tags that already appear below.
---

# Live-Crawl Evidence — vsevmeste.space

**Crawled origin:** https://vsevmeste.space at 2026-12-14T14:21:38.810Z

## Repo routes not served live (2 — ignored, not pages of this site)

The repo scan inferred these routes from loose files (a top-level `*.html`, a route file), but the live site answers 404/410 for each, the sitemap does not list them and no crawled page links to them. They are NOT pages of this site: they are excluded from every count and finding in this file, and there is nothing to fix, redirect or remove for them. If one of them SHOULD be live, deploy it (or add it to the sitemap) and re-run `seoagent crawl`.

- https://vsevmeste.space/404 — HTTP 404 (repo-inferred, not live)
- https://vsevmeste.space/yandex_84ec889f078f5b2d — HTTP 404 (repo-inferred, not live)

## robots.txt (Confirmed)
- Fetched: HTTP 200
- Disallow rules present: `/*.html$`, `/*.md$`, `/cabinet`, `/settings`, `/subscriptions`, `/organization`, `/cafe`, `/cafe-orders`, `/staff`, `/reviews`, `/bookings`, `/intervals`, `/chats`, `/analytics`, `/map`, `/book`, `/my-bookings`, `/my-reviews`, `/inspections`, `/i/`, `/t/`, `/w/`, `/vmenu`, `/vmagazine`, `/vkvartire`, `/vefire`, `/vsayte`, `/vmagnitol`, `/barrier`, `/shop`, `/services`, `/service-apps`, `/service-catalog`, `/marketplaces`, `/cafe-orders-mine`, `/loyalty`, `/activity`, `/profile`, `/clients`, `/api/`, `/admin`, `/admin/`, `/media/`
- Sitemap declarations: https://vsevmeste.space/sitemap.xml
- Raw contents:
```
User-agent: *
Allow: /
Allow: /llms.txt
Allow: /contacts
Allow: /offer
Allow: /privacy
Allow: /businesses
Allow: /salon
Allow: /avtoservis
Allow: /avtoinstruktor
Allow: /kafe
Allow: /blog
Allow: /blog/
Allow: /apps
Allow: /android
Allow: /o/
Allow: /m/
Allow: /s/
Allow: /city
Allow: /city/
Allow: /legal/

# Дубли HTML-файлов (канонические URL без .html)
Disallow: /*.html$

# Markdown twins — AI assistants may fetch; search bots should not index
User-agent: Googlebot
Disallow: /*.md$

User-agent: Bingbot
Disallow: /*.md$

User-agent: *

# Личный кабинет и приложение — не индексировать
Disallow: /cabinet
Disallow: /settings
Disallow: /subscriptions
Disallow: /organization
Disallow: /cafe
Disallow: /cafe-orders
Disallow: /staff
Disallow: /reviews
Disallow: /bookings
Disallow: /intervals
Disallow: /chats
Disallow: /analytics
Disallow: /map
Disallow: /book
Disallow: /my-bookings
Disallow: /my-reviews
Disallow: /inspections
Disallow: /i/
Disallow: /t/
Disallow: /w/
Disallow: /vmenu
Disallow: /vmagazine
Disallow: /vkvartire
Disallow: /vefire
Disallow: /vsayte
Disallow: /vmagnitol
Disallow: /barrier
Disallow: /shop
Disallow: /services
Disallow: /service-apps
Disallow: /service-catalog
Disallow: /marketplaces
Disallow: /cafe-orders-mine
Disallow: /loyalty
Disallow: /activity
Disallow: /profile
Disallow: /clients
Disallow: /api/
Disallow: /admin
Disallow: /admin/
Disallow: /media/

# Разрешаем файл подтверждения Яндекс.Вебмастера
Allow: /yandex_84ec889f078f5b2d.html

Sitemap: https://vsevmeste.space/sitemap.xml

# disk-gc 2026-12-11T10:50:47.5605979+03:00

# gc2
```

## sitemap.xml (Confirmed)
- **91 URLs**, 59 blog/article posts

## Site-wide rollup (Confirmed)
- **Pages missing canonical:** https://vsevmeste.space/downloads/vmeste-android.apk, https://vsevmeste.space/legal/archive/offer-2026-07-27.md, https://vsevmeste.space/legal/archive/privacy-2026-08-26.md
- **Pages missing meta description:** https://vsevmeste.space/downloads/vmeste-android.apk, https://vsevmeste.space/legal/archive/offer-2026-07-27.md, https://vsevmeste.space/legal/archive/privacy-2026-08-26.md
- **Pages with multiple H1s:** _(none — all pages pass)_
- **Pages with no structured data (zero JSON-LD):** https://vsevmeste.space/downloads/vmeste-android.apk, https://vsevmeste.space/legal/archive/offer-2026-07-27.md, https://vsevmeste.space/legal/archive/privacy-2026-08-26.md
- **Images missing alt:** _(none — every crawled image has an alt attribute)_

## https://vsevmeste.space/
- HTTP 200 · 319 body words
- **title:** Вместе (vsevmeste) — онлайн-запись клиентов и автоматизация бизнеса
- **meta description:** Вместе (vsevmeste.space) — онлайн-запись, каталог услуг и чаты. Запись бесплатно без срока, Бизнес — 990 ₽/мес. Салоны, автосервисы, кафе.
- **h1(s):** `Вместе — платформа для записи и автоматизации бизнеса`
- **canonical:** `https://vsevmeste.space/` (server-rendered)
- **JSON-LD @types present:** `Organization`, `WebSite`, `SoftwareApplication`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:site_name, og:url, og:title, og:description, og:locale, og:image, og:image:alt, og:image:width, og:image:height
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 10 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/businesses
- HTTP 200 · 1236 body words
- **title:** Для бизнеса — онлайн-запись, QR-меню и кабинет | Вместе
- **meta description:** Вместе для салонов, автосервисов и кафе: онлайн-запись без комиссии с визита, QR-меню, чаты, сотрудники. Бесплатный тариф без срока, Бизнес — 990 ₽/мес. Запуск за вечер.
- **h1(s):** `Кабинет для бизнеса: запись, меню, чаты — без комиссии с визита`
- **canonical:** `https://vsevmeste.space/businesses` (server-rendered)
- **JSON-LD @types present:** `WebPage`, `BreadcrumbList`, `SoftwareApplication`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 7 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/city
- HTTP 200 · 319 body words
- **title:** Вместе (vsevmeste) — онлайн-запись клиентов и автоматизация бизнеса
- **meta description:** Вместе (vsevmeste.space) — онлайн-запись, каталог услуг и чаты. Запись бесплатно без срока, Бизнес — 990 ₽/мес. Салоны, автосервисы, кафе.
- **h1(s):** `Вместе — платформа для записи и автоматизации бизнеса`
- **canonical:** `https://vsevmeste.space/` (server-rendered)
- **JSON-LD @types present:** `Organization`, `WebSite`, `SoftwareApplication`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:site_name, og:url, og:title, og:description, og:locale, og:image, og:image:alt, og:image:width, og:image:height
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 10 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/salon
- HTTP 200 · 1221 body words
- **title:** Онлайн-запись для салона красоты — Вместе
- **meta description:** Онлайн-запись для салона красоты: каталог, мастера, чат, карта. Без комиссии с записи. Бесплатно без срока, Бизнес — 990 ₽/мес. Альтернатива YCLIENTS и WhatsApp.
- **h1(s):** `Онлайн-запись для салона красоты`
- **canonical:** `https://vsevmeste.space/salon` (server-rendered)
- **JSON-LD @types present:** `WebPage`, `BreadcrumbList`, `SoftwareApplication`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 7 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/avtoservis
- HTTP 200 · 1206 body words
- **title:** Программа для автосервиса: запись и приёмка — Вместе
- **meta description:** Онлайн-запись в автосервис, VIN и госномер, интерактивная приёмка, статусы ремонта и чат с клиентом. Бесплатный тариф без срока, Бизнес — 990 ₽/мес.
- **h1(s):** `Программа для автосервиса: запись и приёмка`
- **canonical:** `https://vsevmeste.space/avtoservis` (server-rendered)
- **JSON-LD @types present:** `WebPage`, `BreadcrumbList`, `SoftwareApplication`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 7 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/avtoinstruktor
- HTTP 200 · 660 body words
- **title:** Онлайн-запись для автоинструктора — Вместе
- **meta description:** Онлайн-запись для частного автоинструктора: занятия, слоты, напоминания ученикам. Без комиссии. Бесплатно без срока, Бизнес — 990 ₽/мес. Вместо WhatsApp и звонков «есть ли время?».
- **h1(s):** `Онлайн-запись для автоинструктора`
- **canonical:** `https://vsevmeste.space/avtoinstruktor` (server-rendered)
- **JSON-LD @types present:** `WebPage`, `BreadcrumbList`, `SoftwareApplication`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 7 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/kafe
- HTTP 200 · 1188 body words
- **title:** QR-меню и заказы для кафе и ресторанов — Вместе
- **meta description:** План зала, QR и PIN на столы, меню с фото и ккал, заказ за столом / навынос / доставка и оплата онлайн. Бесплатный старт, Бизнес — 990 ₽/мес.
- **h1(s):** `QR-меню и заказы для кафе и ресторанов`
- **canonical:** `https://vsevmeste.space/kafe` (server-rendered)
- **JSON-LD @types present:** `WebPage`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 7 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog
- HTTP 200 · 316 body words
- **title:** Статьи Вместе — гайды для салонов, СТО и кафе
- **meta description:** Практические статьи: онлайн-запись вместо WhatsApp, предоплата и неприходы, QR-меню, сравнение с YCLIENTS и Dikidi. Без воды — к делу.
- **h1(s):** `Статьи для владельцев`
- **canonical:** `https://vsevmeste.space/blog` (server-rendered)
- **JSON-LD @types present:** `Blog` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 62 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/abonementy-i-loyalnost-v-salone
- HTTP 200 · 270 body words
- **title:** Абонементы и лояльность в салоне — пакеты визитов во Вместе
- **meta description:** Как завести абонементы и баллы лояльности в кабинете Вместе: пакеты визитов, списание при записи, напоминание о конце срока. Для салонов красоты и сервисов.
- **h1(s):** `Абонементы и лояльность в салоне`
- **canonical:** `https://vsevmeste.space/blog/abonementy-i-loyalnost-v-salone` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 2 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/analitika-dlya-vladelca-salona
- HTTP 200 · 208 body words
- **title:** Аналитика для владельца салона: выручка, услуги, нагрузка — Вместе
- **meta description:** Что смотреть владельцу салона в аналитике Вместе: динамика записей, популярные услуги, нагрузка мастеров. Решения на цифрах, а не на ощущении «вчера было тихо».
- **h1(s):** `Аналитика для владельца салона`
- **canonical:** `https://vsevmeste.space/blog/analitika-dlya-vladelca-salona` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/besplatnyj-tarif-vmeste-chto-vhodit
- HTTP 200 · 184 body words
- **title:** Бесплатный тариф Вместе: что входит и когда нужен «Бизнес»
- **meta description:** Что даёт бесплатный тариф Вместе без срока: онлайн-запись, каталог, чаты, карта. Чем отличается «Бизнес» за 990 ₽/мес — сотрудники и приоритетная поддержка.
- **h1(s):** `Бесплатный тариф Вместе: что входит`
- **canonical:** `https://vsevmeste.space/blog/besplatnyj-tarif-vmeste-chto-vhodit` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/chaty-i-soobshcheniya-o-zapisi
- HTTP 200 · 217 body words
- **title:** Чаты и сообщения о записи во Вместе — гайд со скринами
- **meta description:** Где чаты с клиентами и шаблоны подтверждения/отмены записи. Скрины кабинета Вместе: Чаты и Организация → сообщения.
- **h1(s):** `Чаты и сообщения о записи: что где настроить`
- **canonical:** `https://vsevmeste.space/blog/chaty-i-soobshcheniya-o-zapisi` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** _(none)_
- **images:** 3 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/chem-vmeste-otlichaetsya-ot-aggregatorov
- HTTP 200 · 329 body words
- **title:** Чем Вместе отличается от агрегаторов записи — блог Вместе
- **meta description:** Агрегатор продаёт витрину чужих объявлений. Вместе — ваш кабинет: запись, чаты, меню, сотрудники и публичная страница. Сравнение без воды.
- **h1(s):** `Чем Вместе отличается от агрегаторов записи`
- **canonical:** `https://vsevmeste.space/blog/chem-vmeste-otlichaetsya-ot-aggregatorov` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** _(none)_
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/chem-vmeste-otlichaetsya-ot-yclients-i-dikidi
- HTTP 200 · 754 body words
- **title:** Вместе vs YCLIENTS и Dikidi: сравнение для салона и сервиса
- **meta description:** Чем Вместе отличается от YCLIENTS и Dikidi: свой кабинет без комиссии с записи, сценарии для салона, автосервиса и QR-меню кафе, бесплатный тариф без срока. Честное сравнение для выбора.
- **h1(s):** `Вместе vs YCLIENTS и Dikidi: что выбрать салону и сервису`
- **canonical:** `https://vsevmeste.space/blog/chem-vmeste-otlichaetsya-ot-yclients-i-dikidi` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** _(none)_
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/ekran-kuhni-dlya-kafe
- HTTP 200 · 181 body words
- **title:** Экран кухни для кафе во Вместе — новые заказы со звуком
- **meta description:** Экран кухни во Вместе: лента новых заказов из QR-меню со звуковым сигналом. Как разгрузить зал и не терять позиции с телефона гостя.
- **h1(s):** `Экран кухни для кафе`
- **canonical:** `https://vsevmeste.space/blog/ekran-kuhni-dlya-kafe` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/galereya-i-grafik-organizacii
- HTTP 200 · 90 body words
- **title:** Галерея, график и контакты организации во Вместе
- **meta description:** Как заполнить профиль организации: адрес, график работы, галерея и контакты. Что видит клиент на публичной странице и зачем это для карты.
- **h1(s):** `Галерея, график и контакты`
- **canonical:** `https://vsevmeste.space/blog/galereya-i-grafik-organizacii` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/golosovye-napominaniya-o-zapisi
- HTTP 200 · 146 body words
- **title:** Голосовые напоминания о записи — исходящие звонки во Вместе
- **meta description:** Голосовой ассистент Вместе: исходящие звонки клиентам с напоминанием о записи и подтверждением на базе Yandex SpeechKit. Когда звонок сильнее SMS и push.
- **h1(s):** `Голосовые напоминания о записи`
- **canonical:** `https://vsevmeste.space/blog/golosovye-napominaniya-o-zapisi` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/individualnaya-avtomatizaciya
- HTTP 200 · 121 body words
- **title:** Индивидуальная автоматизация бизнеса на Вместе — заявка
- **meta description:** Когда готовых сфер мало: заявка на индивидуальную автоматизацию во Вместе. Как оставить контакты, что уточняем и как подключаем сценарий к платформе.
- **h1(s):** `Индивидуальная автоматизация`
- **canonical:** `https://vsevmeste.space/blog/individualnaya-avtomatizaciya` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kabinet-klienta-istoria-vizitov
- HTTP 200 · 125 body words
- **title:** Кабинет клиента во Вместе — история визитов, чат, запись
- **meta description:** Что видит клиент в кабинете Вместе: история визитов, чат с организацией, уведомления и повторная запись. Зачем просить гостей завести аккаунт, а не только ссылку /w/…
- **h1(s):** `Кабинет клиента: история визитов`
- **canonical:** `https://vsevmeste.space/blog/kabinet-klienta-istoria-vizitov` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kabinet-sellera-ozon-wildberries
- HTTP 200 · 136 body words
- **title:** Кабинет селлера Ozon и Wildberries во Вместе — заказы и остатки
- **meta description:** Как вести Ozon и Wildberries в одном кабинете Вместе: ключи площадок, выгрузка товаров, заказы, склады и аналитика без прыжков между личными кабинетами маркетплейсов.
- **h1(s):** `Кабинет селлера Ozon и Wildberries`
- **canonical:** `https://vsevmeste.space/blog/kabinet-sellera-ozon-wildberries` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kak-dobavit-sotrudnika-i-prava
- HTTP 200 · 160 body words
- **title:** Как добавить сотрудника и настроить права — Вместе
- **meta description:** Скрины кабинета: приглашение мастера или администратора, роли и права. Тариф «Бизнес» 990 ₽/мес. Пошагово для салона и сервиса.
- **h1(s):** `Как добавить сотрудника и настроить права`
- **canonical:** `https://vsevmeste.space/blog/kak-dobavit-sotrudnika-i-prava` (server-rendered)
- **JSON-LD @types present:** `HowTo`, `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** _(none)_
- **images:** 2 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kak-nastroit-intervaly-raboty
- HTTP 200 · 157 body words
- **title:** Как настроить интервалы работы и слоты записи во Вместе
- **meta description:** Рабочие интервалы мастеров во Вместе: почему без графика виджет пустой, как задать окна и связать длительность услуг со слотами. Скрины календаря.
- **h1(s):** `Как настроить интервалы работы`
- **canonical:** `https://vsevmeste.space/blog/kak-nastroit-intervaly-raboty` (server-rendered)
- **JSON-LD @types present:** `HowTo`, `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 3 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kak-nastroit-online-zapis-v-salone
- HTTP 200 · 542 body words
- **title:** Как настроить онлайн-запись в салоне красоты — Вместе
- **meta description:** Пошагово: каталог услуг, график мастеров, ссылка для клиентов и карта. Онлайн-запись в салоне без мессенджер-хаоса — на платформе Вместе.
- **h1(s):** `Как настроить онлайн-запись в салоне красоты за один вечер`
- **canonical:** `https://vsevmeste.space/blog/kak-nastroit-online-zapis-v-salone` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 2 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kak-nastroit-zapis-neskolkih-masterov
- HTTP 200 · 337 body words
- **title:** Как настроить запись к нескольким мастерам — Вместе
- **meta description:** Онлайн-запись для салона с несколькими мастерами: роли сотрудников, график, услуги и публичная ссылка. Без отдельного администратора на телефоне.
- **h1(s):** `Как настроить запись к нескольким мастерам`
- **canonical:** `https://vsevmeste.space/blog/kak-nastroit-zapis-neskolkih-masterov` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** _(none)_
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kak-otkryt-demo-kabinet
- HTTP 200 · 130 body words
- **title:** Как открыть демо-кабинет Вместе — салон, автосервис, кафе
- **meta description:** Как попробовать Вместе без регистрации: демо на главной по сферам — салон, автосервис, кафе. Что уже заполнено внутри и как перейти к своей организации.
- **h1(s):** `Как открыть демо-кабинет`
- **canonical:** `https://vsevmeste.space/blog/kak-otkryt-demo-kabinet` (server-rendered)
- **JSON-LD @types present:** `HowTo`, `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kak-perejti-s-drugoj-crm
- HTTP 200 · 359 body words
- **title:** Как перейти с YCLIENTS, Dikidi или WhatsApp на Вместе — чек-лист
- **meta description:** Чек-лист миграции салона на Вместе: параллельный запуск, перенос услуг и графика, новая ссылка клиентам, отключение старой CRM. Без «большого взрыва» в пятницу вечером.
- **h1(s):** `Как перейти с другой CRM на Вместе`
- **canonical:** `https://vsevmeste.space/blog/kak-perejti-s-drugoj-crm` (server-rendered)
- **JSON-LD @types present:** `HowTo`, `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kak-podelitsya-ssylkoj-zapisi-klientam
- HTTP 200 · 230 body words
- **title:** Как поделиться ссылкой записи с клиентами — Вместе
- **meta description:** Где взять ссылку /w/… и iframe виджета в кабинете Вместе: скрины настроек организации и публичной записи. Отправьте клиентам или вставьте на сайт.
- **h1(s):** `Как поделиться ссылкой записи с клиентами`
- **canonical:** `https://vsevmeste.space/blog/kak-podelitsya-ssylkoj-zapisi-klientam` (server-rendered)
- **JSON-LD @types present:** `HowTo`, `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** _(none)_
- **images:** 3 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kak-privlech-klientov-cherez-kartu
- HTTP 200 · 234 body words
- **title:** Как привлечь клиентов через карту организаций — Вместе
- **meta description:** Как попасть на карту Вместе и получать клиентов рядом: адрес, сфера, фото, запись с карточки. Советы для салонов, СТО и кафе в Москве и СПб.
- **h1(s):** `Как привлечь клиентов через карту организаций`
- **canonical:** `https://vsevmeste.space/blog/kak-privlech-klientov-cherez-kartu` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** _(none)_
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kak-snizit-neprihody-predoplata
- HTTP 200 · 401 body words
- **title:** Как снизить неприходы: предоплата при онлайн-записи — Вместе
- **meta description:** Частичная или полная предоплата записи через ЮKassa, Т‑Банк, CloudPayments или Robokassa. Как включить процент предоплаты в кабинете Вместе и меньше пустых слотов.
- **h1(s):** `Как снизить неприходы: предоплата при онлайн-записи`
- **canonical:** `https://vsevmeste.space/blog/kak-snizit-neprihody-predoplata` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kak-zapisat-klienta-iz-kabineta
- HTTP 200 · 204 body words
- **title:** Как записать клиента из кабинета — звонок и walk-in во Вместе
- **meta description:** Не все клиенты жмут /w/… сами: звонок, walk-in, перенос. Как администратору создать запись в кабинете Вместе — слот, услуга, клиент — и не разъезжаться с онлайн-виджетом.
- **h1(s):** `Как записать клиента из кабинета`
- **canonical:** `https://vsevmeste.space/blog/kak-zapisat-klienta-iz-kabineta` (server-rendered)
- **JSON-LD @types present:** `HowTo`, `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 2 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kak-zapustit-biznes-na-vmeste-za-15-minut
- HTTP 200 · 363 body words
- **title:** Как запустить бизнес на Вместе за 15 минут — чек-лист
- **meta description:** Пошаговый чек-лист: регистрация организации, каталог услуг или меню, ссылка клиентам. Онлайн-запись бесплатно без срока. Для салона, автосервиса и кафе.
- **h1(s):** `Как запустить бизнес на Вместе за 15 минут`
- **canonical:** `https://vsevmeste.space/blog/kak-zapustit-biznes-na-vmeste-za-15-minut` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `HowTo` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** _(none)_
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kak-zapustit-vitrinu-magazina
- HTTP 200 · 196 body words
- **title:** Как запустить интернет-витрину магазина онлайн — Вместе
- **meta description:** Как открыть публичную витрину магазина на Вместе: каталог, самовывоз и доставка, ссылка /s/… без отдельного сайта. Для салонов, СТО и магазинов.
- **h1(s):** `Как запустить интернет-витрину магазина онлайн`
- **canonical:** `https://vsevmeste.space/blog/kak-zapustit-vitrinu-magazina` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** _(none)_
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/kalendar-zapisey-v-kabinete
- HTTP 200 · 199 body words
- **title:** Календарь записей в кабинете Вместе — где смотреть и бронировать
- **meta description:** Гайд со скринами: вкладка «Записи», календарь интервалов, ручная бронь клиента. Как вести день салона или сервиса во Вместе.
- **h1(s):** `Календарь записей в кабинете: что где лежит`
- **canonical:** `https://vsevmeste.space/blog/kalendar-zapisey-v-kabinete` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** _(none)_
- **images:** 3 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/katalog-uslug-i-ceny
- HTTP 200 · 346 body words
- **title:** Каталог услуг и цены во Вместе — как настроить
- **meta description:** Скрины: Меню → Услуги и категории. Загрузка шаблона сферы, цены, длительность, лояльность и абонементы. Для салона и сервиса.
- **h1(s):** `Каталог услуг и цены: как настроить за вечер`
- **canonical:** `https://vsevmeste.space/blog/katalog-uslug-i-ceny` (server-rendered)
- **JSON-LD @types present:** `HowTo`, `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** _(none)_
- **images:** 2 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/menyu-s-foto-i-kbzhu-v-kafe
- HTTP 200 · 100 body words
- **title:** Меню кафе с фото, новинками и кБЖУ во Вместе
- **meta description:** Как оформить меню кафе во Вместе: фото блюд, блок новинок, кБЖУ. Гость видит состав до заказа по QR — выше средний чек и меньше вопросов официанту.
- **h1(s):** `Меню с фото, новинками и кБЖУ`
- **canonical:** `https://vsevmeste.space/blog/menyu-s-foto-i-kbzhu-v-kafe` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 2 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/napominaniya-o-zapisi-klientam
- HTTP 200 · 387 body words
- **title:** Напоминания о записи клиентам — email, чат, мессенджеры — Вместе
- **meta description:** Как включить напоминания о записи во Вместе: email клиенту, сообщения в кабинете, исходящие алерты. Меньше забытых визитов без ручных SMS администратору.
- **h1(s):** `Напоминания о записи клиентам`
- **canonical:** `https://vsevmeste.space/blog/napominaniya-o-zapisi-klientam` (server-rendered)
- **JSON-LD @types present:** `HowTo`, `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 3 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/neskolko-filialov-v-odnom-kabinete
- HTTP 200 · 194 body words
- **title:** Несколько филиалов в одном кабинете — адреса и запись во Вместе
- **meta description:** Как вести несколько точек салона или сервиса в одной организации Вместе: адреса филиалов, карта, ссылка записи и сотрудники без отдельных CRM на каждую точку.
- **h1(s):** `Несколько филиалов в одном кабинете`
- **canonical:** `https://vsevmeste.space/blog/neskolko-filialov-v-odnom-kabinete` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/ochered-ozhidaniya-esli-net-slotov
- HTTP 200 · 202 body words
- **title:** Очередь ожидания, если нет свободных слотов — лист ожидания во Вместе
- **meta description:** Что делать, когда у мастера нет окон: лист ожидания во Вместе. Клиент встаёт в очередь, вы предлагаете слот при отмене — без хаоса в личных сообщениях.
- **h1(s):** `Очередь ожидания, если нет свободных слотов`
- **canonical:** `https://vsevmeste.space/blog/ochered-ozhidaniya-esli-net-slotov` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/online-zapis-v-avtoservise
- HTTP 200 · 273 body words
- **title:** Онлайн-запись в автосервисе: слоты, посты, ссылка клиентам — Вместе
- **meta description:** Как запустить онлайн-запись в автосервисе на Вместе: услуги и длительность, график постов, ссылка /w/… вместо «перезвоните». Чек-лист на один вечер.
- **h1(s):** `Онлайн-запись в автосервисе`
- **canonical:** `https://vsevmeste.space/blog/online-zapis-v-avtoservise` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/oplata-zakazov-v-kafe
- HTTP 200 · 164 body words
- **title:** Оплата заказов в кафе по QR во Вместе — меню и эквайринг
- **meta description:** Как принять оплату заказа из QR-меню кафе на Вместе: эквайринг организации, онлайн-оплата без очереди к кассе, связка с гостевым меню.
- **h1(s):** `Оплата заказов в кафе по QR`
- **canonical:** `https://vsevmeste.space/blog/oplata-zakazov-v-kafe` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 3 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/otzyvy-i-rejting-organizacii
- HTTP 200 · 134 body words
- **title:** Отзывы и рейтинг организации во Вместе — доверие с карты
- **meta description:** Как работают отзывы и рейтинг организаций на Вместе: зачем они на публичной странице и карте, как отвечать в чате и что усиливает доверие новым клиентам.
- **h1(s):** `Отзывы и рейтинг организации`
- **canonical:** `https://vsevmeste.space/blog/otzyvy-i-rejting-organizacii` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/plan-zala-i-qr-stolov-v-kafe
- HTTP 200 · 126 body words
- **title:** План зала и QR-карточки столов в кафе — Вместе
- **meta description:** Как настроить план зала кафе во Вместе: QR и PIN столов, печать карточек, заказ с конкретного места. Связка с меню и статусами.
- **h1(s):** `План зала и QR-карточки столов`
- **canonical:** `https://vsevmeste.space/blog/plan-zala-i-qr-stolov-v-kafe` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 2 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/podtverzhdenie-i-otmena-zapisi
- HTTP 200 · 149 body words
- **title:** Подтверждение и отмена записи во Вместе — статусы в кабинете
- **meta description:** Как работают подтверждение и отмена записи во Вместе: статусы в календаре и чате, уведомления клиенту, освобождение слота для онлайн-виджета.
- **h1(s):** `Подтверждение и отмена записи`
- **canonical:** `https://vsevmeste.space/blog/podtverzhdenie-i-otmena-zapisi` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 2 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/priemka-v-avtoservise-foto-defektov
- HTTP 200 · 185 body words
- **title:** Приёмка в автосервисе: фото дефектов, согласование, акт — Вместе
- **meta description:** Интерактивная приёмка во Вместе для сервисных центров: фото дефектов, согласование с клиентом, акт и заказ-наряд. Меньше споров «так уже было».
- **h1(s):** `Приёмка в автосервисе: фото дефектов`
- **canonical:** `https://vsevmeste.space/blog/priemka-v-avtoservise-foto-defektov` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/prilozhenie-android-dlya-salona
- HTTP 200 · 174 body words
- **title:** Приложение Android для салона: push о записях и виджет — Вместе
- **meta description:** Зачем салону приложение Вместе на Android: push о новых записях, виджет на рабочий стол, установка из RuStore. Чем ярлык с сайта отличается от приложения.
- **h1(s):** `Приложение Android для салона`
- **canonical:** `https://vsevmeste.space/blog/prilozhenie-android-dlya-salona` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/programma-dlya-avtoservisa-chto-vybrat
- HTTP 200 · 396 body words
- **title:** Программа для автосервиса: на что смотреть при выборе — Вместе
- **meta description:** Чек-лист выбора программы для СТО: запись, VIN, приёмка, статусы ремонта, чат с клиентом. Как Вместе закрывает цепочку от слота до «готово».
- **h1(s):** `Программа для автосервиса: на что смотреть при выборе`
- **canonical:** `https://vsevmeste.space/blog/programma-dlya-avtoservisa-chto-vybrat` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** _(none)_
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/promokod-na-tarif-biznes
- HTTP 200 · 124 body words
- **title:** Промокод на тариф «Бизнес» во Вместе — как применить
- **meta description:** Как оплатить тариф «Бизнес» во Вместе через ЮKassa и куда ввести промокод. Чем «Бизнес» отличается от бесплатного и что с возвратом при отмене.
- **h1(s):** `Промокод на тариф «Бизнес»`
- **canonical:** `https://vsevmeste.space/blog/promokod-na-tarif-biznes` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/publichnaya-stranica-organizacii
- HTTP 200 · 152 body words
- **title:** Публичная страница организации во Вместе — карточка, запись, доверие
- **meta description:** Как оформить публичную карточку организации на Вместе: название, адрес, услуги, ссылка записи. Чем страница отличается от виджета /w/… и зачем она нужна для карты.
- **h1(s):** `Публичная страница организации`
- **canonical:** `https://vsevmeste.space/blog/publichnaya-stranica-organizacii` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/qr-menyu-dlya-kafe-kak-zapustit
- HTTP 200 · 392 body words
- **title:** QR-меню для кафе: как запустить без приложения для гостя — Вместе
- **meta description:** Как сделать QR-меню в кафе: план зала, PIN стола, карточки блюд, заказ за столом / навынос / доставка. Без установки приложения гостем — на Вместе.
- **h1(s):** `QR-меню для кафе: как запустить без приложения для гостя`
- **canonical:** `https://vsevmeste.space/blog/qr-menyu-dlya-kafe-kak-zapustit` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** _(none)_
- **images:** 3 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/registraciya-i-podtverzhdenie-email
- HTTP 200 · 98 body words
- **title:** Регистрация и подтверждение email во Вместе — быстрый старт
- **meta description:** Как зарегистрироваться во Вместе: email, письмо подтверждения, вход в кабинет. Что делать, если письма нет в «Входящих», и чем регистрация отличается от демо.
- **h1(s):** `Регистрация и подтверждение email`
- **canonical:** `https://vsevmeste.space/blog/registraciya-i-podtverzhdenie-email` (server-rendered)
- **JSON-LD @types present:** `HowTo`, `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/samovyvoz-iz-magazina
- HTTP 200 · 85 body words
- **title:** Самовывоз из магазина во Вместе — витрина, склад, заказ
- **meta description:** Как настроить самовывоз во Вместе: витрина, склад, заказ без курьера. Когда самовывоз выгоднее доставки и как сочетать с зонами на карте.
- **h1(s):** `Самовывоз из магазина`
- **canonical:** `https://vsevmeste.space/blog/samovyvoz-iz-magazina` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/sinhronizaciya-s-google-i-yandex-kalendarem
- HTTP 200 · 318 body words
- **title:** Синхронизация с Google и Яндекс Календарём — ICS из Вместе
- **meta description:** Как подписаться на расписание Вместе в Google Calendar и Яндекс Календаре по ICS-ссылке из настроек организации. Расписание ведёте в кабинете — слоты видны на телефоне.
- **h1(s):** `Синхронизация с Google и Яндекс Календарём`
- **canonical:** `https://vsevmeste.space/blog/sinhronizaciya-s-google-i-yandex-kalendarem` (server-rendered)
- **JSON-LD @types present:** `HowTo`, `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 2 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/sms-napominaniya-o-zapisi
- HTTP 200 · 164 body words
- **title:** SMS-напоминания о записи через SMS.ru — Вместе
- **meta description:** Как включить исходящие SMS о записи во Вместе через SMS.ru: ключ платформы или свой api_id организации. Когда SMS нужнее push и мессенджеров.
- **h1(s):** `SMS-напоминания о записи`
- **canonical:** `https://vsevmeste.space/blog/sms-napominaniya-o-zapisi` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/telegram-napominaniya-organizacii
- HTTP 200 · 273 body words
- **title:** Telegram-напоминания для салона во Вместе — исходящие алерты
- **meta description:** Как работают Telegram-алерты во Вместе: исходящие напоминания о записи в чат организации и клиенту при привязанном боте. Чем это отличается от полноценного Telegram-чата.
- **h1(s):** `Telegram-напоминания для салона`
- **canonical:** `https://vsevmeste.space/blog/telegram-napominaniya-organizacii` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 2 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/udalenie-akkaunta-i-152-fz
- HTTP 200 · 124 body words
- **title:** Удаление аккаунта и 152‑ФЗ во Вместе — согласия и cookies
- **meta description:** Как во Вместе устроены согласия 152‑ФЗ, cookies/Метрика и удаление аккаунта. Где читать политику и оферту, что происходит с данными при выходе из сервиса.
- **h1(s):** `Удаление аккаунта и 152‑ФЗ`
- **canonical:** `https://vsevmeste.space/blog/udalenie-akkaunta-i-152-fz` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/uvedomleniya-v-max
- HTTP 200 · 115 body words
- **title:** Уведомления в MAX для организации во Вместе
- **meta description:** Исходящие уведомления о записи в MAX-бот: token и chat id организации во Вместе. Когда имеет смысл подключать MAX рядом с Telegram и SMS.
- **h1(s):** `Уведомления в MAX`
- **canonical:** `https://vsevmeste.space/blog/uvedomleniya-v-max` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/vidzhet-online-zapisi-na-sajt
- HTTP 200 · 481 body words
- **title:** Виджет онлайн-записи на сайт салона или сервиса — Вместе
- **meta description:** Как встроить виджет онлайн-записи Вместе на свой сайт: ссылка /w/…, для кого подходит, чем отличается от переписки в мессенджере. Без разработчика за вечер.
- **h1(s):** `Виджет онлайн-записи на сайт: как подключить без разработчика`
- **canonical:** `https://vsevmeste.space/blog/vidzhet-online-zapisi-na-sajt` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `HowTo` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** _(none)_
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/vin-i-statusy-remonta
- HTTP 200 · 107 body words
- **title:** VIN и статусы ремонта в автосервисе во Вместе
- **meta description:** Как вести автомобиль в кабинете Вместе: VIN, статусы ремонта, связка с записью на пост и приёмкой с фото дефектов. Прозрачность для клиента без звонков «ну как там моя машина?».
- **h1(s):** `VIN и статусы ремонта`
- **canonical:** `https://vsevmeste.space/blog/vin-i-statusy-remonta` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/vkvartire-arenda-i-pokupka
- HTTP 200 · 91 body words
- **title:** Вквартире — аренда и покупка: лента и карта во Вместе
- **meta description:** Сервис Вквартире в экосистеме Вместе: подбор квартир для аренды и покупки — лента с фото, карта с ценами, фильтр удалённости от точки или метро, избранное.
- **h1(s):** `Вквартире — аренда и покупка`
- **canonical:** `https://vsevmeste.space/blog/vkvartire-arenda-i-pokupka` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/vmagazine-poisk-magazinov
- HTTP 200 · 83 body words
- **title:** Вмагазине — поиск магазинов, избранное и заказы во Вместе
- **meta description:** Сервис Вмагазине в экосистеме Вместе: поиск витрин рядом, избранное и история заказов с самовывозом и доставкой. Чем отличается от кабинета селлера и своей витрины.
- **h1(s):** `Вмагазине — поиск магазинов`
- **canonical:** `https://vsevmeste.space/blog/vmagazine-poisk-magazinov` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/vmenyu-recepty-i-lenta
- HTTP 200 · 94 body words
- **title:** Вменю — рецепты, лента и книга внутри Вместе
- **meta description:** Что такое Вменю в экосистеме Вместе: социальная сеть рецептов — лента, личная книга, подписки, чаты и редактор с импортом с популярных сайтов.
- **h1(s):** `Вменю — рецепты и лента`
- **canonical:** `https://vsevmeste.space/blog/vmenyu-recepty-i-lenta` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/vmeste-v-moskve
- HTTP 200 · 116 body words
- **title:** Вместе в Москве — онлайн-запись, карта организаций, кафе
- **meta description:** Вместе в Москве: салоны, автосервисы и кафе на одной платформе — онлайн-запись, карта организаций, QR-меню. Городская страница и как подключить свой бизнес.
- **h1(s):** `Вместе в Москве`
- **canonical:** `https://vsevmeste.space/blog/vmeste-v-moskve` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/vmeste-v-sankt-peterburge
- HTTP 200 · 95 body words
- **title:** Вместе в Санкт-Петербурге — онлайн-запись и карта организаций
- **meta description:** Вместе в Санкт-Петербурге: салоны, автосервисы и кафе — онлайн-запись, карта организаций, QR-меню. Городская страница и как подключить свой бизнес в СПб.
- **h1(s):** `Вместе в Санкт-Петербурге`
- **canonical:** `https://vsevmeste.space/blog/vmeste-v-sankt-peterburge` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/whatsapp-ishodyashchie-napominaniya
- HTTP 200 · 127 body words
- **title:** WhatsApp-напоминания о записи через Green-API — Вместе
- **meta description:** Исходящие WhatsApp-напоминания во Вместе через ваши ключи Green-API. Чем это отличается от записи в личном чате и входящего WhatsApp-диалога.
- **h1(s):** `WhatsApp-напоминания через Green-API`
- **canonical:** `https://vsevmeste.space/blog/whatsapp-ishodyashchie-napominaniya` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/zapis-dlya-solo-mastera
- HTTP 200 · 361 body words
- **title:** Онлайн-запись для соло-мастера: без администратора и тяжёлой CRM — Вместе
- **meta description:** Как мастеру на себя запустить онлайн-запись во Вместе: услуги, свой график, ссылка /w/… в шапке соцсетей. Без абонентки «на салон» и без администратора в штате.
- **h1(s):** `Онлайн-запись для соло-мастера`
- **canonical:** `https://vsevmeste.space/blog/zapis-dlya-solo-mastera` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/zapis-vmesto-whatsapp
- HTTP 200 · 479 body words
- **title:** Онлайн-запись вместо WhatsApp: как уйти от переписки «есть окошко?» — Вместе
- **meta description:** Почему запись через WhatsApp тормозит салон и как за вечер заменить её ссылкой /w/… во Вместе: каталог, слоты, шаринг клиентам, без тяжёлой CRM.
- **h1(s):** `Онлайн-запись вместо WhatsApp`
- **canonical:** `https://vsevmeste.space/blog/zapis-vmesto-whatsapp` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/blog/zony-dostavki-na-karte
- HTTP 200 · 122 body words
- **title:** Зоны доставки на карте — полигоны, цена и минимум во Вместе
- **meta description:** Как задать зоны доставки во Вместе: полигоны на карте, отдельная цена и минимум заказа по зоне. Для кафе, магазина и самовывоза рядом с доставкой.
- **h1(s):** `Зоны доставки на карте`
- **canonical:** `https://vsevmeste.space/blog/zony-dostavki-na-karte` (server-rendered)
- **JSON-LD @types present:** `Article`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/apps
- HTTP 200 · 176 body words
- **title:** Сервисы платформы — Вменю, Вмагазине, Вквартире | Вместе
- **meta description:** Микросервисы Вместе: Вменю (рецепты), Вмагазине (витрины), Вквартире (жильё) и голосовой ассистент. Один аккаунт, без отдельных регистраций.
- **h1(s):** `Сервисы платформы Вместе`
- **canonical:** `https://vsevmeste.space/apps` (server-rendered)
- **JSON-LD @types present:** `WebPage`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/android
- HTTP 200 · 112 body words
- **title:** Скачать Android-приложение Вместе — RuStore и APK
- **meta description:** Приложение Вместе в RuStore: системные push и виджет записей. Ярлык «На экран Домой» из Chrome — это сайт, не приложение. Есть запасной APK.
- **h1(s):** `Приложение для Android`
- **canonical:** `https://vsevmeste.space/android` (server-rendered)
- **JSON-LD @types present:** `WebPage`, `BreadcrumbList`, `SoftwareApplication` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/contacts
- HTTP 200 · 122 body words
- **title:** Контакты и реквизиты — Вместе
- **meta description:** Контакты и реквизиты сервиса Вместе: самозанятый Логинов А.А., ИНН 971500759750, Москва.
- **h1(s):** `Контакты и реквизиты`
- **canonical:** `https://vsevmeste.space/contacts` (server-rendered)
- **JSON-LD @types present:** `Organization`, `BreadcrumbList`, `ContactPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/offer
- HTTP 200 · 262 body words
- **title:** Публичная оферта — Вместе
- **meta description:** Публичная оферта сервиса Вместе: условия подписки, тарифы, порядок оказания услуг.
- **h1(s):** `Публичная оферта`
- **canonical:** `https://vsevmeste.space/offer` (server-rendered)
- **JSON-LD @types present:** `BreadcrumbList`, `WebPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 1 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/privacy
- HTTP 200 · 206 body words
- **title:** Политика конфиденциальности — Вместе
- **meta description:** Политика конфиденциальности сервиса Вместе: обработка персональных данных пользователей.
- **h1(s):** `Политика конфиденциальности`
- **canonical:** `https://vsevmeste.space/privacy` (server-rendered)
- **JSON-LD @types present:** `BreadcrumbList`, `WebPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:url, og:title, og:description, og:locale, og:image
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/o/demo-salon
- HTTP 200 · 44 body words
- **title:** Студия «Линия» — Салон красоты
- **meta description:** Демо-организация. Можно нажимать, создавать записи и услуги — при выходе всё вернётся.
- **h1(s):** `Студия «Линия»`
- **canonical:** `https://vsevmeste.space/o/demo-salon` (server-rendered)
- **JSON-LD @types present:** `BeautySalon`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/w/demo-salon
- HTTP 200 · 319 body words
- **title:** Вместе (vsevmeste) — онлайн-запись клиентов и автоматизация бизнеса
- **meta description:** Вместе (vsevmeste.space) — онлайн-запись, каталог услуг и чаты. Запись бесплатно без срока, Бизнес — 990 ₽/мес. Салоны, автосервисы, кафе.
- **h1(s):** `Вместе — платформа для записи и автоматизации бизнеса`
- **canonical:** `https://vsevmeste.space/` (server-rendered)
- **JSON-LD @types present:** `Organization`, `WebSite`, `SoftwareApplication`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:site_name, og:url, og:title, og:description, og:locale, og:image, og:image:alt, og:image:width, og:image:height
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 10 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/o/demo-cafe
- HTTP 200 · 41 body words
- **title:** Кафе «Вместе» — Кафе и рестораны
- **meta description:** Демо-организация. Можно нажимать, создавать записи и услуги — при выходе всё вернётся.
- **h1(s):** `Кафе «Вместе»`
- **canonical:** `https://vsevmeste.space/o/demo-cafe` (server-rendered)
- **JSON-LD @types present:** `Restaurant`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/m/demo-cafe
- HTTP 200 · 21 body words
- **title:** Кафе «Вместе» — меню онлайн | Вместе
- **meta description:** Меню «Кафе «Вместе»»: Москва, Пятницкая ул., 18. Заказ онлайн через Вместе.
- **h1(s):** `Кафе «Вместе» — меню`
- **canonical:** `https://vsevmeste.space/m/demo-cafe` (server-rendered)
- **JSON-LD @types present:** `Restaurant`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/o/demo-autoservice
- HTTP 200 · 44 body words
- **title:** Автосервис «Мотор» — Автосервис
- **meta description:** Демо-организация. Можно нажимать, создавать записи и услуги — при выходе всё вернётся.
- **h1(s):** `Автосервис «Мотор»`
- **canonical:** `https://vsevmeste.space/o/demo-autoservice` (server-rendered)
- **JSON-LD @types present:** `LocalBusiness`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/o/demo-avtoinstruktor
- HTTP 200 · 44 body words
- **title:** Инструктор «Курс» — Автоинструктор
- **meta description:** Демо-организация. Можно нажимать, создавать записи и услуги — при выходе всё вернётся.
- **h1(s):** `Инструктор «Курс»`
- **canonical:** `https://vsevmeste.space/o/demo-avtoinstruktor` (server-rendered)
- **JSON-LD @types present:** `LocalBusiness`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/w/demo-avtoinstruktor
- HTTP 200 · 319 body words
- **title:** Вместе (vsevmeste) — онлайн-запись клиентов и автоматизация бизнеса
- **meta description:** Вместе (vsevmeste.space) — онлайн-запись, каталог услуг и чаты. Запись бесплатно без срока, Бизнес — 990 ₽/мес. Салоны, автосервисы, кафе.
- **h1(s):** `Вместе — платформа для записи и автоматизации бизнеса`
- **canonical:** `https://vsevmeste.space/` (server-rendered)
- **JSON-LD @types present:** `Organization`, `WebSite`, `SoftwareApplication`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:site_name, og:url, og:title, og:description, og:locale, og:image, og:image:alt, og:image:width, og:image:height
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 10 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/o/demo-shop
- HTTP 200 · 44 body words
- **title:** Магазин «Полка рядом» — Магазины
- **meta description:** Демо-организация. Можно нажимать, создавать записи и услуги — при выходе всё вернётся.
- **h1(s):** `Магазин «Полка рядом»`
- **canonical:** `https://vsevmeste.space/o/demo-shop` (server-rendered)
- **JSON-LD @types present:** `LocalBusiness`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/s/demo-shop
- HTTP 200 · 25 body words
- **title:** Магазин «Полка рядом» — магазин онлайн | Вместе
- **meta description:** Витрина «Магазин «Полка рядом»», Москва, ул. Арбат, 12. Заказ онлайн через Вместе.
- **h1(s):** `Магазин «Полка рядом» — магазин`
- **canonical:** `https://vsevmeste.space/s/demo-shop` (server-rendered)
- **JSON-LD @types present:** `Store`, `BreadcrumbList` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **⚠ client-rendered shell:** server HTML has 25 words and 0 in-body links — crawlers can't see the content (Confirmed). Any on-page data (counts, listings) is Likely/Hypothesis, not Confirmed.
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/city/moscow
- HTTP 200 · 199 body words
- **title:** Вместе в Москве — онлайн-запись, кафе и сервисы | vsevmeste
- **meta description:** Платформа Вместе (vsevmeste.space) в Москве: онлайн-запись в салоны и автосервисы, меню кафе по QR, карта организаций рядом с вами.
- **h1(s):** `Вместе · Москва`
- **canonical:** `https://vsevmeste.space/city/moscow` (server-rendered)
- **JSON-LD @types present:** `CollectionPage`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/city/spb
- HTTP 200 · 208 body words
- **title:** Вместе в Санкт-Петербурге — онлайн-запись и кафе | vsevmeste
- **meta description:** Вместе (vsevmeste.space) в Санкт-Петербурге: запись в салоны и автосервисы, меню ресторанов, карта локального бизнеса и чаты с клиентами.
- **h1(s):** `Вместе · Санкт-Петербург`
- **canonical:** `https://vsevmeste.space/city/spb` (server-rendered)
- **JSON-LD @types present:** `CollectionPage`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/city/ekaterinburg
- HTTP 200 · 190 body words
- **title:** Вместе в Екатеринбурге — онлайн-запись и QR-меню | vsevmeste
- **meta description:** Вместе в Екатеринбурге: запись в салоны и автосервисы, меню кафе по QR, карта организаций и чаты с клиентами.
- **h1(s):** `Вместе · Екатеринбург`
- **canonical:** `https://vsevmeste.space/city/ekaterinburg` (server-rendered)
- **JSON-LD @types present:** `CollectionPage`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/city/kazan
- HTTP 200 · 198 body words
- **title:** Вместе в Казани — запись в салоны и автосервисы | vsevmeste
- **meta description:** Платформа Вместе в Казани: онлайн-запись, карта организаций, QR-меню для кафе и чаты с клиентами без комиссии с записи.
- **h1(s):** `Вместе · Казань`
- **canonical:** `https://vsevmeste.space/city/kazan` (server-rendered)
- **JSON-LD @types present:** `CollectionPage`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/city/novosibirsk
- HTTP 200 · 202 body words
- **title:** Вместе в Новосибирске — онлайн-запись и карта бизнеса | vsevmeste
- **meta description:** Вместе в Новосибирске: салоны, автосервисы и кафе на одной платформе — запись, QR-меню, чаты и карта организаций.
- **h1(s):** `Вместе · Новосибирск`
- **canonical:** `https://vsevmeste.space/city/novosibirsk` (server-rendered)
- **JSON-LD @types present:** `CollectionPage`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/city/nizhny
- HTTP 200 · 199 body words
- **title:** Вместе в Нижнем Новгороде — запись и QR-меню | vsevmeste
- **meta description:** Вместе в Нижнем Новгороде: онлайн-запись для салонов и автосервисов, QR-меню кафе, карта и чаты с клиентами.
- **h1(s):** `Вместе · Нижний Новгород`
- **canonical:** `https://vsevmeste.space/city/nizhny` (server-rendered)
- **JSON-LD @types present:** `CollectionPage`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/city/rostov
- HTTP 200 · 198 body words
- **title:** Вместе в Ростове-на-Дону — онлайн-запись и кафе | vsevmeste
- **meta description:** Вместе в Ростове-на-Дону: запись в салоны и автосервисы, QR-меню кафе, карта организаций и чаты с клиентами.
- **h1(s):** `Вместе · Ростов-на-Дону`
- **canonical:** `https://vsevmeste.space/city/rostov` (server-rendered)
- **JSON-LD @types present:** `CollectionPage`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/city/krasnodar
- HTTP 200 · 181 body words
- **title:** Вместе в Краснодаре — запись, QR-меню и карта | vsevmeste
- **meta description:** Вместе в Краснодаре: онлайн-запись для салонов и автосервисов, меню кафе по QR, карта и чаты с клиентами.
- **h1(s):** `Вместе · Краснодар`
- **canonical:** `https://vsevmeste.space/city/krasnodar` (server-rendered)
- **JSON-LD @types present:** `CollectionPage`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/city/samara
- HTTP 200 · 190 body words
- **title:** Вместе в Самаре — онлайн-запись и сервисы | vsevmeste
- **meta description:** Вместе в Самаре: запись в салоны и автосервисы, QR-меню кафе, карта локального бизнеса и уведомления клиентам.
- **h1(s):** `Вместе · Самара`
- **canonical:** `https://vsevmeste.space/city/samara` (server-rendered)
- **JSON-LD @types present:** `CollectionPage`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/city/chelyabinsk
- HTTP 200 · 186 body words
- **title:** Вместе в Челябинске — онлайн-запись и QR-меню | vsevmeste
- **meta description:** Вместе в Челябинске: онлайн-запись для салонов и автосервисов, меню кафе по QR, карта организаций и чаты.
- **h1(s):** `Вместе · Челябинск`
- **canonical:** `https://vsevmeste.space/city/chelyabinsk` (server-rendered)
- **JSON-LD @types present:** `CollectionPage`, `BreadcrumbList`, `FAQPage` — **already present; do NOT recommend adding these**
- **Open Graph:** og:type, og:locale, og:site_name, og:title, og:description, og:url, og:image, og:image:alt
- **Twitter:** twitter:card, twitter:title, twitter:description, twitter:image
- **images:** 0 total, all have alt
- **Already present (do NOT recommend adding):** <title>, meta description, canonical, Open Graph tags, Twitter card, JSON-LD schema — verified in the server `<head>`.

## https://vsevmeste.space/downloads/vmeste-android.apk
- HTTP 200 · 78932 body words
- **content-type:** application/vnd.android.package-archive — not an HTML document (Confirmed). On-page SEO findings do NOT apply to this URL.
- **title:** _(none)_
- **meta description:** _(none)_
- **h1(s):** _(none — missing H1, Confirmed)_
- **canonical:** _(none in server HTML)_
- **JSON-LD @types present:** _(none — safe to recommend adding schema)_
- **Open Graph:** _(none)_
- **Twitter:** _(none)_
- **images:** 0 total, all have alt

## https://vsevmeste.space/legal/archive/offer-2026-07-27.md
- HTTP 200 · 184 body words
- **content-type:** application/octet-stream — not an HTML document (Confirmed). On-page SEO findings do NOT apply to this URL.
- **title:** _(none)_
- **meta description:** _(none)_
- **h1(s):** _(none — missing H1, Confirmed)_
- **canonical:** _(none in server HTML)_
- **JSON-LD @types present:** _(none — safe to recommend adding schema)_
- **Open Graph:** _(none)_
- **Twitter:** _(none)_
- **images:** 0 total, all have alt

## https://vsevmeste.space/legal/archive/privacy-2026-08-26.md
- HTTP 200 · 252 body words
- **content-type:** application/octet-stream — not an HTML document (Confirmed). On-page SEO findings do NOT apply to this URL.
- **title:** _(none)_
- **meta description:** _(none)_
- **h1(s):** _(none — missing H1, Confirmed)_
- **canonical:** _(none in server HTML)_
- **JSON-LD @types present:** _(none — safe to recommend adding schema)_
- **Open Graph:** _(none)_
- **Twitter:** _(none)_
- **images:** 0 total, all have alt
