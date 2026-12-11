import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const SCENES = [
  {
    id: "map",
    src: "/video/product-film/01-map-city.mp4",
    label: "Карта",
    kicker: "Находят вас",
    title: "Рядом на карте — с отзывами",
    text: "Клиент видит вас рядом, читает отзывы и выбирает без звонков и агрегаторов.",
    pop: { title: "4.9 · отзывы", body: "Живой рейтинг у точки на карте" },
  },
  {
    id: "salon",
    src: "/video/product-film/02-salon.mp4",
    label: "Салон",
    kicker: "Красота",
    title: "Запись на стрижку за минуту",
    text: "Мастер и время выбираются сами — слот сразу появляется в вашем кабинете.",
    pop: { title: "Новая запись", body: "Анна · стрижка · 10:00" },
  },
  {
    id: "auto",
    src: "/video/product-film/03-autoservice.mp4",
    label: "Авто",
    kicker: "Сервис",
    title: "Машина на виду на каждом этапе",
    text: "Приёмка, диагностика, ремонт, готово — клиент следит за статусом по ходу работ.",
    pop: { title: "Статус авто", body: "Диагностика → в работе" },
  },
  {
    id: "cafe",
    src: "/video/product-film/04-cafe-qr.mp4",
    label: "Кафе",
    kicker: "Зал",
    title: "QR на столе — меню и заказ",
    text: "Сканировал код за столиком: меню, заказ на кухню и оплата без ожидания официанта.",
    pop: { title: "Стол 4", body: "Заказ ушёл на кухню" },
  },
  {
    id: "delivery",
    src: "/video/product-film/05-delivery.mp4",
    label: "Доставка",
    kicker: "Еда",
    title: "Доставка из вашего меню",
    text: "Тот же кабинет собирает заказ, передаёт курьеру и показывает путь клиенту.",
    pop: { title: "Курьер в пути", body: "Обед · около 25 минут" },
  },
  {
    id: "together",
    src: "/video/product-film/06-together.mp4",
    label: "Вместе",
    kicker: "Суть",
    title: "Один продукт — вся локальная жизнь",
    text: "Салон, авто, кафе и доставка сходятся в одном пульсе: записи, заказы, чаты и push.",
    pop: { title: "Один кабинет", body: "Записи · заказы · чаты · push" },
  },
];

const CROSSFADE = 0.42;
const SHOW_AT = 0.04;
const HIDE_AT = 0.015;
/** Ignore micro seeks — cuts decoder thrash / keyframe jitter. */
const SEEK_EPS = 0.05;

