// Gives every card a real photo: first the lead image (og:image) of a news article it cites, credited to
// that publisher and linked back to the article. Only if no cited article has one does it fall back to a
// Wikimedia Commons photo of the card's `photo` subject. The app shows these through Vercel's image service,
// which shrinks them to phone size (see scripts/image-hosts.mjs).
// Runs after publishing; a page that can't be read is skipped.
// Usage: node scripts/add-photos.mjs public/editions/<date>.json [...]
import { readFile, writeFile } from 'node:fs/promises';

const skipHosts = /(^|\.)(nseindia\.com|bseindia\.com|screener\.in|rbi\.org\.in|fbil\.org\.in|sebi\.gov\.in)$/;
const agent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

const meta = (html, names) => {
  for (const name of names) {
    const tag = html.match(new RegExp('<meta[^>]+(?:property|name)=["\']' + name + '["\'][^>]*>', 'i'))?.[0];
    const value = tag?.match(/content=["']([^"']+)["']/i)?.[1];
    if (value) return value.replace(/&amp;/g, '&').trim();
  }
  return null;
};
const publisher = (html, host) => meta(html, ['og:site_name', 'application-name']) ?? host.replace(/^www\./, '');

async function photoFor(source) {
  let page;
  try { page = new URL(source.url); } catch { return null; }
  if (page.protocol !== 'https:' || skipHosts.test(page.hostname) || /\.(pdf|zip|csv)$/i.test(page.pathname)) return null;
  try {
    const response = await fetch(page, {headers:{'user-agent':agent, accept:'text/html'}, redirect:'follow', signal:AbortSignal.timeout(10000)});
    if (!response.ok || !/html/i.test(response.headers.get('content-type') ?? '')) return null;
    const html = (await response.text()).slice(0, 400000);
    const raw = meta(html, ['og:image:secure_url', 'og:image', 'twitter:image', 'twitter:image:src']);
    if (!raw) return null;
    const image = new URL(raw, response.url);
    const width = Number(meta(html, ['og:image:width']));
    // Skip site-wide pictures: logos, defaults, and files named like a generic share image rather than a news photo.
    const generic = /\/(?:[a-z-]*-)?(?:og|og-image|ogimage|share|social|thumbnail|banner|default|fallback|preview)(?:-image)?\.(?:png|jpe?g|webp)(?:\?|$)/i;
    if (image.protocol !== 'https:' || skipHosts.test(image.hostname) || generic.test(image.pathname + image.search.slice(0, 1)) ||
        /logo|favicon|default|placeholder|sprite|emblem|card-share|share-card|og-default|\.svg(\?|$)/i.test(image.href) || (width && width < 400)) return null;
    const alt = meta(html, ['og:image:alt', 'twitter:image:alt']) ?? meta(html, ['og:title']) ?? '';
    return {url:image.href, credit:'Photo: ' + publisher(html, page.hostname).slice(0, 60), alt:alt.slice(0, 160), sourceUrl:source.url, auto:true};
  } catch { return null; }
}

const unwanted = /logo|flag|coat_of_arms|emblem|seal|icon|map|locator|chart|graph|diagram|signature|symbol|portrait_placeholder|\.svg/i;
const headers = {'user-agent':'MorningEdition/1.0 (news reader)'};
async function articlePhoto(title, wrap) {
  // Images in the order they appear in the article, so the first real photo is usually the main one.
  const listed = await fetch('https://en.wikipedia.org/w/api.php?action=parse&format=json&prop=images&redirects=1&page=' + encodeURIComponent(title),
    {headers, signal:AbortSignal.timeout(10000)});
  if (listed.status === 429) return 'busy';
  if (!listed.ok) return null;
  const names = ((await listed.json()).parse?.images ?? []).filter(name => /\.jpe?g$/i.test(name) && !unwanted.test(name)).slice(0, 6);
  if (!names.length) return null;
  const info = await fetch('https://en.wikipedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=960&titles=' +
    encodeURIComponent(names.map(name => 'File:' + name).join('|')), {headers, signal:AbortSignal.timeout(10000)});
  if (info.status === 429) return 'busy';
  if (!info.ok) return null;
  const pages = Object.values((await info.json()).query?.pages ?? {});
  for (const name of names) {
    const page = pages.find(entry => entry.title.replace(/^File:/, '').replace(/ /g, '_') === name.replace(/ /g, '_'));
    const image = page?.imageinfo?.[0];
    if (page?.imagerepository === 'shared' && image?.width >= 500 && image.height >= 300) {
      return wrap(image.thumburl ?? image.url, name.replace(/\.jpe?g$/i, '').replace(/_/g, ' '));
    }
  }
  return null;
}

