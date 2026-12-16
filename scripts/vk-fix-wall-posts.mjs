/**
 * Build inject for wall.edit: fix duplicate titles + attach photos for posts 16–21
 * (and optionally older posts with duplicated H1).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '.seoagent', 'content', 'vk-assets');
const INJECT = path.join(OUT, 'inject');
fs.mkdirSync(INJECT, { recursive: true });
fs.mkdirSync(path.join(OUT, 'articles'), { recursive: true });

function dedupeTitle(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  // collapse leading blank lines
  while (lines[0] === '') lines.shift();
  if (lines.length >= 2) {
    const a = lines[0].trim();
    let i = 1;
    while (i < lines.length && lines[i].trim() === '') i++;
    if (i < lines.length && lines[i].trim() === a) {
      lines.splice(i, 1);
      while (i < lines.length && lines[i].trim() === '') lines.splice(i, 1);
    }
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function htmlToVk(html, title, slug) {
  let t = html
    .replace(/<h2>/gi, '\n\n')
    .replace(/<\/h2>/gi, '\n')
    .replace(/<h3>/gi, '\n')
    .replace(/<\/h3>/gi, '\n')
    .replace(/<p>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<a[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gi, (_, href, label) => {
      const abs = href.startsWith('http')
        ? href
        : `https://vsevmeste.space${href}`;
      return `${label} (${abs})`;
    })
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  // if body already starts with title, don't prepend again
  const firstLine = t.split('\n').find((l) => l.trim())?.trim() || '';
  const header =
    firstLine === title || firstLine.startsWith(title)
      ? ''
      : `${title}\n\n`;
  const footer = `\n\nПолный текст: https://vsevmeste.space/blog/${slug}\nСтарт: https://vsevmeste.space/?register=1&from=vk-wall\n#вместе #онлайнзапись`;
  return dedupeTitle(header + t + footer);
}

const jobs = [
  {
    post_id: 16,
    slug: 'crm-dlya-avtoservisa-besplatno',
    title: 'CRM для автосервиса бесплатно',
    img: 'vk-wall-16.jpg',
    fromMeta: true,
  },
  {
    post_id: 17,
    slug: 'besplatnaya-programma-zapisi-klientov',
    title: 'Программа для записи клиентов бесплатно',
    img: 'vk-wall-17.jpg',
    fromMeta: true,
  },
  {
    post_id: 18,
    slug: 'zapis-klientov-barbershop-besplatno',
    title: 'Запись клиентов в барбершоп бесплатно',
    img: 'vk-wall-18.jpg',
    fromMeta: true,
  },
  {
    post_id: 19,
    slug: 'raspisanie-masterov-v-salone',
    title: 'Расписание мастеров в салоне красоты',
    img: 'vk-wall-19.jpg',
    fromMeta: true,
  },
  {
    post_id: 20,
    slug: 'zakaz-naryad-avtoservis-obrazec',
    title: 'Заказ-наряд в автосервисе: какие поля нужны',
    img: 'vk-wall-20.jpg',
    fromMeta: true,
  },
  {
    post_id: 21,
    slug: 'amo-crm-dlya-salona-krasoty-alternativa',
    title: 'AmoCRM для салона красоты: когда хватает онлайн-записи',
    img: 'vk-wall-21.jpg',
    fromMeta: true,
  },
];

const wall = [];
for (const j of jobs) {
  const metaPath = path.join(
    ROOT,
    '.seoagent/content/farm-batch',
    `${j.slug}.json`,
  );
  let text;
  if (fs.existsSync(metaPath)) {
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    text = htmlToVk(meta.bodyHtml, j.title, j.slug);
  } else {
    text = dedupeTitle(
      `${j.title}\n\nПолный текст: https://vsevmeste.space/blog/${j.slug}\nСтарт: https://vsevmeste.space/?register=1&from=vk-wall\n#вместе #онлайнзапись`,
    );
  }
  const txtPath = path.join(OUT, 'articles', `${j.slug}-vk.txt`);
  fs.writeFileSync(txtPath, text, 'utf8');
  const b64 = fs
    .readFileSync(path.join(OUT, j.img))
    .toString('base64');
  wall.push({
    post_id: j.post_id,
    slug: j.slug,
    text,
    b64,
    fname: j.img,
  });
  // sanity: no double title
  const lines = text.split('\n').filter((l) => l.trim());
  const dup =
    lines.length > 1 && lines[0].trim() === lines[1].trim() ? 'DUP!' : 'ok';
  console.log(j.post_id, dup, 'chars', text.length, 'img', b64.length);
}

fs.writeFileSync(
  path.join(INJECT, '__VK_FIX.js'),
  `window.__VK_FIX=${JSON.stringify(wall)}; "ok___VK_FIX"`,
);
console.log('inject', path.join(INJECT, '__VK_FIX.js'));
