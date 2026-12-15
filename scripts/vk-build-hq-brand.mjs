/**
 * Sharp vector avatar + VK cover 1590×400 (same look as OG / app pin).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, '.seoagent', 'content', 'vk-assets');
const FRONT = path.join(ROOT, 'frontend');
const require = createRequire(path.join(FRONT, 'package.json'));
const sharp = require('sharp');

const ORANGE = '#FF7A00';
const INK = '#1A1208';
const WHITE = '#FFFFFF';
const PEACH = '#FFD9BD';
const MUTED = '#C9B0A0';

fs.mkdirSync(OUT, { recursive: true });

function pinMark(cx, cy, scale = 1, fill = ORANGE, hole = WHITE) {
  return `
  <g transform="translate(${cx} ${cy}) scale(${scale}) translate(-56 -70)">
    <path d="M56 8c-24.3 0-44 19.7-44 44 0 33.5 44 86 44 86s44-52.5 44-86c0-24.3-19.7-44-44-44z" fill="${fill}"/>
    <circle cx="56" cy="50" r="16" fill="${hole}"/>
  </g>`;
}

/** App-pin avatar: same geometry as favicon, full-bleed square (VK circle-crops) */
async function buildAvatar() {
  const avatarSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="#1A1208"/>
  <circle cx="32" cy="26" r="11" fill="#FF8C33"/>
  <rect x="30" y="36" width="4" height="12" rx="2" fill="#FF8C33"/>
  <ellipse cx="32" cy="50" rx="10" ry="3.2" fill="#FF8C33" opacity="0.55"/>
</svg>`;
  const png1024 = path.join(OUT, 'vk-avatar-hq.png');
  const jpg800 = path.join(OUT, 'vk-avatar-hq.jpg');
  const jpg400 = path.join(OUT, 'vk-avatar-app.jpg');

  await sharp(Buffer.from(avatarSvg), { density: 384 })
    .resize(1024, 1024, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
    .png({ compressionLevel: 4 })
    .toFile(png1024);

  await sharp(png1024)
    .resize(800, 800)
    .jpeg({ quality: 95, mozjpeg: true })
    .toFile(jpg800);

  // VK sometimes prefers ~400; keep sharp downsample from 1024
  await sharp(png1024)
    .resize(400, 400)
    .jpeg({ quality: 94, mozjpeg: true })
    .toFile(jpg400);

  const meta = await sharp(png1024).metadata();
  console.log('avatar', meta.width, meta.height, 'png', fs.statSync(png1024).size);
}

/**
 * VK group cover canvas is 1920×768 (served as type=cover_group).
 * Keep wordmark + pin in the middle band so desktop crop stays readable.
 */
async function buildCover() {
  const W = 1920;
  const H = 768;
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="glow" cx="72%" cy="48%" r="42%">
      <stop offset="0%" stop-color="${ORANGE}" stop-opacity="0.30"/>
      <stop offset="100%" stop-color="${INK}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="${INK}"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <text x="160" y="340" font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="800" font-size="128" fill="${WHITE}">Вместе</text>
  <text x="160" y="430" font-family="Arial, Helvetica, sans-serif" font-weight="600" font-size="44" fill="${PEACH}">Онлайн-запись для бизнеса</text>
  <text x="160" y="520" font-family="Arial, Helvetica, sans-serif" font-size="28" fill="${MUTED}">vsevmeste.space</text>
  ${pinMark(1520, 380, 2.35, ORANGE, INK)}
</svg>`;

  fs.writeFileSync(path.join(OUT, 'vk-cover-hq.svg'), svg);

  const outJpg = path.join(OUT, 'vk-cover-hq.jpg');
  const outPng = path.join(OUT, 'vk-cover-hq.png');

  await sharp(Buffer.from(svg), { density: 192 })
    .resize(1920, 768, { fit: 'fill', kernel: sharp.kernel.lanczos3 })
    .png({ compressionLevel: 3 })
    .toFile(outPng);

  await sharp(outPng)
    .jpeg({ quality: 95, mozjpeg: true, chromaSubsampling: '4:4:4' })
    .toFile(outJpg);

  const meta = await sharp(outJpg).metadata();
  console.log('cover', meta.width, meta.height, 'jpg', fs.statSync(outJpg).size, 'png', fs.statSync(outPng).size);
}

await buildAvatar();
await buildCover();
console.log('done', OUT);
