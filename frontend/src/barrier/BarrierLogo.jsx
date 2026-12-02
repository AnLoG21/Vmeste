export default function BarrierLogo({ size = 48 }) {
  const s = Number(size) || 48;
  return (
    <svg width={s} height={s} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="#1B4D3E" />
      <rect x="8" y="22" width="32" height="5" rx="1.5" fill="#E8F5E9" transform="rotate(-18 24 24.5)" />
      <circle cx="12" cy="28" r="3.5" fill="#A5D6A7" />
      <rect x="10.5" y="30" width="3" height="8" rx="1" fill="#C8E6C9" />
    </svg>
  );
}
