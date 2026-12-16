<!-- seoagent:skill -->

## SEOAgent

This repo uses SEOAgent — a persistent AI SEO agent. Its state lives in `.seoagent/`.

- At session start, read `.agents/skills/seoagent/SKILL.md` — the working contract for all SEO tasks.
- At the start of each session, run `seoagent sync`. If it lists pending inbox actions, work them unless the user asked for something else first: read `.seoagent/inbox/README.md`, do each one, then `seoagent ack <id>`.

### Article farm

- Публикация пачками: `.cursor/skills/blog-farm/SKILL.md` + `scripts/blog-farm/`
- Автопилот: `.seoagent/strategy/farm-autopilot-prompt.md`
- Очередь: `.seoagent/strategy/article-farm-queue.json` · триггер: «продолжи ферму»
- Текст для людей: `.agents/skills/ru-text`, `.agents/skills/slop-stop`, `.agents/skills/makerskills` — **не** писать в постах про подсказки поиска / Wordstat
- Исследование тем (только в очереди/черновиках агента): `yandex-wordstat`, `yandex-search-api`, `search-demand`
- После выкладки: IndexNow + `.agents/skills/yandex-webmaster`
