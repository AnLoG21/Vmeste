# Farm autopilot — agent instructions

Trigger: weekdays 10:00 Europe/Moscow (cron UTC `0 7 * * 1-5`).
Repo: AnLoG21/Vmeste · branch `main`.

## Goal

Publish **exactly 3** new blog articles and **exactly 3** matching VK wall posts (photo + full text, no duplicated title).

## Steps

1. `seoagent sync` (if logged in / `SEOAGENT_AUTH` present).
2. Read `.seoagent/strategy/article-farm-queue.json` — next 3 `pending` by priority. If fewer than 3, append new unique RU long-tails via `search-demand` (skip near-duplicates of existing `frontend/public/blog/*.html`).
3. Follow `.cursor/skills/blog-farm/SKILL.md` + `.agents/skills/seoagent/references/writing-rules.md`.
4. Generate **3 unique** 16:9 heroes → `frontend/public/blog/img/hero-*.jpg` (never reuse old heroes).
5. Write `.seoagent/content/farm-batch/{slug}.json` and run `node scripts/blog-farm/publish-from-meta.mjs` for each.
6. Track + IndexNow (Bing + Yandex) for the 3 URLs + sitemap.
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
- Optional: `SEOAGENT_AUTH` for `seoagent sync`

## Hard rules

- Russian only; product facts: Free forever, Бизнес 990 ₽/мес, no commission on bookings.
- VK: one title line, then body; always attach photo (via `VK_USER_TOKEN`).
- Do not invent Wordstat volumes.
