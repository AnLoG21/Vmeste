# Farm autopilot — agent instructions

Trigger: weekdays 10:00 Europe/Moscow (cron UTC `0 7 * * 1-5`).
Repo: AnLoG21/Vmeste · branch `main`.

## Goal

Publish **exactly 3** new blog articles and **exactly 3** matching VK wall posts (photo + full text, no duplicated title).

## Audience

Texts are for **owners and masters** (salon / СТО / кафе), not for SEO analysts. Write as a clear product explainer. Never mention search suggest, autocomplete, Wordstat, «подсказки поиска», «в браузере ищут», «запрос стоит рядом с…», demand notes, or volume estimates in the article or VK post body.

## Skills (read before drafting)

Use **`.cursor/skills/`** (committed; cloud agent sees these). Local `.agents/skills/` may mirror the same names.

1. `.cursor/skills/ru-text/SKILL.md` — Russian typography and stop-words.
2. `.cursor/skills/slop-stop/SKILL.md` — cut AI slop patterns.
3. `.cursor/skills/makerskills/SKILL.md` + `jab-hook` / `paste` for social tone.
4. `.cursor/skills/yandex-wordstat/SKILL.md` if present, else skip — pick topics (research only; do **not** paste into the post).
5. `.cursor/skills/yandex-search-api/SKILL.md` — SERP check when useful (research only).
6. `.cursor/skills/yandex-webmaster/SKILL.md` — after publish, recrawl if tokens exist.
7. `.cursor/skills/blog-farm/SKILL.md` + `.agents/skills/seoagent/references/writing-rules.md` (seoagent skill).
8. Optional: `.cursor/skills/search-demand/SKILL.md` — queue topic choice only, never lead paragraphs.

## Steps

1. `seoagent sync` (if logged in / `SEOAGENT_AUTH` present).
2. Read `.seoagent/strategy/article-farm-queue.json` — next 3 `pending` by priority. If fewer than 3, append new unique RU long-tails via Wordstat / search-demand / yandex-search-api (skip near-duplicates of existing `frontend/public/blog/*.html`).
3. Draft with ru-text + slop-stop + writing-rules. Lead with the reader's problem and the product answer.
4. Generate **3 unique** 16:9 heroes → `frontend/public/blog/img/hero-*.jpg` (never reuse old heroes).
5. Write `.seoagent/content/farm-batch/{slug}.json` and run `node scripts/blog-farm/publish-from-meta.mjs` for each.
6. Track + IndexNow (Bing + Yandex) for the 3 URLs + sitemap; Webmaster recrawl if skill/token available.
7. VK wall (required when secrets exist):  
   Need both `VK_TOKEN` (community, wall.post) and `VK_USER_TOKEN` (photos.getWallUploadServer).  
   `node scripts/vk-wall-publish-from-farm.mjs <slug1> <slug2> <slug3>`  
   If either token missing: finish site publish, note that VK was skipped.
8. Append one line to `.seoagent/changelog.md`, `seoagent sync`, commit, push `main`.

## Cloud secrets (Cursor Automations / Cloud Agent)

Set in the cloud agent environment (do not commit `.env`):

- `VK_TOKEN` — community token (group wall)
- `VK_USER_TOKEN` — user token with photos + offline
- `VK_GROUP_ID` — `244254934`
- Optional: `SEOAGENT_AUTH`, Yandex Wordstat / Search / Webmaster tokens for research + recrawl

## Hard rules

- Russian only; product facts: Free forever, Бизнес 990 ₽/мес, no commission on bookings.
- VK: one title line, then body; always attach photo (via `VK_USER_TOKEN`).
- Do not invent Wordstat volumes.
- Do not put keyword-research meta into published copy.
