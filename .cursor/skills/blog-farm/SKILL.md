---
name: blog-farm
description: >-
  Daily multi-article publishing farm for vsevmeste.space static blog.
  Use when the user says ферма статей, publish next articles, blog farm batch,
  or when .seoagent/strategy/article-farm-batch.md / GH issue "blog-farm" appears.
---

# Blog farm — Вместе

Publishes **several SEO articles per day** into `frontend/public/blog/*.html`, updates `blog.html` + `sitemap.xml`, marks the queue, and mirrors full text to VK.

## Cadence

- Queue: `.seoagent/strategy/article-farm-queue.json`
- Batch size: **3** (`FARM_BATCH=3`)
- Daily nudge: `.github/workflows/blog-farm.yml` → writes `article-farm-batch.md` + opens/updates GitHub Issue
- Agent trigger: «выложи статьи» / «продолжи ферму» / process farm issue
- Autopilot prompt: `.seoagent/strategy/farm-autopilot-prompt.md`

## Audience / copy rules

Posts are for **business owners and masters**, not SEO researchers.

**Forbidden in published body (site + VK):** «подсказки поиска», «в подсказках браузера», «запрос стоит рядом», Wordstat/suggest meta, demand notes, invented volumes.

Research (Wordstat, suggest, Search API) stays in queue notes / agent reasoning only.

**Required skills before draft:**

- `.cursor/skills/ru-text/SKILL.md`
- `.cursor/skills/slop-stop/SKILL.md`
- `.cursor/skills/makerskills/` (`jab-hook`, `paste` for VK tone)
- `.agents/skills/seoagent/references/writing-rules.md`
- Topic research: `.cursor/skills/yandex-wordstat`, `.cursor/skills/yandex-search-api`, optional `search-demand`
- After publish: IndexNow + optional `.cursor/skills/yandex-webmaster`

## Pipeline (every batch)

1. **Demand check** — Wordstat / search-demand / yandex-search-api for topic choice only; do not paste research into the lead.
2. **Dedupe** — skip if `frontend/public/blog/{slug}.html` exists.
3. **Draft** — ru-text + slop-stop + writing-rules. Russian. Concrete product facts only (free forever, Бизнес 990 ₽/мес, no commission on bookings). Internal links to `/salon`, `/avtoservis`, `/kafe`, related posts. Lead with the reader's problem.
4. **Publish** — write `article.json` then:

```bash
node scripts/blog-farm/publish-from-meta.mjs path/to/article.json
```

5. **Track** — `seoagent content track --slug {slug} --url https://vsevmeste.space/blog/{slug} --file frontend/public/blog/{slug}.html`
6. **Notify indexers** — IndexNow + Yandex recrawl for the new URLs.
7. **VK wall (same 3 slugs)** — if `VK_TOKEN` + `VK_USER_TOKEN` are set:

```bash
node scripts/vk-wall-publish-from-farm.mjs <slug1> <slug2> <slug3>
```

Each VK post **must** include a photo and **must not** duplicate the title on two opening lines. Group id default `244254934`.
8. **Changelog** — one line in `.seoagent/changelog.md`; `seoagent sync`; commit + push `main`.

## Scheduled autopilot (Cursor Automation)

Target: **weekdays 10:00 Europe/Moscow** → cron `0 7 * * 1-5` (UTC). Batch = 3 site articles + 3 matching VK posts. Follow `farm-autopilot-prompt.md` verbatim in the Automation prompt.

## Quality bar (non-negotiable)

- No AI slop patterns from writing-rules / slop-stop
- ≥4 H2, FAQ optional but preferred for commercial queries
- One money-page CTA, not every paragraph
- Do **not** open marketplace/Vsayte clusters (roadmap D) until organic regs from booking
- Prefer refresh of thin spokes if GSC shows crawled-not-indexed on pillars — farm is additive, not a substitute for indexing pressure
- **Unique hero per post (hard rule):** each new article gets its own `frontend/public/blog/img/hero-{slug-or-topic}.jpg`. Do **not** reuse `hero-salon-booking`, `hero-autoservice`, `hero-calendar`, etc. across multiple new posts. Generate a fresh 16:9 flat illustration (peach/cream brand look) before drafting; set `heroImg` to that new file only. If two posts in a batch share a cluster, still make two different scenes.

## Scripts

| Script | Role |
|--------|------|
| `scripts/blog-farm/daily-nudge.mjs` | Next N pending → markdown brief |
| `scripts/blog-farm/publish-from-meta.mjs` | JSON → HTML + blog.html + sitemap + queue status |
| `scripts/blog-farm/sync-sitemap.mjs` | Re-sync all blog HTML into sitemap |
| `scripts/vk-wall-publish-from-farm.mjs` | Wall posts via VK API |

## Related

- `ru-text`, `slop-stop` — published Russian quality
- `yandex-wordstat`, `yandex-search-api`, `yandex-webmaster` — research / indexing
- `search-demand` — suggest mining for queue only
- `seoagent` — audit / track / sync
