import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/**
 * Cycles hero pad rows while the hero is in view — works on mobile too.
 */
export default function LandingHeroPadLive({ rootRef }) {
  useEffect(() => {
    const root = rootRef?.current;
    if (!root) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const rows = [...root.querySelectorAll(".landing-hero-pad-list li")];
    if (rows.length < 2) return;

    let idx = 0;
    let timer = null;

    const paint = () => {
      rows.forEach((row, i) => {
        row.classList.toggle("is-active", i === idx);
        row.classList.toggle("is-muted", i === rows.length - 1 && i !== idx);
      });
    };

    const play = () => {
      paint();
      timer = window.setInterval(() => {
        idx = (idx + 1) % rows.length;
        paint();
      }, 2200);
    };

    const stop = () => {
      if (timer) window.clearInterval(timer);
      timer = null;
    };

    const st = ScrollTrigger.create({
      trigger: root,
      start: "top 80%",
      end: "bottom 15%",
      onEnter: play,
      onEnterBack: play,
      onLeave: stop,
      onLeaveBack: stop,
    });

    return () => {
      stop();
      st.kill();
    };
  }, [rootRef]);

  return null;
}
