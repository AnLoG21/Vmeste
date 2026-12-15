#!/usr/bin/env node
/**
 * Rebuild /blog/* entries in frontend/public/sitemap.xml from on-disk HTML.
 * Keeps non-blog URLs. Drops /w/* (robots Disallow).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');
const sitemapPath = path.join(root, 'frontend/public/sitemap.xml');
const blogDir = path.join(root, 'frontend/public/blog');
const ORIGIN = 'https://vsevmeste.space';

const today = new Date().toISOString().slice(0, 10);

function urlBlock(loc, lastmod, changefreq, priority) {
  return `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
}

const raw = fs.readFileSync(sitemapPath, 'utf8');
const blocks = [...raw.matchAll(/<url>[\s\S]*?<\/url>/g)].map((m) => m[0]);

const kept = [];
for (const block of blocks) {
  const loc = (block.match(/<loc>([^<]+)<\/loc>/) || [])[1] || '';
  if (loc.includes('/blog/') || loc === `${ORIGIN}/blog`) continue;
  if (loc.includes('/w/')) continue;
  kept.push({ loc, block });
}

const blogFiles = fs
  .readdirSync(blogDir)
  .filter((f) => f.endsWith('.html'))
  .map((f) => f.replace(/\.html$/, ''))
  .sort();

const blogBlocks = [
  urlBlock(`${ORIGIN}/blog`, today, 'weekly', '0.85'),
  ...blogFiles.map((slug) => {
    const file = path.join(blogDir, `${slug}.html`);
    const st = fs.statSync(file);
    const lm = st.mtime.toISOString().slice(0, 10);
    return urlBlock(`${ORIGIN}/blog/${slug}`, lm, 'monthly', '0.8');
  }),
];

let insertAt = kept.findIndex((x) => x.loc === `${ORIGIN}/kafe`);
if (insertAt < 0) insertAt = kept.findIndex((x) => x.loc.includes('/kafe'));
if (insertAt < 0) insertAt = Math.min(6, kept.length - 1);
insertAt += 1;

const ordered = [
  ...kept.slice(0, insertAt).map((x) => x.block),
  ...blogBlocks,
  ...kept.slice(insertAt).map((x) => x.block),
];

const out = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Fallback: prod prefers Django via Caddy; nginx/Caddy serve this if API down. Synced ${today} via scripts/blog-farm/sync-sitemap.mjs. -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ordered.join('\n')}
</urlset>
`;

fs.writeFileSync(sitemapPath, out, 'utf8');
console.log(`sitemap: ${blogFiles.length} blog posts + ${kept.length} other URLs`);
