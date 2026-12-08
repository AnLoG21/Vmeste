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

      const touchy =
        document.documentElement.classList.contains("native-app") ||
        window.matchMedia("(max-width: 900px), (hover: none), (pointer: coarse)").matches;
      const useScrub = scrub && !touchy;

      // Prefer opacity over autoAlpha for scrubbed motion — avoids stuck visibility:hidden
      // Skip blur filters on phones: expensive in Capacitor/Android WebView and can freeze scroll.
      gsap.set(items, {
        opacity: 0,
        visibility: "visible",
        y: touchy ? Math.min(y, 18) : y,
        ...(useScrub || !touchy ? { filter: "blur(6px)" } : null),
      });

      if (useScrub) {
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
        ...(touchy ? {} : { filter: "blur(0px)" }),
        duration: touchy ? 0.5 : 0.95,
        stagger: touchy ? Math.min(stagger, 0.06) : stagger,
        ease: touchy ? "power2.out" : "expo.out",
        scrollTrigger: {
          trigger: root,
          start: touchy ? "top 94%" : start,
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
