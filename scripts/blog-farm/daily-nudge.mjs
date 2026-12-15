#!/usr/bin/env node
/**
 * Pick next N pending farm items and print a markdown brief
 * (for GH Issue body or agent handoff).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');
const queuePath = path.join(root, '.seoagent/strategy/article-farm-queue.json');
const n = Number(process.env.FARM_BATCH || 3);

const queue = JSON.parse(fs.readFileSync(queuePath, 'utf8'));
const pending = (queue.items || [])
  .filter((x) => x.status === 'pending')
  .sort((a, b) => (a.priority || 99) - (b.priority || 99))
  .slice(0, n);

const published = (queue.items || []).filter((x) => x.status === 'published').length;
const left = (queue.items || []).filter((x) => x.status === 'pending').length;

let body = `## Blog farm — batch ${new Date().toISOString().slice(0, 10)}

Pending left: **${left}** · Published from queue: **${published}** · Batch size: **${n}**

Agent: read \`.agents/skills/blog-farm/SKILL.md\` + \`.agents/skills/search-demand/SKILL.md\`, then publish each item below with \`scripts/blog-farm/publish-from-meta.mjs\`.

`;

if (pending.length === 0) {
  body +=
    '_Queue empty. Run search-demand and refill `.seoagent/strategy/article-farm-queue.json`._\n';
} else {
  for (const item of pending) {
    body += `### ${item.priority}. \`${item.slug}\`
- Keyword: **${item.keyword}**
- Cluster: ${item.cluster} · category: ${item.category}
- Outline: ${(item.outline || []).join(' · ')}
- Status after publish: set \`status: published\` in queue (publish script does this)

`;
  }
  body += `## Checklist
${pending.map((i) => `- [ ] Publish \`/blog/${i.slug}\``).join('\n')}
- [ ] \`node scripts/blog-farm/sync-sitemap.mjs\`
- [ ] IndexNow / Yandex recrawl for new URLs
- [ ] Commit + deploy
`;
}

const outPath = path.join(root, '.seoagent/strategy/article-farm-batch.md');
fs.writeFileSync(outPath, body, 'utf8');
console.log(body);
console.log(`\nWrote ${outPath}`);
