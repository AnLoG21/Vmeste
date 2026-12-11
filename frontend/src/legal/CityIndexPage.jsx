import { useEffect, useMemo } from "react";
import JsonLd from "../seo/JsonLd.jsx";
import { breadcrumbListJsonLd, organizationJsonLd, SITE_ORIGIN } from "../seo/schema.js";
import { setPageMeta } from "../seo/setPageMeta.js";
import { CITY_LIST } from "../seo/citySeo.js";
import "../landing.css";

const META_TITLE = "Города Вместе — онлайн-запись и локальный бизнес | vsevmeste";
const META_DESCRIPTION =
  "Городской раздел Вместе: салоны, автосервисы и кафе по городам России. Выберите город — карта, онлайн-запись и публичные страницы организаций.";

export default function CityIndexPage() {
  useEffect(() => {
    setPageMeta({
      title: META_TITLE,
      description: META_DESCRIPTION,
      path: "/city",
      robots: "index,follow",
    });
  }, []);

  const jsonLd = useMemo(
    () => [
      organizationJsonLd(),
      breadcrumbListJsonLd([
        { name: "Главная", path: "/" },
        { name: "Города", path: "/city" },
      ]),
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Города Вместе",
        description: META_DESCRIPTION,
        url: `${SITE_ORIGIN}/city`,
        isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
        hasPart: CITY_LIST.map((c) => ({
          "@type": "WebPage",
          name: `Вместе · ${c.title}`,
          url: `${SITE_ORIGIN}/city/${c.key}`,
        })),
      },
    ],
    [],
  );

  return (
    <div className="landing legal-page">
      <JsonLd data={jsonLd} />
      <header className="legal-page-header">
        <a href="/" className="legal-page-home">
          ← Вместе
        </a>
        <h1>Города Вместе</h1>
        <p className="muted">
          Локальный бизнес на одной платформе: онлайн-запись, QR-меню кафе и карта организаций.
          Откройте страницу города — там список точек с адресом и ссылки для клиентов.
        </p>
      </header>
      <article className="legal-page-body">
        <h2>Выберите город</h2>
        <ul>
          {CITY_LIST.map((c) => (
            <li key={c.key}>
              <a href={`/city/${c.key}`}>{c.title}</a>
            </li>
          ))}
        </ul>

        <h2>Для бизнеса</h2>
        <p>
          Создайте организацию с адресом в нужном городе — страница города и карта подтянут точку
          автоматически. Онлайн-запись бесплатна без срока; тариф «Бизнес» — 990&nbsp;₽/мес.
        </p>
        <ul>
          <li>
            <a href="/salon">Салон красоты</a>
          </li>
          <li>
            <a href="/avtoservis">Автосервис</a>
          </li>
          <li>
            <a href="/avtoinstruktor">Автоинструктор</a>
          </li>
          <li>
            <a href="/kafe">Кафе и ресторан</a>
          </li>
          <li>
            <a href="/businesses">Все сценарии</a> ·{" "}
            <a href="/?register=1&amp;from=city-index">Создать организацию</a>
          </li>
        </ul>

        <p>
          <a href="/map">Карта</a> · <a href="/blog">Блог</a> · <a href="/businesses">Для бизнеса</a>
        </p>
      </article>
    </div>
  );
}
