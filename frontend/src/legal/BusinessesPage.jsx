import { useEffect } from "react";
import "../landing.css";
import { SITE_LEGAL } from "./siteLegal.js";
import JsonLd from "../seo/JsonLd.jsx";
import { breadcrumbListJsonLd, faqPageJsonLd, organizationJsonLd } from "../seo/schema.js";
import { setPageMeta } from "../seo/setPageMeta.js";
import LandingAutomationRequest, { scrollLandingHash } from "../LandingAutomationRequest.jsx";

const BUSINESSES = [
  {
    id: "hair_salon",
    emoji: "💇",
    accent: "#c45c00",
    title: "Салон красоты",
    lead: "Готовый каталог парикмахерских и beauty-услуг, запись клиентов и работа мастеров в одном месте.",
    highlights: [
      "Стрижки, окрашивание, укладки и уход",
      "Ногтевой сервис и брови/ресницы",
      "Календарь слотов и сотрудники",
      "Чат с клиентом и отзывы",
    ],
    categories: [
      { name: "Волосы", items: ["Женская / мужская / детская стрижка", "Сложное окрашивание", "Укладки и уход"] },
      { name: "Ногти и брови", items: ["Маникюр и покрытие", "Педикюр", "Оформление бровей и ресниц"] },
      { name: "Организация", items: ["Онлайн-запись", "График мастеров", "Галерея и карта"] },
    ],
  },
  {
    id: "service_center",
    emoji: "🔧",
    accent: "#2f5d50",
    title: "Автосервис",
    lead: "Запись на ТО и ремонт, VIN и госномер, интерактивная приёмка и статусы работ для клиента.",
    highlights: [
      "Каталог: ТО, ходовая, двигатель, электрика",
      "VIN и госномер в карточке приёмки",
      "Интерактивная приёмка: фото, галочки клиента, акт и заказ-наряд",
      "Статусы ремонта для клиента: в работе / готов",
      "Связь записи и приёмки, механики и интервалы",
    ],
    categories: [
      { name: "Работы", items: ["ТО и диагностика", "Ходовая и тормоза", "Двигатель и электрика"] },
      { name: "Приёмка", items: ["VIN и госномер", "Фото дефектов", "Согласование с клиентом"] },
      { name: "Клиенты", items: ["Онлайн-запись", "Статусы ремонта", "Чат и уведомления"] },
    ],
  },
  {
    id: "driving_instructor",
    emoji: "🚗",
    accent: "#1f4e79",
    title: "Автоинструктор",
    lead: "Частные занятия: город, трасса, экзамен — ученик выбирает слот по ссылке, вы ведёте календарь и напоминания.",
    highlights: [
      "Каталог занятий с длительностью и ценой",
      "Свободные окна вместо переписки «есть ли время?»",
      "Исходящие напоминания ученикам",
      "Публичная ссылка /w/… и точка на карте",
    ],
    categories: [
      { name: "Занятия", items: ["Город", "Трасса и площадка", "Подготовка к экзамену"] },
      { name: "Запись", items: ["Слоты", "Виджет на сайт", "Предоплата"] },
      { name: "Ученики", items: ["Напоминания", "История", "Отзывы"] },
    ],
    moreHref: "/avtoinstruktor",
  },
  {
    id: "cafe_restaurant",
    emoji: "🍽️",
    accent: "#8b3a2a",
    title: "Кафе и рестораны",
    lead: "Соберите план зала, выдайте столам QR и PIN, ведите меню и принимайте заказы за столом, навынос и с доставкой.",
    highlights: [
      "Конструктор рассадки столов",
      "QR + 6-значный пароль на каждый стол",
      "Меню: категории, новинки, фото до 5, состав и ккал",
      "Режимы: за столом / самовывоз / доставка + оплата",
    ],
    categories: [
      { name: "Зал", items: ["План помещения", "Столы и PIN", "Ссылки QR"] },
      { name: "Меню", items: ["Категории и новинки", "Блюда и фото", "Граммы и калории"] },
      { name: "Заказы", items: ["Онлайн-эквайринг", "Наличные / карта на месте", "Статусы кухни"] },
    ],
  },
  {
    id: "marketplaces",
    emoji: "📦",
    accent: "#1565c0",
    title: "Маркетплейсы",
    lead: "Кабинет продавца Ozon и Wildberries внутри Вместе: ключи площадок, карточки товаров, остатки, заказы, аналитика и отзывы — без отдельной регистрации.",
    highlights: [
      "Ключи Ozon и Wildberries хранятся у организации",
      "Создание и пакетная выгрузка карточек, CSV",
      "Цены, остатки, медиа на нашем хранилище",
      "Заказы, склады, поставки WB, аналитика и отзывы",
    ],
    categories: [
      { name: "Товары", items: ["Карточки Ozon и WB", "Пакетная выгрузка и CSV", "История выгрузок"] },
      { name: "Склад", items: ["Цены и остатки", "Склады площадок", "Поставки Wildberries"] },
      { name: "Продажи", items: ["Заказы FBS", "Аналитика", "Отзывы и вопросы"] },
    ],
  },
  {
    id: "shops",
    emoji: "🛒",
    accent: "#6a4c93",
    title: "Магазины",
    lead: "Свой каталог товаров, склад, самовывоз и доставка через Вместе — с витриной для клиентов на карте.",
    highlights: [
      "Категории и товары с фото и характеристиками",
      "Остатки и списание по заказам",
      "Самовывоз и доставка: свой курьер, Яндекс, СДЭК, Почта, Dostavista",
      "Публичная витрина /s/… и заказы в кабинете",
    ],
    categories: [
      { name: "Каталог", items: ["Категории", "Товары и фото", "Популярные на карте"] },
      { name: "Склад", items: ["Приход и списание", "Остатки", "Материалы услуг"] },
      { name: "Заказы", items: ["Оплата онлайн", "Самовывоз и доставка", "Статусы сборки"] },
    ],
  },
];

