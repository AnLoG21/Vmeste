#!/usr/bin/env node
/**
 * Publish a blog HTML page from a meta JSON + body HTML fragment,
 * then refresh sitemap and prepend listing on blog.html.
 *
 * Usage:
 *   node scripts/blog-farm/publish-from-meta.mjs path/to/article.json
 *
 * article.json shape:
 * {
 *   "slug": "...",
 *   "title": "...",          // <title> + og
 *   "h1": "...",
 *   "description": "...",
 *   "datePublished": "2026-12-14",
 *   "dateLabel": "14 декабря 2026",
 *   "category": "spheres",   // start|cabinet|spheres|compare|apps
 *   "listTitle": "...",      // blog.html link text
 *   "heroImg": "/blog/img/hero-salon-booking.jpg",
 *   "breadcrumbName": "...",
 *   "canonicalCluster": "/salon",
 *   "ctaFrom": "blog-farm",
 *   "faq": [{"q":"...","a":"..."}],
 *   "bodyHtml": "<h2>...</h2><p>...</p>"
 * }
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');
const ORIGIN = 'https://vsevmeste.space';

const metaPath = process.argv[2];
if (!metaPath) {
  console.error('Usage: node publish-from-meta.mjs <article.json>');
  process.exit(1);
}

const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
const required = ['slug', 'title', 'h1', 'description', 'datePublished', 'bodyHtml'];
for (const k of required) {
  if (!meta[k]) {
    console.error(`Missing field: ${k}`);
    process.exit(1);
  }
}

const slug = meta.slug;
const outFile = path.join(root, 'frontend/public/blog', `${slug}.html`);
if (fs.existsSync(outFile) && !process.argv.includes('--force')) {
  console.error(`Exists: ${outFile} (pass --force to overwrite)`);
  process.exit(1);
}

const hero = meta.heroImg || '/blog/img/hero-salon-booking.jpg';
const dateLabel = meta.dateLabel || meta.datePublished;
const breadcrumb = meta.breadcrumbName || meta.h1;
const faq = Array.isArray(meta.faq) ? meta.faq : [];

const faqLd =
  faq.length === 0
    ? ''
    : `,
          {
            "@type": "FAQPage",
            "mainEntity": [
${faq
  .map(
    (f) => `              {
                "@type": "Question",
                "name": ${JSON.stringify(f.q)},
                "acceptedAnswer": {
                  "@type": "Answer",
                  "text": ${JSON.stringify(f.a)}
                }
              }`,
  )
  .join(',\n')}
            ]
          }`;

const html = `<!doctype html>
<html lang="ru">
  <head>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="icon" type="image/png" href="/favicon.png" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(meta.title)}</title>
    <meta name="description" content="${escapeAttr(meta.description)}" />
    <link rel="canonical" href="${ORIGIN}/blog/${slug}" />
    <meta property="og:type" content="article" />
    <meta property="og:url" content="${ORIGIN}/blog/${slug}" />
    <meta property="og:title" content="${escapeAttr(meta.h1)}" />
    <meta property="og:description" content="${escapeAttr(meta.description)}" />
    <meta property="og:locale" content="ru_RU" />
    <meta property="og:image" content="${ORIGIN}${hero}" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=Unbounded:wght@600;700;800&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="/legal.css?v=20260309" />
    <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Article",
            "headline": ${JSON.stringify(meta.h1)},
            "datePublished": ${JSON.stringify(meta.datePublished)},
            "dateModified": ${JSON.stringify(meta.datePublished)},
            "author": { "@type": "Organization", "name": "Вместе" },
            "publisher": {
              "@type": "Organization",
              "name": "Вместе",
              "logo": { "@type": "ImageObject", "url": "${ORIGIN}/favicon.png" }
            },
            "mainEntityOfPage": "${ORIGIN}/blog/${slug}",
            "image": "${ORIGIN}${hero}",
            "description": ${JSON.stringify(meta.description)}
          },
          {
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Главная", "item": "${ORIGIN}/" },
              { "@type": "ListItem", "position": 2, "name": "Блог", "item": "${ORIGIN}/blog" },
              {
                "@type": "ListItem",
                "position": 3,
                "name": ${JSON.stringify(breadcrumb)},
                "item": "${ORIGIN}/blog/${slug}"
              }
            ]
          }${faqLd}
        ]
      }
    </script>
  </head>
  <body>
  <header class="article-topbar">
    <a class="article-brand" href="/" aria-label="Вместе — на главную">
      <span class="article-brand-mark" aria-hidden="true">В</span>
      <span>Вместе</span>
    </a>
    <nav class="article-topnav" aria-label="Разделы">
      <a href="/blog">Блог</a>
      <a href="/businesses">Для бизнеса</a>
      <a href="${meta.canonicalCluster || '/salon'}">${meta.clusterLabel || 'Салон'}</a>
      <a class="is-cta" href="/?register=1&amp;from=${escapeAttr(meta.ctaFrom || 'blog-article')}">Создать организацию</a>
    </nav>
  </header>
<main class="article-page legal-page">
      <p class="article-meta legal-meta">${escapeHtml(dateLabel)} · Блог Вместе</p>
      <h1>${escapeHtml(meta.h1)}</h1>
${meta.bodyHtml}
      <aside class="article-cta"><p>
        <a href="/?register=1&amp;from=${escapeAttr(meta.ctaFrom || 'blog-farm')}">Запустить бесплатно</a> ·
        <a href="${meta.canonicalCluster || '/salon'}">${meta.clusterLabel || 'Сценарий'}</a> ·
        <a href="/blog">Все статьи</a>
      </p>
      </aside>
    </main>
    <footer class="article-footer">
    Вместе · онлайн-запись и кабинет для бизнеса · <a href="/contacts">контакты</a>
  </footer>
    <div id="yandex_rtb_blog" class="rsya-slot" aria-label="Реклама" hidden></div>
    <script src="/rsya-blog.js" defer></script>
    <script src="/blog-article.js" defer></script>
</body>
</html>
`;

fs.writeFileSync(outFile, html, 'utf8');
console.log('wrote', outFile);

// Prepend to blog.html list for category
const blogIndex = path.join(root, 'frontend/public/blog.html');
let indexHtml = fs.readFileSync(blogIndex, 'utf8');
const cat = meta.category || 'spheres';
const listTitle = meta.listTitle || meta.h1;
const listImg = hero;
const li = `          <li>
            <a href="/blog/${slug}">
              <img src="${listImg}" alt="" width="360" height="220" loading="lazy" />
              ${escapeHtml(listTitle)}
            </a>
          </li>
`;

if (!indexHtml.includes(`/blog/${slug}`)) {
  const marker = `<section class="blog-section" data-cat="${cat}">`;
  const ulOpen = indexHtml.indexOf('<ul class="blog-list">', indexHtml.indexOf(marker));
  if (ulOpen > 0) {
    const insertAt = indexHtml.indexOf('\n', ulOpen) + 1;
    indexHtml = indexHtml.slice(0, insertAt) + li + indexHtml.slice(insertAt);
    fs.writeFileSync(blogIndex, indexHtml, 'utf8');
    console.log('blog.html: listed under', cat);
  } else {
    console.warn('blog.html: category section not found, list manually');
  }
}

const sync = spawnSync(process.execPath, [path.join(__dirname, 'sync-sitemap.mjs')], {
  cwd: root,
  stdio: 'inherit',
});
if (sync.status !== 0) process.exit(sync.status || 1);

// Mark queue item published if queue path known
const queuePath = path.join(root, '.seoagent/strategy/article-farm-queue.json');
if (fs.existsSync(queuePath)) {
  const queue = JSON.parse(fs.readFileSync(queuePath, 'utf8'));
  const item = (queue.items || []).find((x) => x.slug === slug);
  if (item) {
    item.status = 'published';
    item.published_at = meta.datePublished;
    fs.writeFileSync(queuePath, JSON.stringify(queue, null, 2) + '\n', 'utf8');
  }
}

console.log(`live path: ${ORIGIN}/blog/${slug}`);

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
function escapeAttr(s) {
  return escapeHtml(s).replace(/"/g, '&quot;');
}
