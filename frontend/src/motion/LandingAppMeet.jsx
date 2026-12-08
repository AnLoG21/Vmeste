import { useEffect } from "react";
import gsap from "gsap";

/**
 * Copy + QR slide in from opposite sides and meet as the app block enters view.
 * Uses visual getBoundingClientRect progress (pin spacers / Lenis-safe).
 */
export default function LandingAppMeet({ rootSelector = ".landing" } = {}) {
  useEffect(() => {
    const root = document.querySelector(rootSelector);
    if (!root) return undefined;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const appBlock = root.querySelector(".landing-app-download");
    const copy = appBlock?.querySelector(".landing-app-download-copy");
    const qr = appBlock?.querySelector(".landing-app-download-qr");
    if (!appBlock || !copy || !qr) return undefined;

    const touchy =
      document.documentElement.classList.contains("native-app") ||
      window.matchMedia("(max-width: 900px), (hover: none), (pointer: coarse)").matches;

    const distance = () => {
      const w = Math.min(window.innerWidth, 1100);
      return Math.round(w * (touchy ? 0.34 : 0.26));
    };

    let target = 0;
    let current = 0;
    let raf = 0;

    const apply = (p) => {
      const progress = Math.min(1, Math.max(0, p));
      const x = distance() * (1 - progress);
      gsap.set(copy, {
        x: -x,
        opacity: 0.15 + 0.85 * progress,
        visibility: "visible",
        force3D: true,
      });
      gsap.set(qr, {
        x,
        opacity: 0.15 + 0.85 * progress,
        rotate: (touchy ? 8 : 12) * (1 - progress),
        visibility: "visible",
        force3D: true,
      });
    };

    const measure = () => {
      const vh = window.innerHeight || 1;
      const top = appBlock.getBoundingClientRect().top;
      const start = vh * 0.9;
      const end = vh * (touchy ? 0.28 : 0.32);
      return (start - top) / Math.max(1, start - end);
    };

    const tick = () => {
      current += (target - current) * (touchy ? 0.18 : 0.14);
      if (Math.abs(target - current) < 0.001) current = target;
      apply(current);
      if (Math.abs(target - current) > 0.001) raf = requestAnimationFrame(tick);
      else raf = 0;
    };

    const onScroll = () => {
      target = measure();
      if (!raf) raf = requestAnimationFrame(tick);
    };

    current = target = measure();
    apply(current);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const lenis = window.__vmesteLenis;
    lenis?.on?.("scroll", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      lenis?.off?.("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
      gsap.set([copy, qr], { clearProps: "transform,opacity,rotate,visibility" });
    };
  }, [rootSelector]);

  return null;
}
