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
  y = 22,
  stagger = 0.07,
  start = "top 88%",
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

      gsap.set(items, { autoAlpha: 0, y });
      gsap.to(items, {
        autoAlpha: 1,
        y: 0,
        duration: 0.65,
        stagger,
        ease: "power3.out",
        scrollTrigger: {
          trigger: root,
          start,
          once: true,
        },
      });
    },
    { scope: ref, dependencies: [itemSelector, y, stagger, start] }
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