function clamp01(v) {
  return Math.min(1, Math.max(0, v));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Soft equal-power mix — smoother dissolve without mid flash. */
function mixOut(t) {
  return Math.cos(clamp01(t) * Math.PI * 0.5);
}
function mixIn(t) {
  return Math.sin(clamp01(t) * Math.PI * 0.5);
}

function scrubTo(video, t) {
  if (!video || video.readyState < 1) return;
  const dur = video.duration;
  if (!Number.isFinite(dur) || dur <= 0) return;
  const target = Math.min(dur * 0.985, Math.max(0, t));
  if (Math.abs((video.currentTime || 0) - target) < SEEK_EPS) return;
  if (video.seeking) return;
  try {
    if (typeof video.fastSeek === "function") video.fastSeek(target);
    else video.currentTime = target;
  } catch {
    /* ignore seek races */
  }
}

/**
 * True scroll-scrubbed product film: videos stay paused; currentTime
 * is driven only by scroll progress. Stop scrolling → frame freezes.
 */
export default function LandingProductFilm() {
  const rootRef = useRef(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const narrow = window.matchMedia("(max-width: 900px)").matches;
      const native = document.documentElement.classList.contains("native-app");
      const pin = root.querySelector(".landing-reel-pin");
      const layers = [...root.querySelectorAll(".landing-reel-layer")];
      const videos = [...root.querySelectorAll(".landing-reel-video")];
      const glass = root.querySelector(".landing-reel-glass");
      const kicker = root.querySelector(".landing-reel-kicker");
      const title = root.querySelector(".landing-reel-title");
      const text = root.querySelector(".landing-reel-text");
      const stage = root.querySelector(".landing-reel-stage-label");
      const fill = root.querySelector(".landing-reel-progress-fill");
      const timecode = root.querySelector(".landing-reel-timecode");
      const dots = [...root.querySelectorAll(".landing-reel-dots button")];
      const pop = root.querySelector(".landing-reel-pop");
      const popTitle = root.querySelector(".landing-reel-pop strong");
      const popBody = root.querySelector(".landing-reel-pop p");

      let copyIndex = -1;
      let copyTween = null;
      let targetProgress = 0;
      let visualProgress = 0;
      let ticking = false;
      let lastHud = -1;

      const ensureReady = (video) => {
        if (!video) return;
        if (!video.src && video.dataset.src) {
          video.src = video.dataset.src;
          video.load();
        }
      };

      const setCopy = (index, animate) => {
        if (index === copyIndex) return;
        copyIndex = index;
        const scene = SCENES[index];
        const write = () => {
          if (kicker) kicker.textContent = scene.kicker;
          if (title) title.textContent = scene.title;
          if (text) text.textContent = scene.text;
          if (stage) stage.textContent = scene.label;
          if (popTitle) popTitle.textContent = scene.pop.title;
          if (popBody) popBody.textContent = scene.pop.body;
          dots.forEach((d, i) => d.classList.toggle("is-on", i === index));
        };

        if (!animate || !glass) {
          write();
          return;
        }

        copyTween?.kill();
        copyTween = gsap
          .timeline()
          .to(glass, { autoAlpha: 0.45, y: 6, duration: 0.32, ease: "power1.inOut" })
          .add(write)
          .to(glass, { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" });
      };

      const applyVisual = (progress) => {
        const p = clamp01(progress);
        const n = SCENES.length;
        const raw = Math.min(n - 0.0001, p * n);
        const index = Math.min(n - 1, Math.floor(raw));
        const local = raw - index;
        const next = Math.min(n - 1, index + 1);

        const fadeT = smoothstep(1 - CROSSFADE, 1, local);
        const weights = new Array(n).fill(0);
        weights[index] = mixOut(fadeT);
        if (next !== index) weights[next] = mixIn(fadeT);

        let sum = weights.reduce((a, b) => a + b, 0) || 1;
        for (let i = 0; i < n; i++) weights[i] /= sum;

        let topI = index;
        for (let i = 0; i < n; i++) {
          if (weights[i] > weights[topI]) topI = i;
        }

        layers.forEach((layer, i) => {
          const w = weights[i];
          const on = w > HIDE_AT;
          if (on) ensureReady(videos[i]);
          gsap.set(layer, {
            opacity: w,
            visibility: on ? "visible" : "hidden",
            zIndex: i === topI ? 4 : on ? 2 : 1,
            force3D: true,
          });
          layer.classList.toggle("is-on", i === topI);
        });

        // Frame-locked scrub: each scene plays 0→end only while it is primary.
        // Incoming next stays on first frame during fade-in (do NOT scrub 0→0.2
        // here — that replayed every scene opening twice). Outgoing stays on end.
        const scrubLocal = (i, loc) => {
          const video = videos[i];
          if (!video || weights[i] < SHOW_AT) return;
          ensureReady(video);
          if (!video.paused) video.pause();
          if (video.readyState < 1 || !Number.isFinite(video.duration) || video.duration <= 0) return;
          scrubTo(video, clamp01(loc) * video.duration);
        };

        scrubLocal(index, local);
        if (next !== index && weights[next] > SHOW_AT) scrubLocal(next, 0);
        if (index > 0 && weights[index - 1] > SHOW_AT) scrubLocal(index - 1, 0.98);

        if (topI + 1 < n) ensureReady(videos[topI + 1]);

        setCopy(topI, true);

        const hudBucket = Math.floor(p * 120);
        if (hudBucket !== lastHud) {
          lastHud = hudBucket;
          if (fill) fill.style.transform = `scaleX(${p})`;
          if (timecode) {
            const sec = Math.min(59, Math.floor(p * 54));
            timecode.textContent = `00:${String(sec).padStart(2, "0")}`;
          }
        }

        if (pop) {
          const mid = smoothstep(0.22, 0.4, local) * (1 - smoothstep(0.7, 0.9, local));
          const popA = mid * (1 - fadeT * 0.92);
          gsap.set(pop, {
            opacity: popA,
            y: (1 - popA) * 10,
            scale: 0.985 + popA * 0.015,
            force3D: true,
          });
        }
      };

      const tick = () => {
        if (!ticking) return;
        const delta = targetProgress - visualProgress;
        if (Math.abs(delta) < 0.00003) {
          visualProgress = targetProgress;
          applyVisual(visualProgress);
          ticking = false;
          return;
        }
        const dt = Math.min(0.05, gsap.ticker.deltaRatio(60) / 60);
        const ease = native || narrow ? 8 : 5.4;
        visualProgress += delta * (1 - Math.exp(-dt * ease));
        applyVisual(visualProgress);
      };

      videos.forEach((v) => {
        v.muted = true;
        v.defaultMuted = true;
        v.playsInline = true;
        v.loop = false;
        v.removeAttribute("loop");
        v.pause();
        v.playbackRate = 1;
        v.setAttribute("playsinline", "");
        v.setAttribute("webkit-playsinline", "");
        v.setAttribute("muted", "");
        v.preload = "auto";
      });

      videos.forEach((v) => ensureReady(v));

      if (reduce) {
        applyVisual(0);
        const v0 = videos[0];
        if (v0) {
          scrubTo(v0, 0);
          v0.play?.().catch(() => {});
        }
        return;
      }

      applyVisual(0);
      gsap.set(glass, { autoAlpha: 1, y: 0 });

      // Enough travel so each second of footage has scroll room (shorter on phones)
      const travel = () => {
        const known = videos.reduce((sum, v) => sum + (Number.isFinite(v.duration) ? v.duration : 0), 0);
        const seconds = known > 8 ? known : SCENES.length * 5.2;
        const perSec = native ? 150 : narrow ? 165 : 255;
        const minMul = native ? 4.6 : narrow ? 5.2 : 8.5;
        const px = seconds * perSec;
        return Math.max(window.innerHeight * minMul, px);
      };

      const setReelActive = (on) => {
        document.documentElement.classList.toggle("landing-reel-active", Boolean(on));
      };

      ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: () => `+=${travel()}`,
        pin: pin || root,
        pinSpacing: true,
        anticipatePin: 1,
        scrub: native || narrow ? 1.05 : 1.4,
        invalidateOnRefresh: true,
        onToggle: (self) => setReelActive(self.isActive),
        onUpdate: (self) => {
          targetProgress = self.progress;
          ticking = true;
        },
        onRefresh: (self) => {
          targetProgress = self.progress;
          visualProgress = self.progress;
          applyVisual(visualProgress);
          setReelActive(self.isActive);
        },
      });

      gsap.ticker.add(tick);

      videos.forEach((video) => {
        video.addEventListener("loadedmetadata", () => {
          ScrollTrigger.refresh();
          applyVisual(visualProgress);
        });
      });

      requestAnimationFrame(() => ScrollTrigger.refresh());

      return () => {
        setReelActive(false);
        gsap.ticker.remove(tick);
        copyTween?.kill();
        videos.forEach((v) => v.pause());
      };
    },
    { scope: rootRef }
  );

  return (
    <section ref={rootRef} className="landing-reel" aria-labelledby="landing-reel-title">
      <div className="landing-reel-pin">
        <div className="landing-reel-viewport" aria-hidden="true">
          {SCENES.map((scene, i) => (
            <div
              key={scene.id}
              className={["landing-reel-layer", i === 0 ? "is-on" : ""].filter(Boolean).join(" ")}
            >
              <video
                className="landing-reel-video"
                src={scene.src}
                data-src={scene.src}
                muted
                playsInline
                preload="auto"
                disablePictureInPicture
                tabIndex={-1}
              />
            </div>
          ))}
          <div className="landing-reel-shade" />
        </div>

        <header className="landing-reel-hud" aria-hidden="true">
          <p className="landing-reel-stage-label">Карта</p>
          <p className="landing-reel-timecode">00:00</p>
          <div className="landing-reel-progress">
            <span className="landing-reel-progress-fill" />
          </div>
          <div className="landing-reel-dots">
            {SCENES.map((scene) => (
              <button
                key={scene.id}
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                title={scene.label}
              />
            ))}
          </div>
        </header>

        <aside className="landing-reel-pop" aria-hidden="true">
          <strong>4.9 · отзывы</strong>
          <p>Живой рейтинг у точки на карте</p>
        </aside>

        <div className="landing-reel-glass">
          <p className="landing-reel-kicker">Находят вас</p>
          <h2 id="landing-reel-title" className="landing-reel-title">
            Рядом на карте — с отзывами
          </h2>
          <p className="landing-reel-text">
            Клиент видит вас рядом, читает отзывы и выбирает без звонков и агрегаторов.
          </p>
        </div>
      </div>
    </section>
  );
}
