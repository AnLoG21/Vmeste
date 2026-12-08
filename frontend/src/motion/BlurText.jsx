import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

/**
 * React Bits–inspired blur/stagger text reveal, driven by GSAP (no Motion dep).
 * Keeps real text for SEO/a11y via visually-hidden full string.
 */
export default function BlurText({
  text,
  as: Tag = "span",
  className = "",
  delay = 0.04,
  blur = 8,
  y = 14,
  animateBy = "words",
}) {
  const rootRef = useRef(null);

  useGSAP(
    () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const pieces = rootRef.current?.querySelectorAll("[data-blur-piece]");
      if (!pieces?.length) return;
      if (reduce) {
        gsap.set(pieces, { autoAlpha: 1, y: 0, filter: "blur(0px)" });
        return;
      }
      gsap.fromTo(
        pieces,
        { autoAlpha: 0, y, filter: `blur(${blur}px)` },
        {
          autoAlpha: 1,
          y: 0,
          filter: "blur(0px)",
          duration: 0.7,
          delay: 0.18,
          ease: "expo.out",
          stagger: delay,
        }
      );
    },
    { scope: rootRef, dependencies: [text, animateBy, delay, blur, y] }
  );

  const parts =
    animateBy === "chars"
      ? Array.from(text)
      : text.split(/(\s+)/).filter((p) => p.length);

  return (
    <Tag className={className} ref={rootRef}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="blur-text-visual">
        {parts.map((part, i) =>
          /^\s+$/.test(part) ? (
            <span key={`s-${i}`}>{"\u00A0"}</span>
          ) : (
            <span key={`p-${i}`} data-blur-piece className="blur-text-piece">
              {part}
            </span>
          )
        )}
      </span>
    </Tag>
  );
}
