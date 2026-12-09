import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const SLOTS = [
  { time: "10:00", label: "Стрижка · Анна", kind: "booked" },
  { time: "11:30", label: "Диагностика · Авто", kind: "booked" },
  { time: "13:15", label: "Стол 4 · Кафе", kind: "booked" },
  { time: "15:40", label: "Самовывоз · Магазин", kind: "booked" },
  { time: "16:20", label: "Свободно", kind: "free" },
];

const BEATS = [
  {
    step: "01",
    title: "Утро без звонков",
    text: "Календарь пустой — клиенты ещё не записались. Вы не сидите у телефона.",
    clock: "09:12",
    active: -1,
    toast: false,
    stamp: false,
  },
  {
    step: "02",
    title: "Пришла запись",
    text: "Анна выбрала слот сама. Уведомление всплывает сразу — слот загорается.",
    clock: "10:00",
    active: 0,
    toast: true,
    stamp: false,
  },
  {
    step: "03",
    title: "День набирается",
    text: "Автосервис, кафе, магазин — слоты заполняются по ходу дня из карты и ссылки.",
    clock: "15:40",
    active: 3,
    toast: true,
    stamp: false,
  },
  {
    step: "04",
    title: "Подтверждено",
    text: "Вы подтверждаете или просто смотрите статус. Без переписок «а вы свободны?».",
    clock: "16:20",
    active: 0,
    toast: true,
    stamp: true,
  },
];

/**
 * Pinned scroll story — works on mobile too.
 * Uses ScrollTrigger.pin (CSS sticky fails under page overflow ancestors).
 */
