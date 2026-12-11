# SEOAgent Inbox

No pending actions. Run `seoagent sync` later to check for new ones.

## Previously declined on this site — read before you start

1 decline on record from the last 90 days. A pending action that one of these reasons still covers (same page, same class of problem) should be **declined with that reason, not re-investigated** — several at once:

```
seoagent ack <id> <id> … --failed --reason "covered by #<earlier id>: <its reason>"
```

Each decline is remembered here, and the underlying issue is not proposed again. Only apply a fix when the earlier reason no longer holds.

- **#7242** `cli_content_update` — https://vsevmeste.space/city/ekaterinburg (2026-12-11): "Suggestion: title «Вместе в Екатеринбурге — запись в салоны и СТО | vsevmeste»; meta «Вместе (Екб): онлайн-запись, QR-меню кафе, карта организаций. Запись к мастеру без звонка.»; add internal link text «Вместе Екатеринбург» from /businesses and /blog hubs (goes: title/meta/link anchors — designed CityPage, no visitor-facing copy change)."
