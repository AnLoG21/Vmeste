import LandingIcon from "../LandingIcon.jsx";

const ITEMS = [
  { name: "scissors", label: "Салон" },
  { name: "wrench", label: "Автосервис" },
  { name: "utensils", label: "Кафе" },
  { name: "cart", label: "Магазин" },
  { name: "package", label: "Маркетплейсы" },
  { name: "apps", label: "Сервисы" },
  { name: "mic", label: "Голос" },
  { name: "cook", label: "Вменю" },
];

/** Decorative drifting icon ribbon driven by LandingScrollBlocks scrub. */
export default function LandingFloatBand() {
  const loop = [...ITEMS, ...ITEMS];
  return (
    <div className="landing-float-band" aria-hidden="true">
      <div className="landing-float-orb landing-float-orb--a" />
      <div className="landing-float-orb landing-float-orb--b" />
      <div className="landing-float-band-track">
        {loop.map((item, i) => (
          <span key={`${item.name}-${i}`} className="landing-float-chip">
            <LandingIcon name={item.name} />
            <em>{item.label}</em>
          </span>
        ))}
      </div>
    </div>
  );
}
