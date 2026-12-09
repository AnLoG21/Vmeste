import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import LandingIcon from "../LandingIcon.jsx";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const NOTES = [
  {
    icon: "apps",
    title: "В кабинете",
    text: "Статус записи обновился — видно сразу.",
  },
  {
    icon: "mic",
    title: "Push на телефон",
    text: "Android: напоминание до визита без SMS.",
  },
  {
    icon: "sparkles",
    title: "Email клиенту",
    text: "Подтверждение и детали слота на почту.",
  },
];

const LABELS = ["Сначала в кабинете", "Потом push", "И email — если нужен"];

/**
 * Pinned notify cascade — works on mobile (ScrollTrigger.pin, no CSS sticky).
 */
export default function LandingNotifyScene() {
  const rootRef = useRef(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const narrow = window.matchMedia("(max-width: 900px)").matches;
      const native = document.documentElement.classList.contains("native-app");
      const pin = root.querySelector(".landing-notify-pin");
      const cards = [...root.querySelectorAll(".landing-notify-card")];
      const caption = root.querySelector(".landing-notify-caption strong");
      const fill = root.querySelector(".landing-notify-progress-fill");

      const apply = (idx) => {
        cards.forEach((card, i) => {
          card.classList.toggle("is-on", i <= idx);
          card.classList.toggle("is-focus", i === idx);
        });
        if (caption) caption.textContent = LABELS[Math.min(LABELS.length - 1, idx)];
        if (fill) fill.style.width = `${((idx + 1) / cards.length) * 100}%`;
      };

      if (reduce) {
        apply(cards.length - 1);
        return;
      }

      apply(0);
      cards.forEach((card, i) => {
        gsap.set(card, { opacity: i === 0 ? 1 : 0.28, y: i === 0 ? 0 : 16 });
      });

      let last = -1;
      ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: () => `+=${window.innerHeight * (native ? 1.25 : narrow ? 1.4 : 1.55)}`,
        pin: pin || root,
        pinSpacing: true,
        anticipatePin: 1,
        scrub: native || narrow ? 0.7 : 0.95,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const idx = Math.min(cards.length - 1, Math.floor(Math.min(self.progress, 0.999) * cards.length));
          if (idx === last) return;
          last = idx;
          apply(idx);
          cards.forEach((card, i) => {
            gsap.to(card, {
              opacity: i <= idx ? 1 : 0.28,
              y: i <= idx ? 0 : 12,
              duration: 0.32,
              overwrite: "auto",
              ease: "power2.out",
            });
          });
        },
      });

      requestAnimationFrame(() => ScrollTrigger.refresh());
    },
    { scope: rootRef }
  );

  return (
    <section ref={rootRef} className="landing-notify-scene" aria-labelledby="landing-notify-title">
      <div className="landing-notify-pin">
        <div className="landing-notify-pin-inner">
          <div className="landing-notify-copy">
            <h2 id="landing-notify-title">Клиент узнаёт сам</h2>
            <p className="landing-section-lead landing-notify-caption">
              Сейчас: <strong>Сначала в кабинете</strong>
            </p>
            <div className="landing-notify-progress" aria-hidden="true">
              <span className="landing-notify-progress-fill" />
            </div>
          </div>
          <div className="landing-notify-stack" aria-hidden="true">
            {NOTES.map((note) => (
              <article key={note.title} className="landing-notify-card">
                <span className="landing-notify-icon">
                  <LandingIcon name={note.icon} />
                </span>
                <div>
                  <strong>{note.title}</strong>
                  <p>{note.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
