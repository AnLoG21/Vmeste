#!/usr/bin/env node
/**
 * Browser autocomplete demand miner (Google + Yandex Suggest).
 * Usage: node suggest.mjs "query" [--json] [--seeds N]
 */
const seed = process.argv[2];
if (!seed) {
  console.error('Usage: node suggest.mjs "<query>" [--json] [--seeds N]');
  process.exit(1);
}
const asJson = process.argv.includes('--json');
const seedsIdx = process.argv.indexOf('--seeds');
const expand = seedsIdx >= 0 ? Number(process.argv[seedsIdx + 1] || 5) : 0;

async function googleSuggest(q) {
  const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=ru&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { headers: { 'User-Agent': 'vmeste-search-demand/1.0' } });
  if (!res.ok) throw new Error(`Google ${res.status}`);
  const data = await res.json();
  return Array.isArray(data?.[1]) ? data[1].map(String) : [];
}

async function yandexSuggest(q) {
  const url = `https://suggest.yandex.ru/suggest-ya.cgi?v=4&part=${encodeURIComponent(q)}`;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'vmeste-search-demand/1.0' } });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.[1]) ? data[1].map(String) : [];
  } catch {
    return [];
  }
}

async function mine(q) {
  const [g, y] = await Promise.all([googleSuggest(q), yandexSuggest(q)]);
  return { query: q, google: g.slice(0, 10), yandex: y.slice(0, 10) };
}

const primary = await mine(seed);
const related = [];
if (expand > 0) {
  const extras = primary.google.slice(0, expand);
  for (const q of extras) {
    if (q === seed) continue;
    related.push(await mine(q));
    await new Promise((r) => setTimeout(r, 150));
  }
}

const result = { primary, related, mined_at: new Date().toISOString() };
if (asJson) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`# Demand: ${seed}\n`);
  console.log('Google:', primary.google.join(' | ') || '(empty)');
  console.log('Yandex:', primary.yandex.join(' | ') || '(empty)');
  for (const r of related) {
    console.log(`\n## ${r.query}`);
    console.log('  G:', r.google.slice(0, 6).join(' | '));
  }
}
