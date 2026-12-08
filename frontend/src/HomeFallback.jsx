import BrandLoader from "./BrandLoader.jsx";

/** Branded shell while App chunk loads — replaces bare «Загрузка…». */
export default function HomeFallback() {
  return (
    <div className="page page--guest home-fallback">
      <BrandLoader label="Собираем кабинет и главную…" />
    </div>
  );
}
