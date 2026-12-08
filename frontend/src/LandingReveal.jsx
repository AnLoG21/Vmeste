import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const NAV_SECTIONS = ["demo", "pricing", "businesses", "faq", "start"];

/**
 * Scroll reveals (ScrollTrigger, Lenis-synced) + active header nav spy.
 * Content stays visible if JS fails (`is-ready` gates the hide).
 */
export default function LandingReveal({ rootSelector = ".landing" } = {}) {
  const spyOnce = useRef(false);

  useGSAP(() => {
    const root = document.querySelector(rootSelector);
    if (!root) return;

    const targets = Array.from(root.querySelectorAll(".landing-reveal"));
    if (!targets.length) return;

    targets.forEach((el) => el.classList.add("is-ready"));

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      targets.forEach((el) => el.classList.add("is-in"));
      return;
    }

    targets.forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) {
        el.classList.add("is-in");
      }
    });

    const pending = targets.filter((el) => !el.classList.contains("is-in"));
    if (!pending.length) return;

    ScrollTrigger.batch(pending, {
      start: "top 88%",
      once: true,
      onEnter: (els) => {
        els.forEach((el) => el.classList.add("is-in"));
      },
    });

    const failSafe = window.setTimeout(() => {
      targets.forEach((el) => el.classList.add("is-in"));
    }, 2800);

    return () => window.clearTimeout(failSafe);
  }, { dependencies: [rootSelector] });

  useEffect(() => {
    if (spyOnce.current) return undefined;
    spyOnce.current = true;

    const nodes = NAV_SECTIONS.map((id) => document.getElementById(id)).filter(Boolean);
    if (!nodes.length || typeof IntersectionObserver === "undefined") return undefined;

    const visible = new Map();
    const apply = () => {
      let bestId = "";
      let bestTop = Number.POSITIVE_INFINITY;
      for (const [id, ratio] of visible) {
        if (ratio <= 0) continue;
        const el = document.getElementById(id);
        if (!el) continue;
        const top = Math.abs(el.getBoundingClientRect().top - 96);
        if (top < bestTop) {
          bestTop = top;
          bestId = id;
        }
      }
      if (bestId) document.documentElement.dataset.landingSection = bestId;
      else delete document.documentElement.dataset.landingSection;
    };

    const spy = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visible.set(entry.target.id, entry.intersectionRatio);
        }
        apply();
      },
      { root: null, rootMargin: "-20% 0px -55% 0px", threshold: [0, 0.15, 0.35, 0.6, 1] }
    );

    nodes.forEach((el) => spy.observe(el));
    apply();

    return () => {
      spy.disconnect();
      delete document.documentElement.dataset.landingSection;
      spyOnce.current = false;
    };
  }, []);

  return null;
}
