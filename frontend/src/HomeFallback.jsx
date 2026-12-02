/** Minimal shell while App chunk loads — avoid a second brand flash over SEO/landing. */
export default function HomeFallback() {
  return (
    <div
      className="page page--guest home-fallback"
      aria-busy="true"
      aria-live="polite"
      style={{
        minHeight: "40vh",
        display: "grid",
        placeItems: "center",
        padding: "2rem 1rem",
      }}
    >
      <p className="muted" style={{ margin: 0 }}>
        Загрузка…
      </p>
    </div>
  );
}
