import { useEffect, useMemo, useRef, useState } from "react";
import LandingIcon from "./LandingIcon.jsx";
import "./landing.css";
import { SITE_LEGAL } from "./legal/siteLegal.js";
import { API_URL } from "./config.js";
import JsonLd from "./seo/JsonLd.jsx";
import {
  organizationJsonLd,
  softwareApplicationJsonLd,
  websiteJsonLd,
  faqPageJsonLd,
  HOME_FAQ,
} from "./seo/schema.js";
import { setPageMeta } from "./seo/setPageMeta.js";
import LandingDemo from "./LandingDemo.jsx";
import LandingReveal from "./LandingReveal.jsx";
import LandingSectionFold from "./LandingSectionFold.jsx";
import LandingAutomationRequest, { scrollLandingHash } from "./LandingAutomationRequest.jsx";
import { SERVICE_UPDATES, formatUpdateDate } from "./serviceUpdates.js";
import { RUSTORE_APP_URL, rustoreQrUrl } from "./mobileStores.js";
import LandingSmoothScroll from "./motion/LandingSmoothScroll.jsx";
import LandingHeroMotion from "./motion/LandingHeroMotion.jsx";
import BlurText from "./motion/BlurText.jsx";
import CountUp from "./motion/CountUp.jsx";
import StaggerIn from "./motion/StaggerIn.jsx";
import ShinyText from "./motion/ShinyText.jsx";
import LandingOrbField from "./motion/LandingOrbField.jsx";
import Magnet from "./motion/Magnet.jsx";
import LandingScrollProgress from "./motion/LandingScrollProgress.jsx";
import LandingScrollBlocks from "./motion/LandingScrollBlocks.jsx";
import LandingAppMeet from "./motion/LandingAppMeet.jsx";
import LandingProductFilm from "./motion/LandingProductFilm.jsx";
import LandingHeroPadLive from "./motion/LandingHeroPadLive.jsx";

const LIVE_BIZ_CARDS = {
  salon: {
    img: "/landing/biz/biz-salon.jpg",
    live: "Новая запись · Анна · 10:00",
  },
  auto: {
    img: "/landing/biz/biz-auto.jpg",
    live: "Статус · диагностика → в работе",
  },
  cafe: {
    img: "/landing/biz/biz-cafe.jpg",
    live: "Стол 4 · заказ ушёл на кухню",
  },
  shop: {
    img: "/landing/biz/biz-shop.jpg",
    live: "Самовывоз готов · заказ #184",
  },
  market: {
    img: "/landing/biz/biz-market.jpg",
    live: "WB · отправление собрано",
  },
  custom: {
    img: "/landing/biz/biz-custom.jpg",
    live: "Сценарий · под ваш процесс",
  },
};

function LiveCardMedia({ kind, alt = "" }) {
  const card = LIVE_BIZ_CARDS[kind];
  if (!card) return null;
  return (
    <span className="landing-live-card-media" aria-hidden="true">
      <img className="landing-live-card-img" src={card.img} alt={alt} loading="lazy" decoding="async" />
      <span className="landing-live-card-veil" />
      <span className="landing-live-card-toast">
        <span className="landing-live-card-dot" />
        {card.live}
      </span>
    </span>
  );
}

function formatPlanPrice(plan) {
  if (plan?.plan_type === "free" || plan?.slug === "starter") return "Бесплатно";
  if (plan?.plan_type === "trial") return "Бесплатно";
  if (plan?.plan_type === "custom") return "По заявке";
  const value = Number(plan?.price_monthly ?? plan);
  if (!value) return "По заявке";
  return `${value.toLocaleString("ru-RU")} ₽ / месяц`;
}

/** Shown when API is unreachable (local backend down, offline). */
const LANDING_PLANS_FALLBACK = [
  {
    id: "fallback-free",
    slug: "starter",
    name: "Бесплатный",
    description: "Записи, каталог и чаты — без срока и без карты. Сотрудники и приоритетная поддержка — в тарифе Бизнес.",
    price_monthly: "0.00",
    features: [
      "Онлайн-запись клиентов без ограничения по сроку",
      "Каталог услуг и категорий",
      "Чаты, карта, календарь интервалов",
      "Отзывы и карточка организации",
    ],
    plan_type: "free",
    product_kind: "platform",
  },
  {
    id: "fallback-business",
    slug: "business",
    name: "Бизнес",
    description: "Сотрудники, приоритетная поддержка и расширенные инструменты для команды.",
    price_monthly: "990.00",
    features: [
      "Всё из бесплатного тарифа",
      "Сотрудники: приглашения, роли и права",
      "Приоритетная поддержка",
      "Аналитика организации",
    ],
    plan_type: "paid",
    product_kind: "platform",
  },
  {
    id: "fallback-custom",
    slug: "enterprise",
    name: "Индивидуальная автоматизация",
    description: "Персональная настройка платформы под процессы вашего бизнеса.",
    price_monthly: "0.00",
    features: [
      "Индивидуальная разработка под ваш бизнес",
      "Интеграции с вашими системами",
      "Обучение команды",
      "Персональный менеджер",
    ],
    plan_type: "custom",
    product_kind: "platform",
  },
  {
    id: "fallback-voice-30",
    slug: "voice-30",
    name: "Голос · 30 мин",
    description: "Минуты SpeechKit для голосового администратора.",
    price_monthly: "390.00",
    features: ["30 минут SpeechKit в месяц", "Входящие и исходящие сценарии ассистента"],
    plan_type: "paid",
    product_kind: "voice",
  },
  {
    id: "fallback-voice-100",
    slug: "voice-100",
    name: "Голос · 100 мин",
    description: "Оптимально для салона с регулярными звонками клиентов.",
    price_monthly: "990.00",
    features: ["100 минут SpeechKit в месяц", "Сброс лимита при продлении"],
    plan_type: "paid",
    product_kind: "voice",
  },
  {
    id: "fallback-voice-300",
    slug: "voice-300",
    name: "Голос · 300 мин",
    description: "Для активных точек с большим потоком звонков.",
    price_monthly: "2490.00",
    features: ["300 минут SpeechKit в месяц", "Приоритет при нагрузке на голос"],
    plan_type: "paid",
    product_kind: "voice",
  },
];

