---
name: search-demand
description: >-
  Finds what people type in the browser search box (Google Suggest / Yandex
  Suggest autocomplete) for RU queries. Use for keyword mining, article farm
  topic selection, "что ищут пользователи", Wordstat-free demand research,
  or before writing SEO articles for vsevmeste.space.
---

# Search Demand — browser autocomplete mining

Mines **live autocomplete** — the suggestions users see while typing in Chrome/Yandex/Safari. This is demand signal without Wordstat API.

## When to use

- User asks what people search / type in the browser
- Filling or prioritizing `.seoagent/strategy/article-farm-queue.json`
- Before drafting a blog post (validate keyword + related queries)
- Wordstat key missing (roadmap B) — this is the free fallback

## How to run

```bash
node .agents/skills/search-demand/scripts/suggest.mjs "онлайн запись салон" --seeds 8
# or PowerShell one-liner in skill scripts/README
```

Script hits:

1. `https://suggestqueries.google.com/complete/search?client=firefox&hl=ru&q=…`
2. `https://suggest.yandex.ru/suggest-ya.cgi?v=4&part=…` (noisy for short stems — prefer Google for RU commercial SaaS)

## Output contract

Return a table:

| Seed | Top suggestions | Farm action |
|------|-----------------|-------------|
| … | … | add slug / skip (already covered) |

Rules:

- Prefer **long-tail commercial** queries (бесплатно, для салона, андроид, вместо…)
- Skip city+brand noise unless city cluster is open
- Dedupe against existing `frontend/public/blog/*.html` and queue slugs
- Never invent volume numbers — autocomplete ≠ volume; label as “suggest signal”
- If Wordstat key exists (`yandex-wordstat` skill), enrich top 10 with real frequency

## Hand-off

1. Append new pending items to `article-farm-queue.json` (slug, keyword, cluster, outline)
2. Or open `blog-farm` skill and publish next batch

## Related skills

- `keyword-research` — full cluster research
- `yandex-wordstat` — official volumes (needs API key)
- `search-term-miner` — broader SERP/term mining
- `blog-farm` — publish from queue
- `content-writer` — draft body
- `seoagent` — writing-rules + track
