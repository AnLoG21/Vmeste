import { useEffect, useMemo } from "react";
import { SITE_LEGAL } from "./siteLegal.js";
import Breadcrumbs from "../seo/Breadcrumbs.jsx";
import JsonLd from "../seo/JsonLd.jsx";
import { breadcrumbListJsonLd, organizationJsonLd } from "../seo/schema.js";
import { setPageMeta } from "../seo/setPageMeta.js";

const PAGE_META = {
  "/offer": {
    title: "Публичная оферта — Вместе",
    description: "Публичная оферта сервиса Вместе: условия подписки, тарифы, порядок оказания услуг.",
  },
  "/privacy": {
    title: "Политика конфиденциальности — Вместе",
    description: "Политика конфиденциальности сервиса Вместе: обработка персональных данных пользователей.",
  },
  "/contacts": {
    title: "Контакты и реквизиты — Вместе",
    description: "Контакты и реквизиты сервиса Вместе: самозанятый Логинов А.А., ИНН 971500759750, Москва.",
  },
  "/businesses": {
    title: "Для бизнеса — онлайн-запись для салонов и сервисов | Вместе",
    description:
      "Вместе для салонов красоты и сервисных центров: готовые каталоги услуг, онлайн-запись, чаты, сотрудники и карта.",
  },
  "/apps": {
    title: "Сервисы платформы — Вменю, Вмагазине, Вквартире, Всайте | Вместе",
    description:
      "Микросервисы Вместе: Вменю, Вмагазине, Вквартире, Всайте и голосовой ассистент.",
  },
};

export default function LegalLayout({ title, path, description, children }) {
  const crumbs = useMemo(
    () => [
      { name: "Главная", href: "/", path: "/" },
      { name: title, path: path || "/" },
    ],
    [title, path]
  );

  const jsonLd = useMemo(
    () => [
      organizationJsonLd(),
      breadcrumbListJsonLd(crumbs.map((c) => ({ name: c.name, path: c.path }))),
    ],
    [crumbs]
  );

  useEffect(() => {
    const preset = PAGE_META[path] || {};
    setPageMeta({
      title: preset.title || `${title} — Вместе`,
      description: description || preset.description || `${title} — сервис Вместе.`,
      path: path || "/",
    });
  }, [title, path, description]);

  return (
    <div className="landing legal-page">
      <JsonLd id="vmeste-legal-jsonld" data={jsonLd} />
      <header className="legal-page-header">
        <Breadcrumbs
          items={[
            { name: "Главная", href: "/" },
            { name: title },
          ]}
        />
        <a href="/" className="legal-page-home">
          ← {SITE_LEGAL.serviceName}
        </a>
        <h1>{title}</h1>
      </header>
      <article className="legal-page-body">{children}</article>
      <footer className="landing-footer legal-page-footer">
        <p>
          {SITE_LEGAL.serviceName} · ИНН {SITE_LEGAL.inn} ·{" "}
          <a href={`mailto:${SITE_LEGAL.email}`}>{SITE_LEGAL.email}</a>
        </p>
        <nav className="landing-footer-nav" aria-label="Разделы сайта">
          <a href="/">Главная</a>
          <a href="/businesses">Для бизнеса</a>
          <a href="/blog">Блог</a>
          <a href="/city">Города</a>
          <a href="/city/moscow">Москва</a>
          <a href="/city/spb">СПб</a>
          <a href="/city/ekaterinburg">Екатеринбург</a>
          <a href="/city/kazan">Казань</a>
          <a href="/city/novosibirsk">Новосибирск</a>
          <a href="/city/nizhny">Н. Новгород</a>
          <a href="/city/rostov">Ростов</a>
          <a href="/city/krasnodar">Краснодар</a>
          <a href="/city/samara">Самара</a>
          <a href="/city/chelyabinsk">Челябинск</a>
          <a href="/#pricing">Тарифы</a>
          <a href="/contacts">Контакты</a>
          <a href="/offer">Публичная оферта</a>
          <a href="/privacy">Политика конфиденциальности</a>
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