const CASES = [
  {
    name: "Анна",
    role: "студия ламимейкинга",
    text: "Разгрузила вечер от звонков: клиенты записываются сами по ссылке и с карты. За первый месяц — десятки новых обращений без рекламы в соцсетях.",
  },
  {
    name: "Дмитрий",
    role: "автосервис",
    text: "Вынес прайс и слоты в онлайн: меньше «пересечений» в гараже, понятный календарь по мастерам и история обращений в одном месте.",
  },
  {
    name: "Марина",
    role: "салон красоты",
    text: "Добавила мастеров с отдельными графиками. Владелец видит записи и аналитику, сотрудники — только своё расписание и чаты с клиентами.",
  },
  {
    name: "Игорь",
    role: "кафе",
    text: "Гости заказывают с телефона по QR: меню с фото, статусы столов и оплата без очереди к официанту на кассе.",
  },
  {
    name: "Алексей",
    role: "селлер",
    text: "Веду Ozon и Wildberries в одном кабинете: карточки, остатки и заказы без прыжков между площадками.",
  },
];

const INTEGRATIONS = [
  {
    title: "Кабинет, чат и email",
    status: "now",
    text: "Статус записи в кабинете и чате сразу. Email клиенту о записи и напоминаниях — если включён у организации и у клиента указан email.",
  },
  {
    title: "Push-уведомления",
    status: "now",
    text: "Android: приложение в RuStore (и запасной APK на /android) — с push и виджетом. Ярлык «На экран Домой» из браузера — только сайт, без системных уведомлений. iOS — после Apple Developer.",
  },
  {
    title: "Telegram",
    status: "now",
    text: "Исходящие алерты и напоминания в чат организации и клиенту, если привязан бот. Это не полноценный входящий диалог из Telegram.",
  },
  {
    title: "SMS",
    status: "setup",
    text: "Исходящие SMS через SMS.ru: ключ платформы или свой api_id в настройках организации.",
  },
  {
    title: "WhatsApp",
    status: "setup",
    text: "Только исходящие напоминания через ваши ключи Green-API. Входящего WhatsApp-чата в Вместе пока нет.",
  },
  {
    title: "MAX",
    status: "setup",
    text: "Исходящие уведомления в MAX-бот, когда указаны token и chat id организации.",
  },
  {
    title: "Google / Яндекс Календарь",
    status: "now",
    text: "Подписка по ICS-ссылке из настроек (выгрузка записей). Двусторонней синхронизации пока нет.",
  },
  {
    title: "Эквайринг",
    status: "now",
    text: "ЮKassa, Т‑Банк, CloudPayments и Robokassa — предоплата записи и онлайн-заказы через магазин организации.",
  },
];
export default function LandingPage({ onLogin, onRegister, onStartDemo, sessionActive = false, onOpenCabinet }) {
  const requestRef = useRef(null);
  const pricingRef = useRef(null);
  const heroRef = useRef(null);
  const [plans, setPlans] = useState(LANDING_PLANS_FALLBACK);
  const [demoOpen, setDemoOpen] = useState(false);

  async function startFromPage(sphere) {
    if (!onStartDemo) {
      setDemoOpen(true);
      return;
    }
    try {
      await onStartDemo(sphere);
    } catch {
      setDemoOpen(true);
    }
  }

  const homeJsonLd = useMemo(
    () => [organizationJsonLd(), websiteJsonLd(), softwareApplicationJsonLd(), faqPageJsonLd(HOME_FAQ)],
    []
  );

  useEffect(() => {
    setPageMeta({
      title: "Вместе (vsevmeste) — онлайн-запись клиентов и автоматизация бизнеса",
      description:
        "Вместе (vsevmeste.space) — онлайн-запись, каталог услуг и чаты. Запись бесплатно без срока, Бизнес — 990 ₽/мес. Салоны, автосервисы, кафе.",
      path: "/",
    });
  }, []);

  useEffect(() => {
    const applyPlans = (data) => {
      const list = Array.isArray(data) ? data : Array.isArray(data?.results) ? data.results : [];
      const usable = list.filter(
        (p) => p?.product_kind === "platform" || p?.product_kind === "voice" || !p?.product_kind
      );
      setPlans(usable.length ? usable : LANDING_PLANS_FALLBACK);
    };
    const run = () => {
      fetch(`${API_URL}/subscriptions/plans/`)
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
        .then(applyPlans)
        .catch(() => setPlans(LANDING_PLANS_FALLBACK));
    };
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(run, { timeout: 2500 });
      return () => cancelIdleCallback(id);
    }
    const t = setTimeout(run, 800);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash;
      if (hash === "#demo") {
        setDemoOpen(true);
        return;
      }
      if (!hash || hash.length < 2) return;
      window.setTimeout(() => {
        if (hash === "#pricing") {
          scrollLandingHash("#pricing");
          return;
        }
        if (hash === "#request" || hash === "#automation-request") {
          scrollLandingHash("#automation-request");
          return;
        }
        scrollLandingHash(hash);
      }, 120);
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  function scrollToRequest() {
    scrollLandingHash("#automation-request");
  }

  return (
    <LandingSmoothScroll>
    <div className="landing">
      <JsonLd id="vmeste-home-jsonld" data={homeJsonLd} />
      <LandingScrollProgress />
      <LandingReveal />
      <LandingScrollBlocks />
      <LandingAppMeet />
      <LandingDemo
        open={demoOpen}
        onClose={() => setDemoOpen(false)}
        onRegister={onRegister}
        onStartDemo={onStartDemo}
      />

      <main>
        <section className="landing-hero" aria-labelledby="landing-brand" ref={heroRef}>
          <div className="landing-hero-glow" aria-hidden="true" />
          <div className="landing-hero-grain" aria-hidden="true" />
          <LandingOrbField />
          <LandingHeroMotion rootRef={heroRef} />
          <LandingHeroPadLive rootRef={heroRef} />
          <div className="landing-hero-stage">
            <p id="landing-brand" className="landing-brand-mark">
              Вместе
            </p>
            <BlurText
              as="h1"
              className="landing-hero-title"
              text="Онлайн-запись и кабинет для вашего бизнеса"
              animateBy="words"
              delay={0.06}
              blur={10}
              y={16}
            />
            <p className="landing-hero-lead">
              Клиенты записываются сами. Вы видите расписание, чаты и команду в одном месте.
            </p>
            <div className="landing-hero-actions">
              {sessionActive ? (
                <>
                  <Magnet as="div" className="landing-hero-magnet" strength={0.18}>
                    <button type="button" className="landing-btn landing-btn--primary" onClick={() => onOpenCabinet?.()}>
                      В кабинет
                    </button>
                  </Magnet>
                  <Magnet as="div" className="landing-hero-magnet" strength={0.14}>
                    <button
                      type="button"
                      className="landing-btn landing-btn--outline"
                      onClick={() => setDemoOpen(true)}
                    >
                      Открыть демо
                    </button>
                  </Magnet>
                </>
              ) : (
                <>
                  <Magnet as="div" className="landing-hero-magnet" strength={0.18}>
                    <button type="button" className="landing-btn landing-btn--primary" onClick={onRegister}>
                      Попробовать бесплатно
                    </button>
                  </Magnet>
                  <Magnet as="div" className="landing-hero-magnet" strength={0.14}>
                    <button
                      type="button"
                      className="landing-btn landing-btn--outline"
                      onClick={() => setDemoOpen(true)}
                    >
                      Открыть демо
                    </button>
                  </Magnet>
                </>
              )}
            </div>
          </div>
          <div className="landing-hero-visual" aria-hidden="true">
            <div className="landing-hero-pad">
              <span className="landing-hero-pad-live">онлайн</span>
              <div className="landing-hero-pad-head">
                <span>Сегодня</span>
                <strong>
                  <CountUp to={12} duration={1.1} /> записей
                </strong>
              </div>
              <ul className="landing-hero-pad-list">
                <li className="is-active" style={{ "--pad-i": 0 }}>
                  <time>10:00</time>
                  <span>Стрижка · Анна</span>
                </li>
                <li style={{ "--pad-i": 1 }}>
                  <time>11:30</time>
                  <span>Диагностика · Автосервис</span>
                </li>
                <li style={{ "--pad-i": 2 }}>
                  <time>14:00</time>
                  <span>Стол 4 · Кафе</span>
                </li>
                <li className="is-muted" style={{ "--pad-i": 3 }}>
                  <time>16:20</time>
                  <span>Свободно</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <LandingProductFilm />

        <section className="landing-section landing-reveal" id="demo">
          <h2>Живое демо кабинета</h2>
          <p className="landing-section-lead">
            Настоящий кабинет со сферой, услугами и записями. Можно менять данные — при выходе из
            демо ваши правки очистятся.
          </p>
          <StaggerIn
            className="landing-demo-spheres landing-demo-spheres--page landing-live-grid"
            itemSelector=":scope > .magnet-demo"
            scrub
            y={36}
            stagger={0.1}
          >
            <Magnet as="div" className="magnet-demo" strength={0.18}>
              <button type="button" className="landing-demo-sphere landing-live-card" onClick={() => startFromPage("hair_salon")}>
                <LiveCardMedia kind="salon" />
                <span className="landing-live-card-body">
                  <strong>Салон красоты</strong>
                  <span>Мастера, прайс, календарь записей</span>
                  <em>Открыть кабинет</em>
                </span>
              </button>
            </Magnet>
            <Magnet as="div" className="magnet-demo" strength={0.18}>
              <button type="button" className="landing-demo-sphere landing-live-card" onClick={() => startFromPage("service_center")}>
                <LiveCardMedia kind="auto" />
                <span className="landing-live-card-body">
                  <strong>Автосервис</strong>
                  <span>Приёмка, механики, слоты диагностики</span>
                  <em>Открыть кабинет</em>
                </span>
              </button>
            </Magnet>
            <Magnet as="div" className="magnet-demo" strength={0.18}>
              <button type="button" className="landing-demo-sphere landing-live-card" onClick={() => startFromPage("driving_instructor")}>
                <LiveCardMedia kind="auto" />
                <span className="landing-live-card-body">
                  <strong>Автоинструктор</strong>
                  <span>Занятия, слоты и напоминания ученикам</span>
                  <em>Открыть кабинет</em>
                </span>
              </button>
            </Magnet>
            <Magnet as="div" className="magnet-demo" strength={0.18}>
              <button type="button" className="landing-demo-sphere landing-live-card" onClick={() => startFromPage("cafe_restaurant")}>
                <LiveCardMedia kind="cafe" />
                <span className="landing-live-card-body">
                  <strong>Кафе</strong>
                  <span>Зал, PIN столов, меню и заказы</span>
                  <em>Открыть кабинет</em>
                </span>
              </button>
            </Magnet>
            <Magnet as="div" className="magnet-demo" strength={0.18}>
              <button type="button" className="landing-demo-sphere landing-live-card" onClick={() => startFromPage("shops")}>
                <LiveCardMedia kind="shop" />
                <span className="landing-live-card-body">
                  <strong>Магазин</strong>
                  <span>Каталог, склад, самовывоз и доставка</span>
                  <em>Открыть кабинет</em>
                </span>
              </button>
            </Magnet>
            <Magnet as="div" className="magnet-demo" strength={0.18}>
              <button type="button" className="landing-demo-sphere landing-live-card" onClick={() => startFromPage("marketplaces")}>
                <LiveCardMedia kind="market" />
                <span className="landing-live-card-body">
                  <strong>Маркетплейсы</strong>
                  <span>Ozon и Wildberries: товары, заказы, аналитика</span>
                  <em>Открыть кабинет</em>
                </span>
              </button>
            </Magnet>
          </StaggerIn>
        </section>

        <LandingSectionFold
          alwaysFold
          id="about"
          title="Что такое Вместе?"
          lead="Онлайн-запись, каталог, чаты и кабинет — для салонов, автосервисов, кафе, магазинов и селлеров."
        >
          <StaggerIn className="landing-features" itemSelector=":scope > .landing-feature" scrub y={32}>
            <article className="landing-feature">
              <h3>Для клиентов</h3>
              <ul>
                <li>Поиск организаций на карте по сфере и рейтингу</li>
                <li>Запись на удобное время без звонков</li>
                <li>Чат с исполнителем и история визитов</li>
                <li>Отзывы и оценки</li>
              </ul>
            </article>
            <article className="landing-feature">
              <h3>Для бизнеса</h3>
              <ul>
                <li>Каталог услуг и категорий</li>
                <li>Календарь интервалов и управление сотрудниками</li>
                <li>Подтверждение и отмена записей</li>
                <li>Галерея, контакты и график работы организации</li>
              </ul>
            </article>
            <article className="landing-feature landing-feature--accent">
              <h3>Подписка</h3>
              <p>
                <strong>Бесплатный</strong> — онлайн-запись, каталог, чаты и карта без ограничения по
                сроку, оплата картой не нужна. <strong>Бизнес</strong> — 990 ₽/мес: сотрудники,
                аналитика и приоритетная поддержка. Оплата через ЮKassa, перед оплатой можно ввести
                промокод.
              </p>
            </article>
          </StaggerIn>
        </LandingSectionFold>

        <LandingSectionFold
          alwaysFold
          id="cases"
          title="Как бизнес использует Вместе"
          lead="Типовые сценарии запуска — чтобы было понятно, какую задачу закрывает платформа на практике."
        >
          <StaggerIn className="landing-cases" itemSelector=":scope > .landing-case" scrub y={28} stagger={0.1}>
            {CASES.map((c) => (
              <article key={c.name + c.role} className="landing-case">
                <p className="landing-case-quote">{c.text}</p>
                <p className="landing-case-meta">
                  <span className="landing-case-name">{c.name}</span>
                  <span className="landing-case-role">{c.role}</span>
                </p>
              </article>
            ))}
          </StaggerIn>
          <p className="landing-note">
            Хотите опубликовать свой кейс с фото? Напишите на{" "}
            <a href={`mailto:${SITE_LEGAL.email}`}>{SITE_LEGAL.email}</a>.
          </p>
        </LandingSectionFold>

        <LandingSectionFold
          alwaysFold
          id="apps"
          title="Сервисы платформы"
          lead="Отдельные приложения внутри Вместе — один аккаунт, разные задачи. Подробнее о каждом сервисе на отдельной странице."
        >
          <StaggerIn className="landing-businesses-grid" itemSelector=":scope > a" scrub y={30} stagger={0.07}>
            <a className="landing-biz-card landing-biz-card--app" href="/apps#vmenu">
              <span className="landing-biz-emoji" aria-hidden="true">
                <LandingIcon name="cook" />
              </span>
              <strong>Вменю</strong>
              <span>Рецепты, лента, книга и чаты</span>
              <span className="landing-biz-link">Подробнее</span>
            </a>
            <a className="landing-biz-card landing-biz-card--app" href="/apps#vmagazine">
              <span className="landing-biz-emoji" aria-hidden="true">
                <LandingIcon name="cart" />
              </span>
              <strong>Вмагазине</strong>
              <span>Поиск магазинов, избранное и заказы</span>
              <span className="landing-biz-link">Подробнее</span>
            </a>
            <a className="landing-biz-card landing-biz-card--app" href="/apps#vkvartire">
              <span className="landing-biz-emoji" aria-hidden="true">
                <LandingIcon name="apps" />
              </span>
              <strong>Вквартире</strong>
              <span>Аренда и покупка: лента и карта</span>
              <span className="landing-biz-link">Подробнее</span>
            </a>
            <a className="landing-biz-card landing-biz-card--app" href="/apps#vsayte">
              <span className="landing-biz-emoji" aria-hidden="true">
                <LandingIcon name="apps" />
              </span>
              <strong>Всайте</strong>
              <span>Конструктор, хостинг и домены</span>
              <span className="landing-biz-link">Подробнее</span>
            </a>
            <a className="landing-biz-card landing-biz-card--app" href="/apps#voice">
              <span className="landing-biz-emoji" aria-hidden="true">
                <LandingIcon name="mic" />
              </span>
              <strong>Голосовой ассистент</strong>
              <span>Звонки и напоминания клиентам</span>
              <span className="landing-biz-link">Подробнее</span>
            </a>
            <a className="landing-biz-card landing-biz-card--more" href="/apps">
              <span className="landing-biz-emoji" aria-hidden="true">
                <LandingIcon name="apps" />
              </span>
              <strong>Все сервисы</strong>
              <span>Описания и возможности</span>
              <span className="landing-biz-link">Все сервисы</span>
            </a>
          </StaggerIn>
        </LandingSectionFold>

        <section className="landing-section landing-businesses landing-reveal" id="businesses">
          <h2>Для каких бизнесов уже готово</h2>
          <p className="landing-section-lead">
            Подключайте готовую сферу с каталогом услуг — или закажите индивидуальную настройку.
          </p>
          <StaggerIn className="landing-businesses-grid landing-live-grid" itemSelector=":scope > a" scrub y={30} stagger={0.07}>
            <a className="landing-biz-card landing-live-card" href="/salon">
              <LiveCardMedia kind="salon" />
              <span className="landing-live-card-body">
                <strong>Салоны красоты</strong>
                <span>Запись, мастера, услуги</span>
                <span className="landing-biz-link">Подробнее</span>
              </span>
            </a>
            <a className="landing-biz-card landing-live-card" href="/avtoservis">
              <LiveCardMedia kind="auto" />
              <span className="landing-live-card-body">
                <strong>Автосервисы</strong>
                <span>VIN, приёмка, статусы ремонта</span>
                <span className="landing-biz-link">Подробнее</span>
              </span>
            </a>
            <a className="landing-biz-card landing-live-card" href="/avtoinstruktor">
              <LiveCardMedia kind="auto" />
              <span className="landing-live-card-body">
                <strong>Автоинструкторы</strong>
                <span>Слоты занятий и напоминания ученикам</span>
                <span className="landing-biz-link">Подробнее</span>
              </span>
            </a>
            <a className="landing-biz-card landing-live-card" href="/kafe">
              <LiveCardMedia kind="cafe" />
              <span className="landing-live-card-body">
                <strong>Кафе и рестораны</strong>
                <span>Зал, QR, меню, оплата</span>
                <span className="landing-biz-link">Подробнее</span>
              </span>
            </a>
            <a className="landing-biz-card landing-live-card" href="/businesses#shops">
              <LiveCardMedia kind="shop" />
              <span className="landing-live-card-body">
                <strong>Магазины</strong>
                <span>Каталог, склад, доставка</span>
                <span className="landing-biz-link">Подробнее</span>
              </span>
            </a>
            <a className="landing-biz-card landing-live-card" href="/businesses#marketplaces">
              <LiveCardMedia kind="market" />
              <span className="landing-live-card-body">
                <strong>Маркетплейсы</strong>
                <span>Ozon и Wildberries</span>
                <span className="landing-biz-link">Подробнее</span>
              </span>
            </a>
            <a
              className="landing-biz-card landing-biz-card--more landing-live-card"
              href="#automation-request"
              onClick={(e) => {
                e.preventDefault();
                scrollToRequest();
              }}
            >
              <LiveCardMedia kind="custom" />
              <span className="landing-live-card-body">
                <strong>Другая сфера</strong>
                <span>Индивидуальная автоматизация</span>
                <span className="landing-biz-link">Оставить заявку</span>
              </span>
            </a>
          </StaggerIn>
        </section>

        <LandingSectionFold
          alwaysFold
          id="value"
          title="Больше, чем просто запись"
          lead="Возврат клиентов, предоплата и цифры для решений — без отдельных сервисов."
        >
          <div className="landing-value-grid">
            <article className="landing-value-card">
              <h3>Удержание клиентов</h3>
              <ul>
                <li>
                  <strong>Чаты и история визитов</strong> — клиент не «теряется» после первой записи.
                </li>
                <li>
                  <strong>Уведомления в кабинете и push</strong> — статусы записей под рукой.
                </li>
                <li>
                  <strong>Автонапоминания «давно не был»</strong>, абонементы и баллы лояльности —
                  в кабинете салона.
                </li>
              </ul>
            </article>
            <article className="landing-value-card landing-value-card--accent">
              <h3>Встроенный эквайринг</h3>
              <p className="landing-acquiring-lead">
                Борьба с неприходами: настройте частичную или полную предоплату за услуги через
                безопасный встроенный эквайринг.
              </p>
              <ul>
                <li>Оплата через ЮKassa — без «серых» переводов</li>
                <li>Онлайн-оплата заказов в кафе уже работает</li>
                <li>Предоплата записи: частичная или полная — в настройках организации</li>
              </ul>
            </article>
            <article className="landing-value-card">
              <h3>Аналитика руководителя</h3>
              <ul>
                <li>График выручки и динамика записей</li>
                <li>Рейтинг популярных услуг</li>
                <li>Обзор нагрузки — чтобы видеть, что приносит деньги</li>
              </ul>
              <button type="button" className="landing-link-btn" onClick={() => startFromPage("hair_salon")}>
                Открыть демо кабинета
              </button>
            </article>
            <article className="landing-value-card">
              <h3>Команда и роли</h3>
              <ul>
                <li>Подходит соло-мастеру и студии</li>
                <li>Отдельные графики сотрудников</li>
                <li>Ограничение прав: сотрудник видит свои записи, без лишней финансовой базы</li>
              </ul>
            </article>
          </div>
        </LandingSectionFold>

        <LandingSectionFold
          alwaysFold
          id="integrations"
          title="Интеграции, календари и уведомления"
          lead="Как клиент узнаёт, что сеанс подтверждён, и с чем можно связать календарь."
        >
          <div className="landing-notify-strip">
            <article>
              <h3>Подтверждение записи</h3>
              <p>
                Статус в кабинете и чате — сразу. Push в Android-приложении. Email, SMS и мессенджеры —
                по включённым каналам и ключам организации (см. карточки ниже).
              </p>
            </article>
            <article>
              <h3>Календари</h3>
              <p>
                Google и Яндекс Календарь — подписка по ICS-ссылке из настроек организации.
                Расписание мастер ведёт в Вместе.
              </p>
            </article>
          </div>
          <div className="landing-integrations">
            {INTEGRATIONS.map((item) => (
              <article key={item.title} className="landing-integration">
                <div className="landing-integration-top">
                  <h3>{item.title}</h3>
                  <span className={`landing-status landing-status--${item.status}`}>
                    {item.status === "now"
                      ? "Доступно"
                      : item.status === "setup"
                        ? "Нужна настройка"
                        : "В подключении"}
                  </span>
                </div>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </LandingSectionFold>

        <section className="landing-section landing-pricing landing-reveal" ref={pricingRef} id="pricing">
          <h2>Тарифы и цены</h2>
          <p className="landing-section-lead">
            <strong>Бесплатный</strong> — онлайн-запись без срока. <strong>Бизнес</strong> — 990 ₽/мес:
            сотрудники и приоритетная поддержка. Перед оплатой можно ввести промокод.
          </p>
          <StaggerIn className="subscriptions-plans landing-pricing-grid" itemSelector=":scope > .subscriptions-plan-card" scrub y={34} stagger={0.12}>
            {plans.filter((plan) => plan.product_kind !== "voice").map((plan) => (
              <article
                key={plan.id}
                className={[
                  "subscriptions-plan-card",
                  "landing-glare-card",
                  "landing-plan-card",
                  plan.plan_type === "free" || plan.slug === "starter" || plan.plan_type === "trial"
                    ? "landing-plan-card--free"
                    : "landing-plan-card--featured",
                ].join(" ")}
              >
                {plan.plan_type === "free" || plan.slug === "starter" || plan.plan_type === "trial" ? null : (
                  <span className="landing-plan-ribbon">Для команды</span>
                )}
                <h3>
                  {plan.name}
                </h3>
                <p className="subscriptions-plan-desc">{plan.description}</p>
                <p className="subscriptions-plan-price">{formatPlanPrice(plan)}</p>
                {Array.isArray(plan.features) && plan.features.length > 0 && (
                  <ul className="subscriptions-plan-features">
                    {plan.features.map((feature) => (
                      <li key={feature}>{feature}</li>
                    ))}
                  </ul>
                )}
            {plan.plan_type === "trial" || plan.slug === "starter" || plan.plan_type === "free" ? (
                  <button type="button" className="landing-btn landing-btn--primary" onClick={onRegister}>
                    Попробовать бесплатно
                  </button>
                ) : Number(plan.price_monthly) > 0 ? (
                  <button type="button" className="landing-btn landing-btn--primary" onClick={onRegister}>
                    Выбрать тариф
                  </button>
                ) : (
                  <button type="button" className="landing-btn landing-btn--outline" onClick={scrollToRequest}>
                    Оставить заявку
                  </button>
                )}
              </article>
            ))}
          </StaggerIn>
          {plans.some((plan) => plan.product_kind === "voice") ? (
            <>
              <h3 className="landing-pricing-subhead">Голосовой ассистент — минуты</h3>
              <p className="landing-section-lead">
                Отдельные тарифы SpeechKit: купить, продлить или сменить пакет минут в разделе «Подписки».
              </p>
              <StaggerIn
                className="subscriptions-plans landing-pricing-grid landing-pricing-grid--voice"
                itemSelector=":scope > .subscriptions-plan-card"
                scrub
                y={28}
                stagger={0.08}
              >
                {plans
                  .filter((plan) => plan.product_kind === "voice")
                  .map((plan, index) => (
                    <article
                      key={plan.id}
                      className={[
                        "subscriptions-plan-card",
                        "landing-glare-card",
                        "landing-plan-card",
                        "landing-plan-card--voice",
                        index === 1 ? "landing-plan-card--featured" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                    >
                      {index === 1 ? <span className="landing-plan-ribbon">Оптимально</span> : null}
                      <h3>{plan.name}</h3>
                      <p className="subscriptions-plan-desc">{plan.description}</p>
                      <p className="subscriptions-plan-price">{formatPlanPrice(plan)}</p>
                      {Array.isArray(plan.features) && plan.features.length > 0 && (
                        <ul className="subscriptions-plan-features">
                          {plan.features.map((feature) => (
                            <li key={feature}>{feature}</li>
                          ))}
                        </ul>
                      )}
                      <button type="button" className="landing-btn landing-btn--primary" onClick={onRegister}>
                        Выбрать пакет минут
                      </button>
                    </article>
                  ))}
              </StaggerIn>
            </>
          ) : null}
          <p className="landing-note">
            Оплачивая подписку, вы принимаете условия{" "}
            <a href="/offer">публичной оферты</a>. При досрочной отмене в день оплаты (не пробный
            период и не промокод) деньги возвращаются.
          </p>
        </section>

        <LandingSectionFold
          alwaysFold
          id="delivery"
          className="landing-delivery"
          title="Получение услуги после оплаты"
          lead="Вместе — облачный онлайн-сервис (SaaS). Физическая доставка товаров не производится: доступ к кабинету открывается сразу после активации подписки."
        >
          <ol className="landing-delivery-grid">
            <li className="landing-delivery-card">
              <span className="landing-delivery-step" aria-hidden="true">
                1
              </span>
              <div>
                <strong>Регистрация</strong>
                <p>Создайте аккаунт на сайте и подтвердите email.</p>
              </div>
            </li>
            <li className="landing-delivery-card">
              <span className="landing-delivery-step" aria-hidden="true">
                2
              </span>
              <div>
                <strong>Кабинет и тарифы</strong>
                <p>Войдите и откройте раздел «Подписки».</p>
              </div>
            </li>
            <li className="landing-delivery-card">
              <span className="landing-delivery-step" aria-hidden="true">
                3
              </span>
              <div>
                <strong>Оплата или старт</strong>
                <p>Бесплатный тариф или «Бизнес» через ЮKassa (можно с промокодом).</p>
              </div>
            </li>
            <li className="landing-delivery-card">
              <span className="landing-delivery-step" aria-hidden="true">
                4
              </span>
              <div>
                <strong>Мгновенный доступ</strong>
                <p>После активации статус станет «Активна» — можно работать сразу.</p>
              </div>
            </li>
          </ol>
        </LandingSectionFold>

        <section className="landing-section landing-section--automation landing-scroll-panel">
          <div className="landing-automation-text">
            <h2>Индивидуальная автоматизация</h2>
            <p>
              Нужно больше, чем стандартный функционал? Мы разработаем персональное решение под ваш
              бизнес: интеграции, нестандартные сценарии записи, отчёты, брендирование и обучение
              команды.
            </p>
            <ol className="landing-steps landing-steps--stamp">
              <li>
                <span className="landing-steps-num" aria-hidden="true">
                  1
                </span>
                <span>Оставьте заявку с контактами (email обязателен)</span>
              </li>
              <li>
                <span className="landing-steps-num" aria-hidden="true">
                  2
                </span>
                <span>Мы свяжемся с вами и обсудим задачи</span>
              </li>
              <li>
                <span className="landing-steps-num" aria-hidden="true">
                  3
                </span>
                <span>Реализуем автоматизацию и подключим к платформе</span>
              </li>
              <li>
                <span className="landing-steps-num" aria-hidden="true">
                  4
                </span>
                <span>Вы пользуетесь сервисом и оплачиваете подписку</span>
              </li>
            </ol>
            <p className="landing-note">
              Для работы с подпиской и личным кабинетом{" "}
              <button type="button" className="landing-link-btn" onClick={onRegister}>
                зарегистрируйтесь
              </button>{" "}
              на платформе.
            </p>
            <button type="button" className="landing-btn landing-btn--primary" onClick={scrollToRequest}>
              Оставить заявку
            </button>
          </div>
        </section>

        <div ref={requestRef}>
          <LandingAutomationRequest />
        </div>

        <LandingSectionFold
          alwaysFold
          id="updates"
          className="landing-updates"
          title="Обновления сервиса"
          lead="Что добавили и что поправили — кратко, по датам."
        >
          <div className="landing-updates-list">
            {SERVICE_UPDATES.map((block) => (
              <article key={block.date} className="landing-updates-card">
                <h3>{formatUpdateDate(block.date)}</h3>
                <ul>
                  {block.items.map((item) => (
                    <li key={item.text} className={`landing-update-item landing-update-item--${item.kind}`}>
                      <span className="landing-update-badge">
                        {item.kind === "added" ? "Добавлено" : "Исправлено"}
                      </span>
                      <span>{item.text}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </LandingSectionFold>

        <LandingSectionFold
          alwaysFold
          className="landing-roadmap"
          title="Функционал платформы"
          lead="Мы развиваем Вместе поэтапно: сначала базовые инструменты для записи и коммуникации, затем — оплата, автоматизация и расширенная аналитика."
        >
          <div className="landing-roadmap-grid">
            <article className="landing-roadmap-card landing-roadmap-card--now">
              <h3>Уже доступно</h3>
              <ul>
                <li>Регистрация и вход с подтверждением email</li>
                <li>Роли: клиент, исполнитель (организация), сотрудник</li>
                <li>Онлайн-запись и календарь интервалов</li>
                <li>Каталог услуг с шаблонами: салон красоты, сервисный центр, кафе/рестораны, маркетплейсы</li>
                <li>Кабинет селлера: ключи Ozon/WB, выгрузка товаров, заказы, склады, аналитика и отзывы</li>
                <li>
                  Кафе: план зала, QR и PIN столов, меню (новинки, фото, кБЖУ), самовывоз/доставка,
                  оплата
                </li>
                <li>Публичные страницы организаций (/o/…) для SEO</li>
                <li>Карта организаций, поиск и фильтры для клиентов</li>
                <li>Чаты между клиентами и организациями</li>
                <li>Отзывы и рейтинг организаций</li>
                <li>Управление сотрудниками и правами доступа</li>
                <li>Аналитика: выручка, услуги, динамика записей</li>
                <li>Профиль организации: адрес, график, галерея, контакты</li>
                <li>История записей и уведомления в личном кабинете</li>
                <li>Напоминания 24 ч / 2 ч: кабинет, email, push; SMS/Telegram/WhatsApp/MAX — при настроенных ключах</li>
                <li>Подписки и оплата через ЮKassa</li>
                <li>Предоплата услуг при записи (частичная или полная) через ЮKassa организации</li>
                <li>Интерактивная приёмка для сервисных центров: фото дефектов, согласование клиентом, акт и заказ-наряд</li>
                <li>Печать QR-карточек столов и меню; экран кухни со звуком новых заказов</li>
                <li>Зоны доставки на карте (полигоны) с отдельной ценой и минимумом</li>
                <li>Заявка на индивидуальную автоматизацию</li>
                <li>Согласия 152‑ФЗ, cookies/Метрика, удаление аккаунта</li>
              </ul>
            </article>
            <article className="landing-roadmap-card landing-roadmap-card--planned">
              <h3>В планах</h3>
              <ul>
                <li>Email-уведомления о записях</li>
                <li>Доработка конструктора рассадки</li>
                <li>Посадочные страницы по городам и сферам</li>
                <li>Несколько филиалов у одной организации</li>
                <li>Двусторонняя переписка в мессенджерах; интеграции 1С / CRM / телефония</li>
                <li>Новые сферы бизнеса и отраслевые шаблоны</li>
                <li>Расширенная автоматизация под ключ для крупного бизнеса</li>
              </ul>
            </article>
          </div>
        </LandingSectionFold>

        <section className="landing-section landing-faq landing-reveal" id="faq">
          <h2>Частые вопросы</h2>
          <p className="landing-section-lead">
            Ответы про запуск, отличия от аналогов, мобильный доступ и гео-поиск.
          </p>
          {HOME_FAQ.map((item) => (
            <details key={item.question} className="landing-faq-item">
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </section>

        <section className="landing-section landing-app-download landing-reveal" id="app" aria-labelledby="landing-app-title">
          <div className="landing-app-download-copy">
            <h2 id="landing-app-title">Приложение Вместе</h2>
            <p className="landing-section-lead">
              Android: push о записях и виджет на рабочий стол. Установка из RuStore — без «неизвестных
              источников».
            </p>
            <div className="landing-hero-actions">
              <a
                className="landing-btn landing-btn--primary"
                href={RUSTORE_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Скачать в RuStore
              </a>
              <a className="landing-btn landing-btn--outline" href="/android">
                APK и подробности
              </a>
            </div>
          </div>
          <figure className="landing-app-download-qr">
            <img
              src={rustoreQrUrl(148)}
              width={148}
              height={148}
              alt="QR-код приложения Вместе в RuStore"
              loading="lazy"
              decoding="async"
            />
            <figcaption className="muted small">Наведите камеру телефона</figcaption>
          </figure>
        </section>

        <section className="landing-section landing-cta landing-reveal" id="start">
          <h2>
            <ShinyText text="Начните бесплатно" as="span" speed={2.8} />
          </h2>
          <p>
            Онлайн-запись без срока. Команда и аналитика — в тарифе Бизнес. Или сначала откройте демо.
          </p>
          <div className="landing-hero-actions">
            {sessionActive ? (
              <button type="button" className="landing-btn landing-btn--primary" onClick={() => onOpenCabinet?.()}>
                Перейти в кабинет
              </button>
            ) : (
              <>
                <button type="button" className="landing-btn landing-btn--primary" onClick={onRegister}>
                  Попробовать бесплатно
                </button>
                <button type="button" className="landing-btn landing-btn--outline" onClick={() => setDemoOpen(true)}>
                  Посмотреть демо
                </button>
              </>
            )}
          </div>
          {sessionActive ? null : (
            <p className="landing-cta-login">
              Уже есть аккаунт?{" "}
              <button type="button" className="landing-link-btn" onClick={onLogin}>
                Войти
              </button>
            </p>
          )}
        </section>

        </main>

      <footer className="landing-footer">
        <p>
          {SITE_LEGAL.serviceName} · ИНН {SITE_LEGAL.inn} ·{" "}
          <a href={`mailto:${SITE_LEGAL.email}`}>{SITE_LEGAL.email}</a> ·{" "}
          <a href={`tel:${SITE_LEGAL.phoneRaw}`}>{SITE_LEGAL.phone}</a>
        </p>
        <p className="landing-footer-meta">
          {SITE_LEGAL.executorName} · {SITE_LEGAL.status} · {SITE_LEGAL.city}
        </p>
        <nav className="landing-footer-nav" aria-label="Разделы сайта">
          <a href="/#demo">Демо</a>
          <a href="/#pricing">Тарифы</a>
          <a href="/businesses">Для бизнеса</a>
          <a href="/apps">Сервисы</a>
          <a href="/blog">Статьи</a>
          <a href="/#app">Приложение</a>
          <a href="/contacts">Контакты</a>
          <a href="/offer">Оферта</a>
          <a href="/privacy">Конфиденциальность</a>
        </nav>
        <details className="landing-footer-catalogs">
          <summary>Мы в каталогах</summary>
          <p className="landing-footer-badges">
            <a href="https://saascubes.com" rel="noopener" title="Listed on SaaS Cubes" className="landing-footer-badge">
              <img
                src="https://saascubes.com/images/badges/badge-dark.png"
                alt="Listed on SaaS Cubes"
                width="175"
                height="54"
                loading="lazy"
                decoding="async"
              />
            </a>
            <a
              href="https://zapustilis.ru/p/vmeste"
              className="landing-footer-badge"
              rel="noopener noreferrer"
            >
              <img
                src="https://zapustilis.ru/badge.svg"
                alt="Мы в «Запустились»"
                width="194"
                height="64"
                loading="lazy"
                decoding="async"
              />
            </a>
            <a href="https://twelve.tools" className="landing-footer-badge landing-footer-badge--text" rel="noopener noreferrer">
              Featured on twelve.tools
            </a>
            <a href="https://thesaasdir.com/product/vmeste?ref=badge" className="landing-footer-badge" rel="dofollow">
              <img
                src="https://thesaasdir.com/badge/vmeste.svg"
                alt="Featured on TheSaaSDir"
                width="160"
                height="44"
                loading="lazy"
                decoding="async"
              />
            </a>
            <a href="https://curlship.com/l/11765" className="landing-footer-badge">
              <img
                src="https://curlship.com/badge.svg"
                alt="Listed on CurlShip"
                width="120"
                height="20"
                loading="lazy"
                decoding="async"
              />
            </a>
            <a
              href="https://publishyoursaas.com"
              className="landing-footer-badge"
              target="_blank"
              rel="noopener"
              data-publishyoursaas-badge="manual-submission"
            >
              <img
                src="https://publishyoursaas.com/publishyoursaas-badge.svg"
                alt="Listed on PublishYourSaaS"
                width="240"
                height="60"
                loading="lazy"
                decoding="async"
              />
            </a>
            <a href="https://marketingdb.live" className="landing-footer-badge" target="_blank" rel="noopener">
              <img
                src="https://marketingdb.live/badge.svg"
                alt="Launched on MarketingDB"
                width="190"
                height="44"
                loading="lazy"
                decoding="async"
              />
            </a>
            <a
              href="https://www.verifiedtools.info/tools/vmeste"
              className="landing-footer-badge"
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src="https://www.verifiedtools.info/badge.svg"
                alt="Vmeste on Verified Tools — AI & SaaS tools directory"
                width="200"
                height="54"
                loading="lazy"
                decoding="async"
              />
            </a>
          </p>
        </details>
      </footer>
    </div>
    </LandingSmoothScroll>
  );
}
