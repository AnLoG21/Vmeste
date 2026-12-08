import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Sequenced hero entrance, magnet CTA, and soft scroll parallax. */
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
      const glow = root.querySelector(".landing-hero-glow");
      const rows = root.querySelectorAll(".landing-hero-pad-list li");

      if (reduce) {
        gsap.set([brand, title, lead, actions, pad, rows, glow], { clearProps: "all" });
        return;
      }

      const desktop = window.matchMedia("(min-width: 901px)").matches;
      const padPose = desktop ? { rotateY: -6, rotateX: 3 } : { rotateY: 0, rotateX: 0 };

      gsap.set([brand, pad], { animation: "none" });
      gsap.set([brand, lead, actions], { autoAlpha: 0, y: 18 });
      if (title && !titleHasBlur) gsap.set(title, { autoAlpha: 0, y: 18 });
      gsap.set(pad, { autoAlpha: 0, y: 28, scale: 0.96, filter: "blur(8px)", ...padPose });
      gsap.set(rows, { autoAlpha: 0, y: 10 });
      if (glow) gsap.set(glow, { autoAlpha: 0.35, scale: 1.04 });

      const tl = gsap.timeline({ defaults: { ease: "expo.out", duration: 0.75 } });
      if (glow) tl.to(glow, { autoAlpha: 1, scale: 1, duration: 1.1 }, 0);
      if (brand) tl.to(brand, { autoAlpha: 1, y: 0, duration: 0.6 }, 0.08);
      if (title && !titleHasBlur) tl.to(title, { autoAlpha: 1, y: 0 }, "-=0.35");
      if (lead) tl.to(lead, { autoAlpha: 1, y: 0, duration: 0.6 }, titleHasBlur ? "-=0.15" : "-=0.45");
      if (actions) tl.to(actions, { autoAlpha: 1, y: 0, duration: 0.55 }, "-=0.4");
      if (pad) {
        tl.to(
          pad,
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            filter: "blur(0px)",
            ...padPose,
            duration: 0.9,
            clearProps: "filter",
          },
          "-=0.55"
        );
      }
      if (rows.length) tl.to(rows, { autoAlpha: 1, y: 0, stagger: 0.07, duration: 0.45 }, "-=0.4");

      if (desktop && (pad || glow)) {
        const parallax = gsap.timeline({
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom top",
            scrub: 0.65,
          },
        });
        if (glow) parallax.to(glow, { y: 90, ease: "none" }, 0);
        if (pad) parallax.to(pad, { y: -36, rotateY: -2, ease: "none" }, 0);
      }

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
