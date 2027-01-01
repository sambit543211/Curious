// Lets the writer save an edition section by section, so a run that stops halfway never loses its work,
// and keeps a to-do list that every later run (or the watchdog) can pick up from.
//
// The writer saves parts in drafts/<date>/parts/:
//   meta.json                          optional: {"top3", "coverage"} (plus revisionId/replacePublished for a refresh).
//                                      Without it, GitHub picks the Top 3 (each lead India, World and Tech story)
//                                      and maps the big-story checklist to the cards itself.
//   india.json, world.json, tech.json, psychology.json, marketing.json, investing.json   [5 cards each]
//   markets.json                       {"dashboard": card, "cards": [4 cards]} (not on Sundays)
// When every part is there, this writes drafts/<date>/draft.json for the publisher. Either way it writes
// drafts/<date>/status.json: what's done, what's still needed, and the one next step.
// A draft.json saved in one go (the old way) still works.
// Usage: node scripts/assemble-draft.mjs <date>
import { access, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { autoCoverage } from '../lib/trending.js';

const date = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) throw new Error('Usage: node scripts/assemble-draft.mjs YYYY-MM-DD');
const root = new URL('../', import.meta.url);
const dir = new URL('drafts/' + date + '/', root);
const exists = path => access(new URL(path, dir)).then(() => true, () => false);
const sunday = new Date(date + 'T12:00:00Z').getUTCDay() === 0;
const sections = ['india', 'world', ...(sunday ? [] : ['markets']), 'investing', 'tech', 'psychology', 'marketing'];
const cardCount = {markets:4};

const problems = [];
const parts = {};
const names = await readdir(new URL('parts/', dir)).catch(() => []);
for (const name of names.filter(name => name.endsWith('.json'))) {
  try { parts[name.slice(0, -5)] = JSON.parse(await readFile(new URL('parts/' + name, dir), 'utf8')); }
  catch (error) { problems.push('parts/' + name + ' is not valid JSON (' + error.message.split('\n')[0] + '). Save it again.'); }
}
const sectionDone = id => {
  const value = parts[id];
  if (id === 'markets') return value && value.dashboard && Array.isArray(value.cards) && value.cards.length === cardCount.markets;
  return Array.isArray(value) && value.length === 5;
};
for (const id of sections) {
  const value = parts[id];
  if (value === undefined) continue;
  if (!sectionDone(id)) problems.push('parts/' + id + '.json is incomplete: ' + (id === 'markets' ? 'needs {"dashboard": card, "cards": [4 cards]}' : 'needs an array of 5 cards') + '.');
}
const metaGiven = parts.meta && Array.isArray(parts.meta.top3) && parts.meta.top3.length === 3;
if (parts.meta && parts.meta.top3 !== undefined && !metaGiven) problems.push('parts/meta.json: "top3" needs exactly 3 entries (or leave top3 out and GitHub picks it).');

const published = await exists('../../public/editions/' + date + '.json');
const prepared = await exists('prepared.json');
const market = sunday || await exists('market.json');
let draft = await exists('draft.json');
const wholeDraft = draft;

// Assemble when every part is in, unless a complete draft.json was saved in one go.
const doneSections = sections.filter(sectionDone);
// A requested refresh of a published edition (replacePublished in meta.json) is assembled too.
const refresh = parts.meta?.replacePublished === true;
const opening = text => String(text ?? '').trim().split(/(?<=[.!?])\s+(?=[A-Z0-9"‘“(₹])/)[0] ?? '';
if ((!published || refresh) && doneSections.length === sections.length && !problems.length) {
  const decks = Object.fromEntries(sections.map(id => [id, parts[id]]));
  const cards = sections.flatMap(id => id === 'markets' ? [decks.markets.dashboard, ...decks.markets.cards] : decks[id]);
  const top3 = metaGiven ? parts.meta.top3 : ['india', 'world', 'tech'].map(id => decks[id][0])
    .map(card => ({cardId:card.id, line:card.crux ?? opening(card.summary)}));
  const trending = prepared ? JSON.parse(await readFile(new URL('prepared.json', dir), 'utf8')).trending : null;
  const coverage = autoCoverage(trending, cards, parts.meta?.coverage ?? {});
  const assembled = {...(parts.meta ?? {}), date, top3, coverage, sections:decks};
  await writeFile(new URL('draft.json', dir), JSON.stringify(assembled, null, 2) + '\n');
  draft = true;
}
const errors = await exists('errors.txt') ? (await readFile(new URL('errors.txt', dir), 'utf8')).trim() : '';

const need = [];
if (!prepared) need.push('prepared.json (save drafts/' + date + '/request.json containing {"date": "' + date + '"} and wait for it)');
if (!market) need.push('market.json');
if (!draft && !wholeDraft) {
  for (const id of sections) if (!sectionDone(id)) need.push('parts/' + id + '.json');
}
const state = published ? 'published' : problems.length ? 'fix-parts' : errors && draft ? 'fix-errors' : need.length ? 'writing' : 'publishing';
const next = {
  published:'Nothing to do: the edition is published.',
  'fix-parts':'Fix the parts listed under "problems" and save them again.',
  'fix-errors':'Read errors.txt, fix exactly what it names in the parts (or draft.json) and save again.',
  writing:'Write and save only what is listed under "need", one section at a time. Keep everything already saved.',
  publishing:'Everything is saved. GitHub is checking and publishing; look again in 3 minutes.'
}[state];
// Each to-do item has a one-page brief, so a run reads only what its job needs.
const brief = item => 'docs/steps/' + (item.startsWith('prepared') ? 'start' : item.startsWith('market.json') ? 'market' :
  item.replace(/^parts\//, '').replace(/\.json.*$/, '')) + '.md';
const task = state === 'fix-parts' || state === 'fix-errors' ? {do:'fix', read:'docs/steps/fix.md'} :
  need.length ? {do:need[0], read:brief(need[0])} : null;
const status = {date, state, next, task, need, done:[...(metaGiven ? ['parts/meta.json'] : []), ...doneSections.map(id => 'parts/' + id + '.json'),
  ...(prepared ? ['prepared.json'] : []), ...(market && !sunday ? ['market.json'] : []), ...(draft ? ['draft.json'] : [])],
  problems, ...(errors && state === 'fix-errors' ? {errors:errors.split('\n').slice(0, 40)} : {}),
  checkedAt:new Date().toISOString()};
await mkdir(dir, {recursive:true});
await writeFile(new URL('status.json', dir), JSON.stringify(status, null, 2) + '\n');
console.log('STATE=' + state);
console.log(next + (need.length ? ' Need: ' + need.join(', ') : ''));
