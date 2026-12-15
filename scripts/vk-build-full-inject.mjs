import fs from 'node:fs';
import path from 'node:path';

const out = path.join('.seoagent', 'content', 'vk-assets', 'inject');
fs.mkdirSync(out, { recursive: true });

const map = [
  ['__VK_COVER', '.seoagent/content/vk-assets/vk-cover-hq.png'],
  ['__VK_AVATAR', '.seoagent/content/vk-assets/vk-avatar-hq.png'],
  ['__VK_MENU_START', '.seoagent/content/vk-assets/vk-menu-start.jpg'],
  ['__VK_MENU_WA', '.seoagent/content/vk-assets/vk-menu-whatsapp.jpg'],
  ['__VK_POST_SALON', 'frontend/public/blog/img/hero-salon-booking.jpg'],
  ['__VK_POST_AUTO', 'frontend/public/blog/img/hero-autoservice.jpg'],
  ['__VK_POST_CAFE', 'frontend/public/blog/img/hero-cafe-qr.jpg'],
  ['__VK_POST_CAL', 'frontend/public/blog/img/hero-calendar.jpg'],
  [
    '__VK_TXT_SALON',
    '.seoagent/content/vk-assets/articles/online-zapis-salon-krasoty-besplatno-vk.txt',
  ],
  [
    '__VK_TXT_AUTO',
    '.seoagent/content/vk-assets/articles/programma-dlya-avtoservisa-android-vk.txt',
  ],
  [
    '__VK_TXT_CAFE',
    '.seoagent/content/vk-assets/articles/elektronnoe-menyu-kafe-qr-vk.txt',
  ],
  [
    '__VK_TXT_CAL',
    '.seoagent/content/vk-assets/articles/zapis-vmesto-whatsapp-vk.txt',
  ],
];

for (const [key, file] of map) {
  if (key.startsWith('__VK_TXT')) {
    const text = fs.readFileSync(file, 'utf8');
    const js = `window.${key}=${JSON.stringify(text)}; "ok_${key}"`;
    fs.writeFileSync(path.join(out, `${key}.js`), js);
    console.log(key, 'text', text.length);
  } else {
    const b64 = fs.readFileSync(file).toString('base64');
    const js = `window.${key}=${JSON.stringify(b64)}; "ok_${key}"`;
    fs.writeFileSync(path.join(out, `${key}.js`), js);
    console.log(key, 'b64', b64.length);
  }
}
