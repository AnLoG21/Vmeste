import ServiceEditor, { serviceDraftEqualsService } from "./ServiceEditor.jsx";

function groupCategoryServices(cat, services) {
  const catServices = services.filter((s) => Number(s.category) === Number(cat.id));
  const groups = (cat.subcategories || []).map((sub) => ({
    sub,
    items: catServices.filter((s) => Number(s.subcategory) === Number(sub.id)),
  }));
  const loose = catServices.filter(
    (s) => !s.subcategory || !groups.some((g) => Number(g.sub.id) === Number(s.subcategory)),
  );
  return { groups, loose };
}

function Chevron({ open }) {
  return (
    <svg
      className={["catalog-chevron", open && "catalog-chevron--open"].filter(Boolean).join(" ")}
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
    >
      <path fill="currentColor" d="M9.29 6.71 13.58 11l-4.29 4.29L10.7 16.7l5.3-5.3-5.3-5.3z" />
    </svg>
  );
}

/** Дерево каталога услуг организации. */
export default function ServiceCatalogTree({
  services,
  catalogStatus,
  sphereOptions,
  me,
  catalogSeeding,
  seedProviderCatalog,
  dirtyServiceCount,
  categories,
  categoryOpen,
  setCategoryOpen,
  subcategoryOpen,
  setSubcategoryOpen,
  serviceDrafts,
  updateServiceDraft,
  uploadServicePhotos,
  deleteServicePhoto,
  onServiceOptionsChange,
  authFetch,
  serviceSavingAll,
  saveAllServiceChanges,
  sellerStatus,
}) {
  const activeCount = services.filter((s) => s.is_active).length;
  const sphereLabel =
    catalogStatus?.sphere_label ||
    sphereOptions.find((o) => o.key === me?.provider_sphere)?.value ||
    "";

  if (!catalogStatus?.catalog_seeded) {
    return (
      <div className="catalog-empty-state">
        <h2>Каталог услуг</h2>
        <p className="muted">
          Для сферы «{sphereLabel || "вашей сферы"}» есть готовый шаблон. Загрузите его, включите нужные услуги и
          укажите цену с длительностью.
        </p>
        {catalogStatus?.has_template === false && (
          <p className="status error">Для этой сферы шаблон каталога пока недоступен.</p>
        )}
        <button
          type="button"
          className="catalog-primary-btn"
          disabled={catalogSeeding || catalogStatus?.has_template === false}
          onClick={seedProviderCatalog}
        >
          {catalogSeeding ? "Загрузка…" : "Загрузить каталог"}
        </button>
      </div>
    );
  }

  return (
    <div className="catalog-workspace">
      <header className="catalog-toolbar">
        <div className="catalog-toolbar-copy">
          <h2>Услуги и категории</h2>
          <p className="muted small">
            {sphereLabel ? `${sphereLabel} · ` : ""}
            активно {activeCount} из {services.length}
            {dirtyServiceCount > 0 ? ` · не сохранено: ${dirtyServiceCount}` : ""}
          </p>
        </div>
        <div className="catalog-toolbar-actions">
          {dirtyServiceCount > 0 ? (
            <button
              type="button"
              className="catalog-primary-btn"
              disabled={serviceSavingAll}
              onClick={saveAllServiceChanges}
            >
              {serviceSavingAll ? "Сохранение…" : `Сохранить (${dirtyServiceCount})`}
            </button>
          ) : null}
          {catalogStatus?.catalog_seeded ? (
            <button
              type="button"
              className="catalog-ghost-btn"
              disabled={catalogSeeding}
              onClick={seedProviderCatalog}
            >
              {catalogSeeding ? "Обновление…" : "Обновить из шаблона"}
            </button>
          ) : null}
        </div>
        {sellerStatus ? <p className="catalog-toolbar-status status">{sellerStatus}</p> : null}
      </header>

      <div className="tree-list catalog-tree">
        {categories.map((cat) => {
          const { groups, loose } = groupCategoryServices(cat, services);
          const catOpen = categoryOpen[cat.id] ?? false;
          const catActive = services.filter((s) => Number(s.category) === Number(cat.id) && s.is_active).length;
          const catTotal = services.filter((s) => Number(s.category) === Number(cat.id)).length;
          return (
            <div
              key={cat.id}
              className={["tree-node", "catalog-tree-category", catOpen && "catalog-tree-category--open"]
                .filter(Boolean)
                .join(" ")}
            >
              <button
                type="button"
                className="tree-toggle"
                aria-expanded={catOpen}
                onClick={() => setCategoryOpen((prev) => ({ ...prev, [cat.id]: !catOpen }))}
              >
                <Chevron open={catOpen} />
                <span className="catalog-tree-label">{cat.name}</span>
                <span className="catalog-tree-meta">
                  {catActive}/{catTotal}
                </span>
              </button>
              {catOpen && (
                <div className="tree-children">
                  {groups.map(({ sub, items }) => {
                    const subKey = `${cat.id}-${sub.id}`;
                    const subOpen = subcategoryOpen[subKey] ?? false;
                    return (
                      <div
                        key={sub.id}
                        className={[
                          "catalog-tree-subcategory",
                          subOpen && "catalog-tree-subcategory--open",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      >
                        <button
                          type="button"
                          className="tree-toggle tree-toggle--sub"
                          aria-expanded={subOpen}
                          onClick={() => setSubcategoryOpen((prev) => ({ ...prev, [subKey]: !subOpen }))}
                        >
                          <Chevron open={subOpen} />
                          <span className="catalog-tree-label">{sub.name}</span>
                          <span className="catalog-tree-meta">
                            {items.filter((x) => x.is_active).length}/{items.length}
                          </span>
                        </button>
                        {subOpen && (
                          <div className="tree-children catalog-tree-services">
                            {items.map((srv) => (
                              <ServiceEditor
                                key={srv.id}
                                service={srv}
                                draft={serviceDrafts[srv.id]}
                                dirty={!serviceDraftEqualsService(serviceDrafts[srv.id], srv)}
                                onDraftChange={updateServiceDraft}
                                onUploadPhotos={uploadServicePhotos}
                                onDeletePhoto={deleteServicePhoto}
                                onOptionsChange={onServiceOptionsChange}
                                authFetch={authFetch}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {loose.length > 0 && (
                    <div className="catalog-tree-subcategory catalog-tree-subcategory--loose">
                      <div className="tree-toggle tree-toggle--sub tree-toggle--static">
                        <span className="catalog-tree-label">Прочее</span>
                        <span className="catalog-tree-meta">{loose.length}</span>
                      </div>
                      <div className="tree-children catalog-tree-services">
                        {loose.map((srv) => (
                          <ServiceEditor
                            key={srv.id}
                            service={srv}
                            draft={serviceDrafts[srv.id]}
                            dirty={!serviceDraftEqualsService(serviceDrafts[srv.id], srv)}
                            onDraftChange={updateServiceDraft}
                            onUploadPhotos={uploadServicePhotos}
                            onDeletePhoto={deleteServicePhoto}
                            onOptionsChange={onServiceOptionsChange}
                            authFetch={authFetch}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
