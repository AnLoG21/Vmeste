# SEOAgent Inbox

You have **7** pending actions from your dashboard.

- **cli_ai_files_update** id `7801` — Add a plain-text copy of each of your 2 articles for AI assistants → see `cli_ai_files_update-7801.md`
- **cli_technical_fix** id `7800` — Создать центральную страницу /city для городского раздела → see `cli_technical_fix-7800.md`
- **cli_content_update** id `7242` — Double down on winner: https://vsevmeste.space/city/ekaterinburg → see `cli_content_update-7242.md`
- **cli_ai_files_update** id `7349` — Refresh llms.txt for vsevmeste.space → see `cli_ai_files_update-7349.md`
- **cli_run_audit** id `7365` — Re-run the technical audit for vsevmeste.space (7 days old) → see `cli_run_audit-7365.md`
- **cli_competitor_new_pages** id `7630` — Competitor planerka.app published 2 new pages: plan better ones → see `cli_competitor_new_pages-7630.md`
- **cli_competitor_new_pages** id `7629` — Competitor mivvo.ru published 16 new pages: plan better ones → see `cli_competitor_new_pages-7629.md`

**5 of these carry standing approval** (auto-approve is on for this site): do them without waiting for a go-ahead —
apply, commit, ack. Each file says so in its steps. The rest say what to show the user first.

For each file, read it, take the action it describes, then run `seoagent ack <action_id>`
(or `seoagent ack <action_id> --failed --reason "..."` if you decline;
or `seoagent ack <action_id> --awaiting-deploy --reason "..."` when you applied it but this
workflow does not deploy — the owner ships it. Pending means "not looked at", nothing else).

If you're using Claude Code, just open this directory and ask "process the inbox" — the
skill knows what to do.
