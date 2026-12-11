---
title: SEO audit — vsevmeste.space
date: 2026-12-11
origin: https://vsevmeste.space
evidence: audit/evidence.md
findings: audit/findings.md
---

# SEO audit — vsevmeste.space (2026-12-11)

Re-audit after crawl 2026-12-11 (`seoagent crawl` → 85/86 pages). Diff vs 2026-11-24:

- **Fixed / improved:** prior sitemap blog gaps (abonementy / analitika / besplatnyj) no longer in crawl findings; sitemap now 80 URLs; money-page meta/canonical/OG/JSON-LD still present.
- **New / open:** `/o/demo-cafe` HTTP 500 (blocks crawl); `/m/demo-cafe` live but missing from sitemap; homepage still multiple H1s.
- **Regressed / still open:** homepage thin server HTML / multi-H1 (carry-forward).

## Technical findings (from live crawl — carry all)

1. **[High] crawl_incomplete** — Confirmed · Evidence: findings.md / evidence.md § Pages NOT captured  
   - `https://vsevmeste.space/o/demo-cafe` → HTTP 500  
   - Linked from: `/m/demo-cafe`  
   **Fix:** repair demo org SSR or 301/remove demo links from public surfaces; re-crawl.

2. **[Medium] sitemap_coverage_gap** — Confirmed · Evidence: findings.md § sitemap.xml  
   - `https://vsevmeste.space/m/demo-cafe` live, not in sitemap (80 listed vs 81 discovered)  
   **Fix:** exclude demos from discovery links or include intentional public demo URLs in sitemap consistently.

3. **[Medium] h1_multiple** — Confirmed · Evidence: findings.md § Site-wide rollup  
   - `https://vsevmeste.space/` has multiple `<h1>`  
   **Fix:** one H1 on the landing; demote the rest.

## Already present live (do NOT recommend adding)

Per findings.md: title, meta, canonical, OG/Twitter, JSON-LD on money pages, blog, cities, legal — Confirmed present.

## Notes

- `/city` hub prepared in repo (SPA + SSR + Caddy) — not yet live until deploy; next crawl should list it after ship.
- Markdown twins enabled for 2 blog posts; nginx `X-Robots-Tag: noindex` + robots Googlebot/Bingbot `Disallow: /*.md$` awaiting deploy.