async function wikiPhoto(title) {
  if (typeof title !== 'string' || !title.trim()) return null;
  try {
    const response = await fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title.trim().replace(/ /g, '_')),
      {headers:{'user-agent':'MorningEdition/1.0 (news reader)'}, signal:AbortSignal.timeout(10000)});
    if (response.status === 429) return 'busy';
    if (!response.ok) return null;
    const page = await response.json();
    const src = page.originalimage?.source ?? page.thumbnail?.source;
    const href = page.content_urls?.desktop?.page;
    if (!href || page.type === 'disambiguation') return null;
    if (!src) return await articlePhoto(page.title, (url, alt) => ({image:{url, credit:'Photo: Wikimedia Commons', alt, sourceUrl:href, auto:true}, source:{label:'Wikipedia · ' + page.title, url:href}}));
    const url = page.thumbnail?.source && (page.originalimage?.width ?? 0) > 960 ? page.thumbnail.source.replace(/\/\d+px-/, '/960px-') : src;
    const wrap = (url, alt) => ({image:{url, credit:'Photo: Wikimedia Commons', alt, sourceUrl:href, auto:true}, source:{label:'Wikipedia · ' + page.title, url:href}});
    // Only freely licensed Commons files: /wikipedia/en/ holds non-free posters and logos used under fair use.
    if (/\/wikipedia\/commons\//.test(src) && !/\.svg/i.test(src) && !unwanted.test(src)) return wrap(url, page.title);
    // The lead image is a chart, logo or map: use the first real photo elsewhere in the article.
    return await articlePhoto(page.title, wrap);
  } catch { return null; }
}

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
// Wikipedia limits bursts, so ask one at a time and wait once if it says "too many requests".
async function wikiPhotoPolitely(title) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const result = await wikiPhoto(title);
    if (result !== 'busy') return result;
    await pause(2000 * (attempt + 1));
  }
  return null;
}

export async function addPhotos(edition) {
  // Every card except the market dashboard (which has its chart). A card that only got a Wikimedia stand-in
  // on an earlier run is tried again, because its own article's photo is better.
  const decks = Object.entries(edition.sections ?? {}).map(([id, deck]) => [id, Array.isArray(deck) ? deck : deck.cards ?? []]);
  const standIn = card => card.image?.auto && /Wikimedia/.test(card.image.credit ?? '');
  const cards = decks.flatMap(([id, deck]) => deck.map(card => ({id, card}))).filter(({card}) => (card.image == null || standIn(card)) && card.sources?.length);
  let added = 0;
  await Promise.all(cards.map(async ({card}) => {
    for (const source of card.sources.filter(source => !/wikipedia\.org/.test(source.url)).slice(0, 6)) {
      const image = await photoFor(source);
      if (!image) continue;
      if (standIn(card)) card.sources = card.sources.filter(entry => entry.url !== card.image.sourceUrl);
      else added += 1;
      card.image = image;
      return;
    }
  }));
  for (const {card} of cards) {
    if (card.image) continue;
    const wiki = await wikiPhotoPolitely(card.photo);
    if (wiki) { card.image = wiki.image; card.sources.push(wiki.source); added += 1; }
    await pause(300);
  }
  // An image used by two cards is a site-wide default, not a news photo.
  const counts = new Map();
  for (const {card} of cards) if (card.image) counts.set(card.image.url, (counts.get(card.image.url) ?? 0) + 1);
  for (const {card} of cards) if (card.image && counts.get(card.image.url) > 1) { card.image = null; added -= 1; }
  return {added, of:cards.length};
}

if (import.meta.url === 'file://' + process.argv[1]) {
  for (const path of process.argv.slice(2)) {
    const edition = JSON.parse(await readFile(path, 'utf8'));
    const {added, of} = await addPhotos(edition);
    if (added) await writeFile(path, JSON.stringify(edition, null, 2) + '\n');
    console.log(path + ': added ' + added + ' photos for ' + of + ' cards without one');
  }
}
