// What's trending: the top headlines on Google News (India edition) each morning. They become a checklist in
// prepared.json, and the publisher refuses an edition that silently leaves out a big story.
// Used privately as a checklist only; nothing from the feed is shown in the app.

export const feeds = [
  {key:'top', name:'Top stories', url:'https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en'},
  {key:'india', name:'India', url:'https://news.google.com/rss/headlines/section/topic/NATION?hl=en-IN&gl=IN&ceid=IN:en'},
  {key:'world', name:'World', url:'https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-IN&gl=IN&ceid=IN:en'},
  {key:'business', name:'Business', url:'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-IN&gl=IN&ceid=IN:en'},
  {key:'tech', name:'Technology', url:'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-IN&gl=IN&ceid=IN:en'}
];
export const PER_FEED = 5;
// Not news: puzzle answers, horoscopes, shopping deals, match streams. These never count as big stories.
export const noise = /\b(?:hints? and answers?|answers? (?:for|to) (?:today|wordle|quordle)|wordle|quordle|nyt connections|crossword|sudoku|horoscope|zodiac signs?|best deals|deals on|black friday|cyber monday|promo codes?|coupon codes?|lottery result|how to watch|where to watch|live stream(?:ing)? (?:free|online))\b/i;
export const MUST_COVER = 3;    // of each feed's top three, at most one may be skipped
const decode = text => text.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, '\'')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const words = title => new Set(title.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(word => word.length > 3));
const similar = (a, b) => {
  const x = words(a), y = words(b);
  const shared = [...x].filter(word => y.has(word)).length;
  return shared >= 3 && shared / Math.min(x.size, y.size) >= 0.5;
};

export function parseFeed(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
    const raw = decode(item.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '');
    const source = decode(item.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] ?? '');
    const title = source && raw.endsWith(' - ' + source) ? raw.slice(0, -(source.length + 3)) : raw;
    const related = (item.match(/(?:<|&lt;)li(?:>|&gt;)/g) ?? []).length;
    return {title, source, link:decode(item.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? ''),
      published:decode(item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? ''), related};
  }).filter(item => item.title);
}

export async function fetchTrending(fetcher = fetch) {
  const items = [];
  const failed = [];
  for (const feed of feeds) {
    try {
      const response = await fetcher(feed.url, {headers:{'user-agent':'Mozilla/5.0 (MorningEdition checklist)'}, signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw new Error('HTTP ' + response.status);
      let rank = 0;
      for (const item of parseFeed(await response.text())) {
        if (rank >= PER_FEED) break;
        if (noise.test(item.title)) continue;
        const same = items.find(other => similar(other.title, item.title));
        if (same) { same.alsoIn = [...new Set([...(same.alsoIn ?? []), feed.name])]; continue; }
        rank += 1;
        items.push({id:feed.key + rank, feed:feed.name, rank, ...item});
      }
    } catch (error) { failed.push(feed.name + ': ' + error.message); }
  }
  return {checkedAt:new Date().toISOString(), source:'Google News (India edition) top headlines', items,
    ...(failed.length ? {unavailable:failed} : {})};
}

// The draft's `coverage` maps every trending id to the id of a card that covers it, or to "skip: <reason>".
export function coverageProblems(trending, coverage, cardIds) {
  if (!trending?.items?.length) return [];
  const problems = [];
  const map = coverage && typeof coverage === 'object' ? coverage : {};
  const skippedTop = new Map();
  for (const item of trending.items) {
    const answer = typeof map[item.id] === 'string' ? map[item.id].trim() : '';
    const label = item.id + ' "' + item.title + '" (' + item.feed + ' #' + item.rank + ')';
    if (!answer) { problems.push('coverage: ' + label + ' is missing. Cover it in a card and map it, or write "skip: <reason>"'); continue; }
    if (/^skip:/i.test(answer)) {
      if (answer.slice(5).trim().split(/\s+/).length < 3) problems.push('coverage: ' + label + ' needs a real reason to skip');
      if (item.rank <= MUST_COVER) skippedTop.set(item.feed, [...(skippedTop.get(item.feed) ?? []), label]);
    } else if (!cardIds.has(answer)) problems.push('coverage: ' + label + ' maps to "' + answer + '", which is not a card id');
  }
  for (const [feed, labels] of skippedTop) if (labels.length > 1) {
    problems.push('coverage: ' + feed + ' top ' + MUST_COVER + ' are big stories; skip at most one. Cover: ' + labels.slice(1).join('; '));
  }
  return problems;
}

// Story leads: a shortlist per section, so each writing run starts from real, current headlines instead of
// searching the web from scratch. The writer still opens and cites the original articles.
const search = query => 'https://news.google.com/rss/search?q=' + encodeURIComponent(query) + '&hl=en-IN&gl=IN&ceid=IN:en';
export const leadFeeds = {
  india:[feeds.find(feed => feed.key === 'india').url, feeds.find(feed => feed.key === 'top').url],
  world:[feeds.find(feed => feed.key === 'world').url],
  markets:[feeds.find(feed => feed.key === 'business').url, search('Sensex Nifty when:1d')],
  tech:[feeds.find(feed => feed.key === 'tech').url, search('AI launch when:2d')],
  psychology:[search('psychology study found when:30d'), search('behavioural science research when:30d')],
  marketing:[search('ad campaign India brand when:7d'), search('advertising campaign global brand when:7d')]
};
export async function fetchLeads(fetcher = fetch, per = 10) {
  const leads = {};
  for (const [section, urls] of Object.entries(leadFeeds)) {
    const list = [];
    for (const url of urls) {
      try {
        const response = await fetcher(url, {headers:{'user-agent':'Mozilla/5.0 (MorningEdition leads)'}, signal:AbortSignal.timeout(15000)});
        if (!response.ok) continue;
        for (const item of parseFeed(await response.text())) {
          if (list.length >= per) break;
          if (!noise.test(item.title) && !list.some(other => similar(other.title, item.title))) list.push({title:item.title, source:item.source, link:item.link, published:item.published});
        }
      } catch { /* A feed that fails leaves fewer leads; the writer can still search. */ }
    }
    leads[section] = list;
  }
  return leads;
}

// Fills in coverage the writer didn't: each trending headline maps to the card that tells the same story
// (shared distinctive words in headline, crux or summary). Lower-ranked headlines no card covers are marked as
// skipped; a top-3 headline nothing covers is left open, so the check still asks for it.
const distinctive = text => new Set(String(text ?? '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/)
  .filter(word => word.length > 3 && !/^(says|said|with|from|after|over|into|amid|will|what|this|that|their|more|than|about|india|indian|news|live|today|year)$/.test(word)));
export function autoCoverage(trending, cards, given = {}) {
  const coverage = {...given};
  const index = cards.map(card => ({id:card.id, words:distinctive([card.headline, card.crux, card.summary].join(' '))}));
  for (const item of trending?.items ?? []) {
    if (typeof coverage[item.id] === 'string' && coverage[item.id].trim()) continue;
    const words = distinctive(item.title);
    let best = null;
    for (const card of index) {
      const shared = [...words].filter(word => card.words.has(word)).length;
      if (shared >= 2 && shared / Math.max(1, words.size) >= 0.3 && (!best || shared > best.shared)) best = {id:card.id, shared};
    }
    if (best) coverage[item.id] = best.id;
    else if (item.rank > MUST_COVER) coverage[item.id] = 'skip: lower-ranked headline not covered today';
  }
  return coverage;
}
