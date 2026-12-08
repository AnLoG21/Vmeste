import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

/**
 * React Bits–inspired sheen sweep across text (CSS + GSAP, no Motion).
 */
export default function ShinyText({ text, as: Tag = "span", className = "", speed = 2.4 }) {
  const ref = useRef(null);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.fromTo(
        el,
        { backgroundPosition: "120% center" },
        {
          backgroundPosition: "-20% center",
          duration: speed,
          ease: "none",
          repeat: -1,
        }
      );
    },
    { scope: ref, dependencies: [speed, text] }
  );

  return (
    <Tag ref={ref} className={`shiny-text ${className}`.trim()}>
      {text}
    </Tag>
  );
}
