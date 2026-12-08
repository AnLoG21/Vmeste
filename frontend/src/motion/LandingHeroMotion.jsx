import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

/** Sequenced hero entrance + light magnet on primary CTA (desktop). */
export default function LandingHeroMotion({ rootRef }) {
  const localRef = useRef(null);
  const scope = rootRef || localRef;

  useGSAP(
    () => {
      const root = scope.current;
      if (!root) return;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const brand = root.querySelector(".landing-brand-mark");
      const title = root.querySelector(".landing-hero-title");
      const titleHasBlur = Boolean(title?.querySelector("[data-blur-piece]"));
      const lead = root.querySelector(".landing-hero-lead");
      const actions = root.querySelector(".landing-hero-actions");
      const pad = root.querySelector(".landing-hero-pad");
      const rows = root.querySelectorAll(".landing-hero-pad-list li");

      if (reduce) {
        gsap.set([brand, title, lead, actions, pad, rows], { clearProps: "all" });
        return;
      }

      // Disable CSS keyframes — GSAP owns the entrance (BlurText owns the title words).
      gsap.set([brand, pad], { animation: "none" });
      gsap.set([brand, lead, actions], { autoAlpha: 0, y: 18 });
      if (title && !titleHasBlur) gsap.set(title, { autoAlpha: 0, y: 18 });
      gsap.set(pad, { autoAlpha: 0, y: 24, scale: 0.97, filter: "blur(6px)" });
      gsap.set(rows, { autoAlpha: 0, y: 10 });

      const tl = gsap.timeline({ defaults: { ease: "expo.out", duration: 0.75 } });
      if (brand) tl.to(brand, { autoAlpha: 1, y: 0, duration: 0.55 }, 0.05);
      if (title && !titleHasBlur) tl.to(title, { autoAlpha: 1, y: 0 }, "-=0.35");
      if (lead) tl.to(lead, { autoAlpha: 1, y: 0, duration: 0.6 }, titleHasBlur ? "-=0.2" : "-=0.45");
      if (actions) tl.to(actions, { autoAlpha: 1, y: 0, duration: 0.55 }, "-=0.4");
      if (pad) tl.to(pad, { autoAlpha: 1, y: 0, scale: 1, filter: "blur(0px)", duration: 0.85 }, "-=0.55");
      if (rows.length) tl.to(rows, { autoAlpha: 1, y: 0, stagger: 0.07, duration: 0.45 }, "-=0.45");

      const primary = root.querySelector(".landing-hero-actions .landing-btn--primary");
      const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      if (!primary || !fine) return;

      const onMove = (e) => {
        const r = primary.getBoundingClientRect();
        const x = e.clientX - (r.left + r.width / 2);
        const y = e.clientY - (r.top + r.height / 2);
        gsap.to(primary, { x: x * 0.18, y: y * 0.18, duration: 0.35, ease: "power3.out", overwrite: "auto" });
      };
      const onLeave = () => {
        gsap.to(primary, { x: 0, y: 0, duration: 0.45, ease: "elastic.out(1, 0.45)", overwrite: "auto" });
      };
      primary.addEventListener("pointermove", onMove);
      primary.addEventListener("pointerleave", onLeave);
      return () => {
        primary.removeEventListener("pointermove", onMove);
        primary.removeEventListener("pointerleave", onLeave);
      };
    },
    { scope, dependencies: [] }
  );

  return null;
}
