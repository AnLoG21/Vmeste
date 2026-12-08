import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * React Bits AnimatedContent / FadeContent style: stagger children on scroll.
 */
export default function StaggerIn({
  children,
  className = "",
  itemSelector = ":scope > *",
  y = 28,
  stagger = 0.09,
  start = "top 88%",
  scrub = false,
}) {
  const ref = useRef(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const items = root.querySelectorAll(itemSelector);
      if (!items.length) return;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(items, { clearProps: "all" });
        return;
      }

      // Prefer opacity over autoAlpha for scrubbed motion — avoids stuck visibility:hidden
      gsap.set(items, { opacity: 0, visibility: "visible", y, filter: "blur(6px)" });

      if (scrub) {
        gsap.to(items, {
          opacity: 1,
          y: 0,
          filter: "blur(0px)",
          stagger,
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start,
            end: "top 48%",
            scrub: 1.2,
          },
        });
        return;
      }

      gsap.to(items, {
        opacity: 1,
        y: 0,
        filter: "blur(0px)",
        duration: 0.95,
        stagger,
        ease: "expo.out",
        scrollTrigger: {
          trigger: root,
          start,
          once: true,
        },
      });
    },
    { scope: ref, dependencies: [itemSelector, y, stagger, start, scrub] }
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