const FAQ = [
  {
    question: "Для каких бизнесов подходит Вместе?",
    answer:
      "Есть готовые сценарии для салонов красоты, сервисных центров, кафе/ресторанов, магазинов и продавцов маркетплейсов. Другие сферы — через индивидуальную автоматизацию.",
  },
  {
    question: "Что входит в функционал для салона?",
    answer: "Каталог beauty-услуг, календарь слотов, сотрудники, чат с клиентом, отзывы, галерея и карта.",
  },
  {
    question: "Как работает меню в кафе?",
    answer:
      "Гость сканирует QR стола, вводит 6-значный PIN, выбирает режим (за столом, самовывоз или доставка) и заказывает из меню организации.",
  },
  {
    question: "Что даёт сфера «Маркетплейсы»?",
    answer:
      "Это B2B-кабинет селлера: ключи Ozon и Wildberries, выгрузка товаров, заказы, склады, аналитика и отзывы. Такие организации не показываются на публичной карте клиентов.",
  },
];

export default function BusinessesPage() {
  useEffect(() => {
    setPageMeta({
      title: "Для бизнеса — салоны, сервисы, кафе и маркетплейсы | Вместе",
      description:
        "Вместе для салонов красоты, сервисных центров, кафе и продавцов Ozon/Wildberries: кабинеты, чаты и готовые сценарии.",
      path: "/businesses",
    });
  }, []);

  useEffect(() => {
    const applyHash = () => {
      const hash = window.location.hash;
      if (hash && hash.length > 1) {
        window.setTimeout(() => scrollLandingHash(hash), 80);
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  return (
    <div className="landing businesses-landing">
      <JsonLd
        id="vmeste-businesses-jsonld"
        data={[
          organizationJsonLd(),
          breadcrumbListJsonLd([
            { name: "Главная", path: "/" },
            { name: "Для бизнеса", path: "/businesses" },
          ]),
          faqPageJsonLd(FAQ),
        ]}
      />

      <header className="businesses-topbar">
        <a href="/" className="businesses-brand" aria-label="Вместе — на главную">
          <span className="businesses-brand-mark" aria-hidden="true">
            В
          </span>
          <span>Вместе</span>
        </a>
        <nav className="businesses-topnav" aria-label="Разделы">
          <a href="/#pricing">Тарифы</a>
          <a href="/#demo">Демо</a>
          <a href="/contacts">Контакты</a>
          <a href="/" className="landing-btn landing-btn--outline businesses-top-login">
            Войти
          </a>
          <a href="/?register=1" className="landing-btn landing-btn--primary businesses-top-cta">
            Регистрация
          </a>
        </nav>
      </header>

      <main>
        <section className="businesses-hero-band">
          <div className="businesses-hero-copy">
            <p className="businesses-kicker">Для бизнеса</p>
            <h1>Готовые сценарии под вашу сферу</h1>
            <p className="businesses-lead">
              Каталоги услуг, запись, чаты и управление командой — подключайте сферу и запускайтесь быстрее.
              Ниже подробности по каждой отрасли.
            </p>
            <div className="businesses-hero-actions">
              <a className="landing-btn landing-btn--primary" href="/?register=1">
                Попробовать бесплатно
              </a>
              <a className="landing-btn landing-btn--outline" href="/#pricing">
                Тарифы
              </a>
            </div>
          </div>
          <div className="businesses-jump" aria-label="Перейти к сфере">
            {BUSINESSES.map((biz) => (
              <a key={biz.id} href={`#${biz.id}`} className="businesses-jump-chip" style={{ "--biz-accent": biz.accent }}>
                <span aria-hidden="true">{biz.emoji}</span> {biz.title}
              </a>
            ))}
          </div>
        </section>

        <div className="businesses-page">
          <div className="businesses-list">
            {BUSINESSES.map((biz) => (
              <section
                key={biz.id}
                id={biz.id}
                className="businesses-card"
                style={{ "--biz-accent": biz.accent }}
              >
                <div className="businesses-card-head">
                  <span className="businesses-emoji" aria-hidden="true">
                    {biz.emoji}
                  </span>
                  <div>
                    <h2>{biz.title}</h2>
                    <p>{biz.lead}</p>
                  </div>
                </div>
                <ul className="businesses-highlights">
                  {biz.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
                <div className="businesses-cats">
                  {biz.categories.map((cat) => (
                    <article key={cat.name} className="businesses-cat">
                      <h3>{cat.name}</h3>
                      <ul>
                        {cat.items.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
                <div className="businesses-card-actions">
                  <a
                    className="landing-btn landing-btn--primary"
                    href={`/?register=1&from=${biz.id === "driving_instructor" ? "avtoinstruktor" : biz.id}`}
                  >
                    Подключить
                  </a>
                  {biz.id === "driving_instructor" ? (
                    <a className="landing-btn landing-btn--outline" href="/w/demo-avtoinstruktor">
                      Демо-запись
                    </a>
                  ) : biz.moreHref ? (
                    <a className="landing-btn landing-btn--outline" href={biz.moreHref}>
                      Подробнее
                    </a>
                  ) : (
                    <a className="landing-btn landing-btn--outline" href="/#demo">
                      Смотреть демо
                    </a>
                  )}
                </div>
              </section>
            ))}
          </div>

          <section className="landing-section businesses-faq">
            <h2>Частые вопросы</h2>
            {FAQ.map((item) => (
              <details key={item.question} className="landing-faq-item">
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </section>

          <section className="businesses-cta-band">
            <h2>Нужна своя сфера?</h2>
            <p>
              Оставьте заявку на индивидуальную автоматизацию — подключим каталог и процессы под ваш бизнес.
            </p>
            <a
              className="landing-btn landing-btn--primary"
              href="#automation-request"
              onClick={(e) => {
                e.preventDefault();
                scrollLandingHash("#automation-request");
                if (window.location.hash !== "#automation-request") {
                  window.history.replaceState(null, "", "#automation-request");
                }
              }}
            >
              Оставить заявку
            </a>
          </section>

          <LandingAutomationRequest className="landing-section landing-request businesses-request" />
        </div>
      </main>

      <footer className="landing-footer">
        <p>
          {SITE_LEGAL.serviceName} · ИНН {SITE_LEGAL.inn} ·{" "}
          <a href={`mailto:${SITE_LEGAL.email}`}>{SITE_LEGAL.email}</a>
        </p>
        <nav className="landing-footer-nav" aria-label="Разделы сайта">
          <a href="/">Главная</a>
          <a href="/apps">Сервисы</a>
          <a href="/businesses">Для бизнеса</a>
          <a href="/contacts">Контакты</a>
          <a href="/offer">Оферта</a>
          <a href="/privacy">Конфиденциальность</a>
        </nav>
        <p className="landing-footer-badges">
          <a href="https://saascubes.com" rel="noopener" title="Listed on SaaS Cubes">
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
          <a href="https://twelve.tools" rel="noopener noreferrer">
            Featured on twelve.tools
          </a>
          <a href="https://thesaasdir.com/product/vmeste?ref=badge" rel="dofollow">
            <img
              src="https://thesaasdir.com/badge/vmeste.svg"
              alt="Featured on TheSaaSDir"
              width="160"
              height="44"
              loading="lazy"
              decoding="async"
            />
          </a>
          <a href="https://curlship.com/l/11765">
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
          <a href="https://marketingdb.live" target="_blank" rel="noopener">
            <img
              src="https://marketingdb.live/badge.svg"
              alt="Launched on MarketingDB"
              width="190"
              height="44"
              loading="lazy"
              decoding="async"
            />
          </a>
          <a href="https://www.verifiedtools.info/tools/vmeste" target="_blank" rel="noopener noreferrer">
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
      </footer>
    </div>
  );
}