export default function LandingLiveScene() {
  const rootRef = useRef(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const narrow = window.matchMedia("(max-width: 900px)").matches;
      const native = document.documentElement.classList.contains("native-app");
      const pin = root.querySelector(".landing-live-pin");

      const captionStep = root.querySelector(".landing-live-caption-step");
      const captionTitle = root.querySelector(".landing-live-caption-title");
      const captionText = root.querySelector(".landing-live-caption-text");
      const clock = root.querySelector(".landing-live-clock");
      const rows = [...root.querySelectorAll(".landing-live-row")];
      const toast = root.querySelector(".landing-live-toast");
      const stamp = root.querySelector(".landing-live-stamp");
      const dots = [...root.querySelectorAll(".landing-live-dot-nav button")];
      const filled = root.querySelector(".landing-live-progress-fill");
      const glow = root.querySelector(".landing-live-glow");

      const applyBeat = (index) => {
        const beat = BEATS[Math.max(0, Math.min(BEATS.length - 1, index))];
        if (captionStep) captionStep.textContent = beat.step;
        if (captionTitle) captionTitle.textContent = beat.title;
        if (captionText) captionText.textContent = beat.text;
        if (clock) clock.textContent = beat.clock;

        rows.forEach((row, i) => {
          const emptyMorning = beat.active < 0;
          const filledDay = beat.active >= 3;
          const lit = emptyMorning ? false : filledDay ? i < rows.length - 1 : i <= beat.active;
          const focus = emptyMorning
            ? false
            : filledDay
              ? i === 3
              : i === beat.active || (beat.stamp && i === 0);
          row.classList.toggle("is-on", lit || Boolean(beat.stamp && i === 0));
          row.classList.toggle("is-focus", focus);
          row.classList.toggle("is-dim", emptyMorning && i < rows.length - 1);
        });

        if (toast) toast.classList.toggle("is-on", beat.toast);
        if (stamp) stamp.classList.toggle("is-on", beat.stamp);
        dots.forEach((dot, i) => dot.classList.toggle("is-on", i === index));
        if (filled) filled.style.width = `${((index + 1) / BEATS.length) * 100}%`;
      };

      if (reduce) {
        applyBeat(BEATS.length - 1);
        return;
      }

      applyBeat(0);
      if (toast) gsap.set(toast, { autoAlpha: 0, y: 16 });
      if (stamp) gsap.set(stamp, { autoAlpha: 0, scale: 0.85, rotate: -14 });
      if (glow) gsap.set(glow, { opacity: 0.4, scale: 0.94 });
      rows.forEach((row) => gsap.set(row, { opacity: 0.35, y: narrow ? 8 : 14 }));

      let lastBeat = -1;
      const setBeatFromProgress = (p) => {
        const idx = Math.min(BEATS.length - 1, Math.floor(Math.min(p, 0.999) * BEATS.length));
        if (idx === lastBeat) return;
        lastBeat = idx;
        applyBeat(idx);

        const beat = BEATS[idx];
        rows.forEach((row, i) => {
          let opacity = 0.3;
          if (beat.active < 0) opacity = i === rows.length - 1 ? 0.75 : 0.28;
          else if (beat.active >= 3) opacity = i < rows.length - 1 ? 1 : 0.45;
          else opacity = i <= beat.active ? 1 : 0.3;
          gsap.to(row, { opacity, y: 0, duration: 0.35, overwrite: "auto", ease: "power2.out" });
        });

        if (toast) {
          gsap.to(toast, {
            autoAlpha: beat.toast ? 1 : 0,
            y: beat.toast ? 0 : 12,
            duration: 0.35,
            overwrite: "auto",
            ease: "power2.out",
          });
        }
        if (stamp) {
          gsap.to(stamp, {
            autoAlpha: beat.stamp ? 1 : 0,
            scale: beat.stamp ? 1 : 0.85,
            rotate: beat.stamp ? -6 : -14,
            duration: 0.4,
            overwrite: "auto",
            ease: "power2.out",
          });
        }
        if (glow) {
          gsap.to(glow, {
            opacity: 0.45 + idx * 0.14,
            scale: 0.96 + idx * 0.04,
            duration: 0.4,
            overwrite: "auto",
          });
        }
      };

      const travel = () => window.innerHeight * (native ? 1.7 : narrow ? 1.9 : 2.15);

      ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: () => `+=${travel()}`,
        pin: pin || root,
        pinSpacing: true,
        anticipatePin: 1,
        scrub: native || narrow ? 0.7 : 1.05,
        invalidateOnRefresh: true,
        onUpdate: (self) => setBeatFromProgress(self.progress),
        onRefresh: (self) => setBeatFromProgress(self.progress),
      });

      requestAnimationFrame(() => ScrollTrigger.refresh());
    },
    { scope: rootRef }
  );

  return (
    <section ref={rootRef} className="landing-live-scene" aria-labelledby="landing-live-title">
      <div className="landing-live-pin">
        <div className="landing-live-pin-inner">
          <div className="landing-live-caption">
            <p className="landing-live-caption-step" aria-hidden="true">
              01
            </p>
            <h2 id="landing-live-title" className="landing-live-caption-title">
              Утро без звонков
            </h2>
            <p className="landing-live-caption-text">
              Календарь пустой — клиенты ещё не записались. Вы не сидите у телефона.
            </p>
            <div className="landing-live-progress" aria-hidden="true">
              <span className="landing-live-progress-fill" />
            </div>
            <div className="landing-live-dot-nav" aria-hidden="true">
              {BEATS.map((beat) => (
                <button key={beat.step} type="button" tabIndex={-1} aria-hidden="true" />
              ))}
            </div>
          </div>

          <div className="landing-live-frame">
            <div className="landing-live-glow" aria-hidden="true" />
            <div className="landing-live-stage" aria-hidden="true">
              <div className="landing-live-board">
                <header className="landing-live-board-head">
                  <div>
                    <span className="landing-live-kicker">Сегодня</span>
                    <strong>Расписание</strong>
                  </div>
                  <time className="landing-live-clock">09:12</time>
                </header>

                <ul className="landing-live-rows">
                  {SLOTS.map((slot) => (
                    <li
                      key={slot.time + slot.label}
                      className={["landing-live-row", slot.kind === "free" ? "is-muted" : ""].filter(Boolean).join(" ")}
                    >
                      <time>{slot.time}</time>
                      <span>{slot.label}</span>
                      <em className="landing-live-dot" />
                    </li>
                  ))}
                </ul>

                <span className="landing-live-stamp">подтверждено</span>
              </div>

              <aside className="landing-live-toast">
                <span className="landing-live-toast-pulse" />
                <div>
                  <strong>Новая запись</strong>
                  <p>Анна · стрижка · 10:00</p>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
