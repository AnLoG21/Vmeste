import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Soft scroll storytelling for the marketing landing:
 * section title parallax, scrubbed panels, floating ornaments, glare follow.
 */
export default function LandingScrollBlocks({ rootSelector = ".landing" } = {}) {
  useGSAP(() => {
    const root = document.querySelector(rootSelector);
    if (!root) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const desktop = window.matchMedia("(min-width: 901px)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const touchy =
      document.documentElement.classList.contains("native-app") ||
      window.matchMedia("(max-width: 900px), (hover: none), (pointer: coarse)").matches;

    const wireAppMeet = () => {
      const appBlock = root.querySelector(".landing-app-download");
      if (!appBlock) return;
      const copy = appBlock.querySelector(".landing-app-download-copy");
      const qr = appBlock.querySelector(".landing-app-download-qr");
      if (!copy || !qr) return;

      const fromX = touchy ? 56 : 96;
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: appBlock,
          start: "top bottom",
          end: touchy ? "top 45%" : "center 55%",
          scrub: touchy ? 0.55 : 0.9,
          invalidateOnRefresh: true,
        },
      });
      tl.fromTo(
        copy,
        { x: -fromX, opacity: 0.05, visibility: "visible" },
        { x: 0, opacity: 1 },
        0
      ).fromTo(
        qr,
        { x: fromX, opacity: 0.05, rotate: touchy ? 5 : 9, visibility: "visible" },
        { x: 0, opacity: 1, rotate: 0 },
        0
      );
      requestAnimationFrame(() => ScrollTrigger.refresh());
    };

    // Android WebView / phones: avoid blur scrub; keep side-meet for app block.
    if (touchy) {
      const soft = root.querySelectorAll(
        ".landing-scroll-panel, .landing-delivery-card, .landing-cta"
      );
      soft.forEach((el) => {
        gsap.fromTo(
          el,
          { y: 18, opacity: 0.2 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            ease: "power2.out",
            scrollTrigger: { trigger: el, start: "top 92%", once: true },
          }
        );
      });
      wireAppMeet();
      return;
    }

    const sections = root.querySelectorAll(
      ".landing-section, .landing-fold, .landing-section--automation"
    );
    sections.forEach((section) => {
      const title = section.querySelector(":scope > h2, :scope .landing-fold-toggle h2, :scope .landing-automation-text > h2");
      const lead = section.querySelector(
        ":scope > .landing-section-lead, :scope .landing-fold-panel > .landing-section-lead, :scope .landing-automation-text > p"
      );
      if (!title && !lead) return;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top 92%",
          end: "top 28%",
          scrub: 1.15,
        },
      });
      if (title) {
        gsap.set(title, { y: 28, opacity: 0.35, visibility: "visible" });
        tl.to(title, { y: 0, opacity: 1, ease: "none" }, 0);
      }
      if (lead) {
        gsap.set(lead, { y: 18, opacity: 0.25, visibility: "visible" });
        tl.to(lead, { y: 0, opacity: 1, ease: "none" }, 0.08);
      }
    });

    root.querySelectorAll(".landing-scroll-panel").forEach((panel) => {
      gsap.fromTo(
        panel,
        { y: 48, opacity: 0, scale: 0.975, filter: "blur(8px)", visibility: "visible" },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          filter: "blur(0px)",
          ease: "none",
          scrollTrigger: {
            trigger: panel,
            start: "top 90%",
            end: "top 55%",
            scrub: 1.25,
          },
        }
      );
    });

    root.querySelectorAll(".landing-float-orb").forEach((orb, i) => {
      const dir = i % 2 === 0 ? 1 : -1;
      gsap.to(orb, {
        y: dir * (desktop ? 56 : 28),
        x: dir * (desktop ? 18 : 8),
        rotate: dir * 8,
        ease: "none",
        scrollTrigger: {
          trigger: orb.parentElement || root,
          start: "top bottom",
          end: "bottom top",
          scrub: 1.4,
        },
      });
      gsap.to(orb, {
        scale: 1.06,
        duration: 3.6 + i * 0.4,
        yoyo: true,
        repeat: -1,
        ease: "sine.inOut",
      });
    });

    const ribbon = root.querySelector(".landing-float-band-track");
    if (ribbon) {
      gsap.to(ribbon, {
        xPercent: -35,
        ease: "none",
        scrollTrigger: {
          trigger: ribbon.parentElement,
          start: "top bottom",
          end: "bottom top",
          scrub: 1.5,
        },
      });
    }

    const delivery = root.querySelector(".landing-delivery-grid");
    if (delivery) {
      const cards = delivery.querySelectorAll(".landing-delivery-card");
      gsap.fromTo(
        cards,
        { y: 36, opacity: 0, visibility: "visible" },
        {
          y: 0,
          opacity: 1,
          stagger: 0.08,
          ease: "none",
          scrollTrigger: {
            trigger: delivery,
            start: "top 85%",
            end: "top 45%",
            scrub: 1.2,
          },
        }
      );
    }

    const cta = root.querySelector(".landing-cta");
    if (cta) {
      gsap.fromTo(
        cta,
        { scale: 0.97, opacity: 0.55, visibility: "visible" },
        {
          scale: 1,
          opacity: 1,
          ease: "none",
          scrollTrigger: {
            trigger: cta,
            start: "top 88%",
            end: "top 55%",
            scrub: 1.3,
          },
        }
      );
    }

    wireAppMeet();

    if (fine) {
      const glareCards = root.querySelectorAll(".landing-glare-card, .landing-biz-card, .landing-demo-sphere");
      const cleanups = [];
      glareCards.forEach((card) => {
        const onMove = (e) => {
          const r = card.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * 100;
          const y = ((e.clientY - r.top) / r.height) * 100;
          card.style.setProperty("--glare-x", `${x}%`);
          card.style.setProperty("--glare-y", `${y}%`);
        };
        card.addEventListener("pointermove", onMove);
        cleanups.push(() => card.removeEventListener("pointermove", onMove));
      });
      return () => cleanups.forEach((fn) => fn());
    }
  }, { dependencies: [rootSelector] });

  return null;
}
