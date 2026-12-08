import "./brandLoader.css";

/**
 * Branded loading lockup — pin + «Вместе» + soft pulse.
 * Used while the App chunk loads (web) and as a reusable Suspense fallback.
 */
export default function BrandLoader({
  label = "Загружаем Вместе",
  compact = false,
  className = "",
}) {
  return (
    <div
      className={`brand-loader${compact ? " brand-loader--compact" : ""}${className ? ` ${className}` : ""}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="brand-loader__glow" aria-hidden="true" />
      <div className="brand-loader__orb" aria-hidden="true" />
      <div className="brand-loader__lockup" aria-hidden="true">
        <span className="brand-loader__letter">В</span>
        <span className="brand-loader__pin-slot">
          <span className="brand-loader__ripple" />
          <span className="brand-loader__pin">
            <svg viewBox="0 0 48 64" fill="none">
              <path
                d="M24 4c-11.6 0-21 9.4-21 21 0 16 21 35 21 35s21-19 21-35c0-11.6-9.4-21-21-21z"
                fill="#FF7A00"
              />
              <circle cx="24" cy="24" r="8" fill="#FFF7F0" />
            </svg>
          </span>
        </span>
        <span className="brand-loader__letter">месте</span>
      </div>
      <div className="brand-loader__bar" aria-hidden="true">
        <span className="brand-loader__bar-fill" />
      </div>
      <p className="brand-loader__label">{label}</p>
    </div>
  );
}
