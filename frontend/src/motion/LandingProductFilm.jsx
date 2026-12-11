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
 * Desktop: true scroll-scrub (paused videos, currentTime from scroll).
 * Phone / touch: lite mode — no seek-scrub (decoder thrash). Scroll only
 * crossfades scenes; the active clip plays normally.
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
      const coarse = window.matchMedia("(hover: none), (pointer: coarse)").matches;
      /** Mobile/touch cannot keep up with random-access video seeks. */
      const lite = narrow || native || coarse;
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
      let playingIndex = -1;
      let lastLiteTop = -1;
      let lastLiteOpacityBucket = -1;

      const ensureReady = (video) => {
        if (!video) return;
        if (!video.getAttribute("src") && video.dataset.src) {
          video.src = video.dataset.src;
          video.load();
        }
      };

      const playScene = (index) => {
        if (index === playingIndex) return;
        playingIndex = index;
        const nextI = Math.min(SCENES.length - 1, index + 1);
        ensureReady(videos[index]);
        if (nextI !== index) ensureReady(videos[nextI]);
        videos.forEach((v, i) => {
          if (i === index) {
            const start = () => {
              try {
                if (v.currentTime > 0.05) v.currentTime = 0;
              } catch {
                /* ignore */
              }
              v.play?.().catch(() => {});
            };
            if (v.readyState >= 2) start();
            else v.addEventListener("loadeddata", start, { once: true });
          } else if (!v.paused) {
            v.pause();
          }
        });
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

        if (!animate || !glass || lite) {
          write();
          if (glass && lite) gsap.set(glass, { autoAlpha: 1, y: 0 });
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

        const fadeSpan = lite ? 0.22 : CROSSFADE;
        const fadeT = smoothstep(1 - fadeSpan, 1, local);
        const weights = new Array(n).fill(0);
        weights[index] = mixOut(fadeT);
        if (next !== index) weights[next] = mixIn(fadeT);

        let sum = weights.reduce((a, b) => a + b, 0) || 1;
        for (let i = 0; i < n; i++) weights[i] /= sum;

        let topI = index;
        for (let i = 0; i < n; i++) {
          if (weights[i] > weights[topI]) topI = i;
        }

        if (lite) {
          // Throttle opacity writes — scroll remains smooth; decoder is not sought.
          const opacityBucket = Math.floor(fadeT * 12) + topI * 20;
          if (opacityBucket !== lastLiteOpacityBucket || topI !== lastLiteTop) {
            lastLiteOpacityBucket = opacityBucket;
            layers.forEach((layer, i) => {
              const w = weights[i];
              const on = w > HIDE_AT;
              if (on) ensureReady(videos[i]);
              layer.style.opacity = String(w);
              layer.style.visibility = on ? "visible" : "hidden";
              layer.style.zIndex = String(i === topI ? 4 : on ? 2 : 1);
              layer.classList.toggle("is-on", i === topI);
            });
          }
          if (topI !== lastLiteTop) {
            lastLiteTop = topI;
            playScene(topI);
            setCopy(topI, false);
          }
        } else {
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
        }

        const hudBucket = Math.floor(p * (lite ? 40 : 120));
        if (hudBucket !== lastHud) {
          lastHud = hudBucket;
          if (fill) fill.style.transform = `scaleX(${p})`;
          if (timecode) {
            const sec = Math.min(59, Math.floor(p * 54));
            timecode.textContent = `00:${String(sec).padStart(2, "0")}`;
          }
        }

        if (pop) {
          if (lite) {
            const show = local > 0.18 && local < 0.82;
            pop.style.opacity = show ? "1" : "0";
            pop.style.transform = show ? "translate3d(0,0,0)" : "translate3d(0,8px,0)";
          } else {
            const mid = smoothstep(0.22, 0.4, local) * (1 - smoothstep(0.7, 0.9, local));
            const popA = mid * (1 - fadeT * 0.92);
            gsap.set(pop, {
              opacity: popA,
              y: (1 - popA) * 10,
              scale: 0.985 + popA * 0.015,
              force3D: true,
            });
          }
        }
      };

      const tick = () => {
        if (!ticking) return;
        const delta = targetProgress - visualProgress;
        if (Math.abs(delta) < (lite ? 0.0008 : 0.00003)) {
          visualProgress = targetProgress;
          applyVisual(visualProgress);
          ticking = false;
          return;
        }
        const dt = Math.min(0.05, gsap.ticker.deltaRatio(60) / 60);
        const ease = lite ? 14 : 5.4;
        visualProgress += delta * (1 - Math.exp(-dt * ease));
        applyVisual(visualProgress);
      };

      videos.forEach((v) => {
        v.muted = true;
        v.defaultMuted = true;
        v.playsInline = true;
        v.loop = Boolean(lite);
        if (lite) v.setAttribute("loop", "");
        else v.removeAttribute("loop");
        v.pause();
        v.playbackRate = 1;
        v.setAttribute("playsinline", "");
        v.setAttribute("webkit-playsinline", "");
        v.setAttribute("muted", "");
        v.preload = lite ? "none" : "auto";
        // Lite: start without src so 6 clips are not decoded at once.
        if (lite && v.dataset.src) {
          v.removeAttribute("src");
          v.load();
        }
      });

      if (!lite) videos.forEach((v) => ensureReady(v));

      if (reduce) {
        ensureReady(videos[0]);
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
      if (lite) playScene(0);

      // Desktop: long travel for frame scrub. Lite: short story beats only.
      const travel = () => {
        if (lite) return Math.max(window.innerHeight * 3.1, SCENES.length * window.innerHeight * 0.55);
        const known = videos.reduce((sum, v) => sum + (Number.isFinite(v.duration) ? v.duration : 0), 0);
        const seconds = known > 8 ? known : SCENES.length * 5.2;
        return Math.max(window.innerHeight * 8.5, seconds * 255);
      };

      const setReelActive = (on) => {
        document.documentElement.classList.toggle("landing-reel-active", Boolean(on));
        if (lite && !on && playingIndex >= 0) {
          videos[playingIndex]?.pause();
        }
        if (lite && on && playingIndex >= 0) {
          videos[playingIndex]?.play?.().catch(() => {});
        }
      };

      ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: () => `+=${travel()}`,
        pin: pin || root,
        pinSpacing: true,
        anticipatePin: lite ? 0 : 1,
        scrub: lite ? 0.35 : 1.4,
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

      if (!lite) {
        videos.forEach((video) => {
          video.addEventListener("loadedmetadata", () => {
            ScrollTrigger.refresh();
            applyVisual(visualProgress);
          });
        });
      }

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
                data-src={scene.src}
                muted
                playsInline
                preload="none"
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
