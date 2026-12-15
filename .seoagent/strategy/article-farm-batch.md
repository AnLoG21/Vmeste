## Blog farm — batch 2026-12-15

Pending left: **18** · Published from queue: **6** · Batch size: **3**

Agent: read `.agents/skills/blog-farm/SKILL.md` + `.agents/skills/search-demand/SKILL.md`, then publish each item below with `scripts/blog-farm/publish-from-meta.mjs`.

### 7. `zakaz-naryad-avtoservis-online`
- Keyword: **заказ наряд автосервис онлайн**
- Cluster: autoservice · category: spheres
- Outline: Что такое заказ-наряд · Фото дефектов · Статусы ремонта · Связь с записью
- Status after publish: set `status: published` in queue (publish script does this)

### 8. `prilozhenie-dlya-zapisi-klientov-besplatno`
- Keyword: **приложение для записи клиентов бесплатно**
- Cluster: salon-booking · category: apps
- Outline: Клиент без установки · Кабинет в браузере и Android · Бесплатный тариф
- Status after publish: set `status: published` in queue (publish script does this)

### 9. `online-zapis-na-manikyur`
- Keyword: **онлайн запись на маникюр**
- Cluster: salon-booking · category: spheres
- Outline: Услуги и длительность · Соло-мастер · Ссылка в соцсетях
- Status after publish: set `status: published` in queue (publish script does this)

## Checklist
- [ ] Publish `/blog/zakaz-naryad-avtoservis-online`
- [ ] Publish `/blog/prilozhenie-dlya-zapisi-klientov-besplatno`
- [ ] Publish `/blog/online-zapis-na-manikyur`
- [ ] `node scripts/blog-farm/sync-sitemap.mjs`
- [ ] IndexNow / Yandex recrawl for new URLs
- [ ] Commit + deploy
