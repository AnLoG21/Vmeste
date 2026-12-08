import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Lightweight React Bits–style counter (GSAP + ScrollTrigger). */
export default function CountUp({
  to = 0,
  from = 0,
  duration = 1.2,
  suffix = "",
  prefix = "",
  className = "",
  once = true,
}) {
  const ref = useRef(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) {
        el.textContent = `${prefix}${to}${suffix}`;
        return;
      }
      const state = { value: from };
      const tween = gsap.to(state, {
        value: to,
        duration,
        ease: "power2.out",
        onUpdate: () => {
          el.textContent = `${prefix}${Math.round(state.value)}${suffix}`;
        },
        scrollTrigger: {
          trigger: el,
          start: "top 90%",
          once,
        },
      });
      return () => tween.kill();
    },
    { dependencies: [to, from, duration, suffix, prefix, once] }
  );

  return (
    <span ref={ref} className={className}>
      {prefix}
      {from}
      {suffix}
    </span>
  );
}
