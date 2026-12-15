---
domain: vsevmeste.space
generated_at: 2026-12-14T15:30:00.000Z
source_findings: .seoagent/audit/findings.md
source_evidence: .seoagent/audit/evidence.md
---

# SEO audit — vsevmeste.space (2026-12-14)

Built on crawl findings (94 pages) + GSC snapshot history + sitemap inventory.

## Critical (1)

1. **`/s/demo-shop` client-rendered shell** — crawlers see empty/loading HTML → soft-404 risk.
   - **Done now:** `Disallow: /s/demo-shop` in `robots.txt`.
   - **Next:** SSR/SSG the route or keep disallowed permanently if demo-only.

## High (2)

1. **Sitemap gap (fixed this session):** 44 of 59 blog HTML files were missing from `sitemap.xml` (only ~15 blog URLs listed). Regenerated via `scripts/blog-farm/sync-sitemap.mjs` → **62 posts** after farm batch + remaining non-blog URLs. Resubmit sitemap in GSC + Yandex Webmaster after deploy.
2. **Money pages historically Crawled / not indexed** (`/salon`, `/avtoservis`, `/businesses`) — keep IndexNow + Webmaster recrawl; deepen only after Indexed (roadmap A/D).

## Medium (recorded, not expanded here)

- Wordstat API key still missing → volumes unknown; mitigated by **search-demand** (Google Suggest).
- 12 facts flagged stale by `seoagent doctor` — run `seoagent facts` when touching money copy.
- Autopilot paused (Free) — local farm + weekday agent continues without cloud autopilot.
- `/w/*` correctly Disallowed; removed stray `/w/` URL from sitemap sync.

## Content / farm

- Queue: `.seoagent/strategy/article-farm-queue.json` (24 topics from Suggest)
- Published batch 2026-12-14:
  - `/blog/online-zapis-salon-krasoty-besplatno`
  - `/blog/programma-dlya-salona-krasoty-besplatno`
  - `/blog/programma-dlya-avtoservisa-besplatno`
- Daily: `.github/workflows/blog-farm.yml` → issue nudge + `daily-nudge.mjs`

## Skills installed this session

| Skill | Path |
|-------|------|
| search-demand | `.agents/skills/search-demand` (+ `.cursor` + personal store) |
| blog-farm | `.agents/skills/blog-farm` |
| keyword-research, content-writer, yandex-wordstat, programmatic-seo, trend-spotter, search-term-miner, serp-analysis, on-page-seo-checker | local junctions → `~/.claude/skills/*` |

## Priority next

1. Deploy static (sitemap + robots + 3 posts) → IndexNow new URLs
2. Continue farm: next 3 from queue (agent «продолжи ферму»)
3. Wordstat key when ready → align titles in keyword-url-map
4. Optional SSR for any `/s/*` storefront that must rank
