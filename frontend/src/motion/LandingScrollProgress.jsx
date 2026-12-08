import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Thin top progress line for the guest landing. */
export default function LandingScrollProgress() {
  const ref = useRef(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        el.style.transform = "scaleX(0)";
        return;
      }
      gsap.set(el, { scaleX: 0, transformOrigin: "0% 50%" });
      gsap.to(el, {
        scaleX: 1,
        ease: "none",
        scrollTrigger: {
          trigger: document.documentElement,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.35,
        },
      });
    },
    { scope: ref }
  );

  return <div ref={ref} className="landing-scroll-progress" aria-hidden="true" />;
}
