import { useEffect, useRef } from "react";
import { ReactLenis } from "lenis/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger);

function preferSmoothScroll() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  // Keep native scroll on touch / narrow viewports / Capacitor RuStore shell.
  if (document.documentElement.classList.contains("native-app")) return false;
  if (window.matchMedia("(max-width: 900px), (hover: none), (pointer: coarse)").matches) return false;
  return true;
}

/**
 * Lenis smooth scroll for the marketing landing only.
 * Driven by GSAP's ticker so ScrollTrigger stays in sync.
 */
export default function LandingSmoothScroll({ children }) {
  const lenisRef = useRef(null);
  const enabled = preferSmoothScroll();

  useEffect(() => {
    if (!enabled) return undefined;
    let lenis;
    let attached = false;
    const update = (time) => lenis?.raf(time * 1000);

    const tryAttach = () => {
      lenis = lenisRef.current?.lenis;
      if (!lenis || attached) return attached;
      attached = true;
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(update);
      gsap.ticker.lagSmoothing(0);
      window.__vmesteLenis = lenis;
      ScrollTrigger.refresh();
      return true;
    };

    tryAttach();
    const id = window.setInterval(() => {
      if (tryAttach()) window.clearInterval(id);
    }, 50);
    const stop = window.setTimeout(() => window.clearInterval(id), 2000);

    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener("load", onLoad);

    return () => {
      window.clearInterval(id);
      window.clearTimeout(stop);
      window.removeEventListener("load", onLoad);
      gsap.ticker.remove(update);
      if (lenis) lenis.off("scroll", ScrollTrigger.update);
      if (window.__vmesteLenis === lenis) delete window.__vmesteLenis;
    };
  }, [enabled]);

  if (!enabled) return children;

  return (
    <ReactLenis
      root
      ref={lenisRef}
      options={{
        autoRaf: false,
        anchors: true,
        autoToggle: true,
        allowNestedScroll: true,
        stopInertiaOnNavigate: true,
        // Softer inertia so scrubbed GSAP panels feel buttery
        duration: 1.25,
        lerp: 0.075,
        smoothWheel: true,
        wheelMultiplier: 0.92,
      }}
    >
      {children}
    </ReactLenis>
  );
}
