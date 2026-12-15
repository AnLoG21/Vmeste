---
name: blog-farm
description: >-
  Daily multi-article publishing farm for vsevmeste.space static blog.
  Use when the user says ферма статей, publish next articles, blog farm batch,
  or when .seoagent/strategy/article-farm-batch.md / GH issue "blog-farm" appears.
---

# Blog farm — Вместе

Publishes **several SEO articles per day** into `frontend/public/blog/*.html`, updates `blog.html` + `sitemap.xml`, marks the queue.

## Cadence

- Queue: `.seoagent/strategy/article-farm-queue.json`
- Batch size: **3** (`FARM_BATCH=3`)
- Daily nudge: `.github/workflows/blog-farm.yml` → writes `article-farm-batch.md` + opens/updates GitHub Issue
- Agent trigger: «выложи статьи» / «продолжи ферму» / process farm issue

## Pipeline (every batch)

1. **Demand check** — run `search-demand` on the batch keywords; adjust title if suggest shows a stronger long-tail.
2. **Dedupe** — skip if `frontend/public/blog/{slug}.html` exists.
3. **Draft** — follow `.agents/skills/seoagent/references/writing-rules.md` + `content-writer` (mode new). Russian. Concrete product facts only (free forever, Бизнес 990 ₽/мес, no commission on bookings). Internal links to `/salon`, `/avtoservis`, `/kafe`, related posts.
4. **Publish** — write `article.json` then:

```bash
node scripts/blog-farm/publish-from-meta.mjs path/to/article.json
```

5. **Track** — `seoagent content track --slug {slug} --url https://vsevmeste.space/blog/{slug} --file frontend/public/blog/{slug}.html`
6. **Notify indexers** — IndexNow + Yandex recrawl for the new URLs (existing project skills).
7. **Changelog** — one line in `.seoagent/changelog.md`; `seoagent sync`.

## Quality bar (non-negotiable)

- No AI slop patterns from writing-rules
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

## Related

- `search-demand` — what users type in the browser
- `keyword-research`, `content-writer`, `yandex-wordstat`
- `seoagent` — audit / track / sync
