#!/usr/bin/env node
/**
 * Publish farm articles to the VK community wall with a photo.
 *
 * Usage:
 *   node scripts/vk-wall-publish-from-farm.mjs <slug> [slug...]
 *
 * Env: VK_GROUP_ID, VK_USER_TOKEN and/or VK_TOKEN.
 * Photo upload prefers VK_USER_TOKEN (community tokens often cannot upload).
 * The message starts with the H1 once — the body must not repeat it as the next line.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const GROUP_ID = process.env.VK_GROUP_ID || '244254934';
const API = '5.199';

const slugs = process.argv.slice(2).filter((s) => !s.startsWith('-'));
if (slugs.length === 0) {
  console.error('Usage: node scripts/vk-wall-publish-from-farm.mjs <slug> [slug...]');
  process.exit(1);
}

function htmlToText(html) {
  return String(html)
    .replace(/<h2>/gi, '\n\n')
    .replace(/<\/h2>/gi, '\n')
    .replace(/<h3>/gi, '\n')
    .replace(/<\/h3>/gi, '\n')
    .replace(/<p>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<li>/gi, '\n— ')
    .replace(/<\/li>/gi, '')
    .replace(/<a[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gi, (_, href, label) => {
      const abs = href.startsWith('http') ? href : `https://vsevmeste.space${href}`;
      return `${label} (${abs})`;
    })
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildMessage(meta) {
  const title = String(meta.h1 || meta.listTitle || meta.slug).trim();
  let body = htmlToText(meta.bodyHtml || '');
  const lines = body.split('\n');
  while (lines.length && lines[0].trim() === '') lines.shift();
  if (lines[0] && lines[0].trim() === title) {
    lines.shift();
    while (lines.length && lines[0].trim() === '') lines.shift();
  }
  body = lines.join('\n').trim();
  const footer = `\n\nПолный текст: https://vsevmeste.space/blog/${meta.slug}\nСтарт: https://vsevmeste.space/?register=1&from=vk-wall\n#вместе #онлайнзапись`;
  let message = `${title}\n\n${body}${footer}`;
  if (message.length > 15000) message = `${message.slice(0, 14500).trim()}…${footer}`;
  const opening = message.split('\n').filter((l) => l.trim());
  if (opening.length >= 2 && opening[0].trim() === opening[1].trim()) {
    throw new Error(`${meta.slug}: title duplicated on two opening lines`);
  }
  return message;
}

async function vkCall(method, token, params) {
  const body = new URLSearchParams({ ...params, access_token: token, v: API });
  const res = await fetch(`https://api.vk.com/method/${method}`, { method: 'POST', body });
  const json = await res.json();
  if (json.error) {
    const err = new Error(`${method}: ${json.error.error_code} ${json.error.error_msg}`);
    err.code = json.error.error_code;
    throw err;
  }
  return json.response;
}

async function uploadPhoto(token, imgPath) {
  const buf = fs.readFileSync(imgPath);
  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const server = await vkCall('photos.getWallUploadServer', token, { group_id: GROUP_ID });
      const fd = new FormData();
      fd.append(
        'photo',
        new File([buf], path.basename(imgPath), { type: 'image/jpeg' }),
      );
      const uploaded = await fetch(server.upload_url, { method: 'POST', body: fd });
      const saved = await uploaded.json();
      if (!saved || typeof saved.photo !== 'string' || !saved.photo.startsWith('[') || saved.server == null || !saved.hash) {
        throw new Error(`photo upload failed: ${JSON.stringify(saved).slice(0, 240)}`);
      }
      const photos = await vkCall('photos.saveWallPhoto', token, {
        group_id: GROUP_ID,
        photo: saved.photo,
        server: String(saved.server),
        hash: saved.hash,
      });
      const photo = Array.isArray(photos) ? photos[0] : null;
      if (!photo?.id || photo.owner_id == null) throw new Error('saveWallPhoto returned no photo');
      return `photo${photo.owner_id}_${photo.id}`;
    } catch (err) {
      lastErr = err;
      console.error(`photo attempt ${attempt}: ${err.message}`);
      await new Promise((r) => setTimeout(r, 400 * attempt));
    }
  }
  throw lastErr || new Error('photo upload failed');
}

async function publishOne(slug, tokens) {
  const metaPath = path.join(ROOT, '.seoagent/content/farm-batch', `${slug}.json`);
  const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  const heroRel = String(meta.heroImg || '').replace(/^\//, '');
  const imgPath = path.join(ROOT, 'frontend/public', heroRel);
  if (!fs.existsSync(imgPath)) throw new Error(`${slug}: hero missing ${imgPath}`);
  const message = buildMessage(meta);
  const txtDir = path.join(ROOT, '.seoagent/content/vk-assets/articles');
  fs.mkdirSync(txtDir, { recursive: true });
  fs.writeFileSync(path.join(txtDir, `${slug}-vk.txt`), message, 'utf8');

  const userToken = process.env.VK_USER_TOKEN || tokens[0];
  const attachment = await uploadPhoto(userToken, imgPath);
  let posted;
  try {
    posted = await vkCall('wall.post', userToken, {
      owner_id: `-${GROUP_ID}`,
      from_group: '1',
      message,
      attachments: attachment,
    });
  } catch (err) {
    const fallback = tokens.find((t) => t !== userToken);
    if (!fallback) throw err;
    console.error(`${slug} wall.post retry with second token: ${err.message}`);
    posted = await vkCall('wall.post', fallback, {
      owner_id: `-${GROUP_ID}`,
      from_group: '1',
      message,
      attachments: attachment,
    });
  }
  if (!posted?.post_id) throw new Error(`${slug}: wall.post returned no post_id`);
  const url = `https://vk.ru/wall-${GROUP_ID}_${posted.post_id}`;
  console.log(`${slug} ${posted.post_id} ${url} attachment=${attachment} chars=${message.length}`);
  return { slug, post_id: posted.post_id, url };
}

const tokens = [process.env.VK_USER_TOKEN, process.env.VK_TOKEN].filter(Boolean);
if (tokens.length === 0) {
  console.error('VK_TOKEN and VK_USER_TOKEN are missing');
  process.exit(2);
}

const results = [];
for (const slug of slugs) {
  results.push(await publishOne(slug, tokens));
}
console.log(JSON.stringify(results));
