/**
 * Build VK wall inject: window.__VK_WALL = [{key, b64, text}]
 * Usage: node scripts/vk-build-farm-wall-inject.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '.seoagent', 'content', 'vk-assets');
const INJECT = path.join(OUT, 'inject');
fs.mkdirSync(INJECT, { recursive: true });

const posts = [
  {
    key: 'freeapp',
    slug: 'besplatnaya-programma-zapisi-klientov',
    hero: '.seoagent/content/vk-assets/vk-wall-freeapp.jpg',
    title: 'Программа для записи клиентов бесплатно',
  },
  {
    key: 'stocrm',
    slug: 'crm-dlya-avtoservisa-besplatno',
    hero: '.seoagent/content/vk-assets/vk-wall-stocrm.jpg',
    title: 'CRM для автосервиса бесплатно',
  },
  {
    key: 'barber',
    slug: 'zapis-klientov-barbershop-besplatno',
    hero: '.seoagent/content/vk-assets/vk-wall-barber.jpg',
    title: 'Запись клиентов в барбершоп бесплатно',
  },
]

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
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const header = `${title}\n\n`;
  const footer = `\n\nПолный текст: https://vsevmeste.space/blog/${slug}\nСтарт: https://vsevmeste.space/?register=1&from=vk-wall\n#вместе #онлайнзапись`;
  let message = header + t + footer;
  if (message.length > 15000) message = message.slice(0, 14900) + '…' + footer;
  return message;
}

const wall = [];
for (const p of posts) {
  const meta = JSON.parse(
    fs.readFileSync(
      path.join(ROOT, '.seoagent/content/farm-batch', `${p.slug}.json`),
      'utf8',
    ),
  );
  const text = htmlToVk(meta.bodyHtml, p.title, p.slug);
  const txtPath = path.join(OUT, 'articles', `${p.slug}-vk.txt`);
  fs.mkdirSync(path.dirname(txtPath), { recursive: true });
  fs.writeFileSync(txtPath, text, 'utf8');
  const b64 = fs.readFileSync(path.join(ROOT, p.hero)).toString('base64');
  wall.push({ key: p.key, slug: p.slug, b64, text });
  console.log(p.key, 'text', text.length, 'img', b64.length);
}

const js = `window.__VK_WALL=${JSON.stringify(wall.map(({ key, slug, b64, text }) => ({ key, slug, b64, text })))}; "ok___VK_WALL"`;
fs.writeFileSync(path.join(INJECT, '__VK_WALL.js'), js);
console.log('wrote', path.join(INJECT, '__VK_WALL.js'), js.length);
