// Vercel's image service shrinks each story photo to phone size (WebP) and caches it. It only serves hosts
// listed in vercel.json, so nobody can use this site as a free image proxy. This keeps that list in step with
// the photos the editions actually use. Vercel accepts at most 50 hosts, so the newest editions come first;
// a photo from an older host still shows, just at full size. Run after adding photos; commit vercel.json too.
import { readdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const dir = new URL('public/editions/', root);
const hosts = new Set();
const LIMIT = 50;
for (const name of (await readdir(dir)).filter(name => /^\d{4}-\d{2}-\d{2}\.json$/.test(name)).sort().reverse()) {
  const edition = JSON.parse(await readFile(new URL(name, dir), 'utf8'));
  for (const deck of Object.values(edition.sections ?? {})) {
    for (const card of Array.isArray(deck) ? deck : deck.cards ?? []) {
      try { const url = new URL(card.image?.url); if (url.protocol === 'https:' && hosts.size < LIMIT) hosts.add(url.hostname); } catch { /* No photo. */ }
    }
  }
}
const file = new URL('vercel.json', root);
const config = JSON.parse(await readFile(file, 'utf8'));
config.images = {
  sizes:[384, 828], qualities:[70], formats:['image/webp'], minimumCacheTTL:2678400,
  remotePatterns:[...hosts].sort().map(hostname => ({protocol:'https', hostname}))
};
await writeFile(file, JSON.stringify(config, null, 2) + '\n');
console.log('Image hosts allowed: ' + hosts.size);
