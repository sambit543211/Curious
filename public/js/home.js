// The Today tab, built around one question: what do I need from today, and how much is left?
// 1. Masthead: the day, and a ring that shows how much of the edition you've read (tap it to continue).
// 2. Today in 5: the three top stories, the market move and one idea to learn, about five minutes in all.
// 3. Markets at a glance.
// 4. Every section as a compact tile: its lead story with a photo; tap "more" to see the rest.
import { getDeck, indianDay, sectionIds, sourceLink } from '../edition-format.js';
import { isPosition } from '../investment-rules.js';
import { topicById, topicName } from '../topics.js';
import { dates } from './catalog.js';
import { $, icon, node, setPhoto } from './dom.js';
import { dayMonthLong, formatNumber, istMinutes, istTime, percent, rupees, trend, weekday } from './format.js';
import { isRead, readCount, state } from './state.js';
import { briefStories, minutes, storyMeta } from './story.js';
import { marketStamp } from './story-view.js';
import { streakSummary } from './streak.js';

let handlers;
export const initHome = options => { handlers = options; };
const ringLength = 2 * Math.PI * 22;
const opened = new Set();
const shortName = topic => topicName(topic).replace('Stock Investing', 'Stocks').replace('Indian Markets', 'Markets');
export const brief = () => state.edition ? briefStories(state.edition, state.order) : [];

function heroMeta(issue) {
  const parts = [issue.date === dates[0] ? dayMonthLong(issue.date) : dayMonthLong(issue.date)];
  const stamp = issue.publishedAt ?? issue.preparedAt;
  if (stamp && Number.isFinite(Date.parse(stamp))) parts.push(istTime(stamp));
  if (issue.publicationMode === 'late') parts.push('Late edition');
  return parts.join(' · ');
}
function greeting(issue) {
  if (issue.date !== dates[0]) return 'From the archive';
  const minutesNow = istMinutes();
  return minutesNow < 720 ? 'Good morning' : minutesNow < 1020 ? 'Good afternoon' : 'Good evening';
}

function note(issue) {
  const box = $('edition-note');
  box.replaceChildren();
  if (issue.date !== dates[0]) {
    const latest = node('button', 'text-button', 'Go to the latest edition');
    latest.type = 'button';
    latest.addEventListener('click', handlers.onLatest);
    box.append('You’re reading an older edition. ', latest);
  } else if (issue.date < indianDay()) {
    box.textContent = istMinutes() >= 600 ? 'Today’s edition isn’t out yet. This is the most recent one.' :
      'Today’s edition arrives around 10 AM.';
  }
}

const marketPicks = ['Nifty 50', 'Sensex', '₹/US$', 'Gold (₹/10 g)'];
const tileName = {'₹/US$':'₹ per US$', 'Gold (₹/10 g)':'Gold · 10 g'};
function markets(issue) {
  const deck = getDeck(issue, 'markets');
  const dash = deck[0]?.kind === 'dashboard' ? deck[0] : null;
  $('markets').hidden = !dash;
  if (!dash) return;
  $('markets-stamp').textContent = marketStamp(dash).replace('Opening snapshot · ', 'Opening · ');
  const key = state.order.find(story => story.topic === 'markets' && story.card.kind === 'dashboard')?.key;
  $('market-tiles').replaceChildren(...marketPicks.map(name => dash.rows.find(row => row.name === name)).filter(Boolean).map(row => {
    const tile = node('button', 'tile');
    tile.type = 'button';
    const value = row.name.startsWith('Gold') ? rupees(row.level) : formatNumber(row.level);
    const move = Number.isFinite(row.d1) && row.d1 !== 0 ? (row.d1 > 0 ? '▲ ' : '▼ ') + formatNumber(Math.abs(row.d1)) + '%' : percent(row.d1);
    tile.append(node('span', 'tile-name', tileName[row.name] ?? row.name), node('span', 'tile-value', value), node('span', 'tile-change ' + trend(row.d1), move));
    tile.setAttribute('aria-label', (tileName[row.name] ?? row.name) + ' ' + value + ', ' + move + '. Open the market snapshot.');
    tile.addEventListener('click', () => handlers.onOpen(tile, key));
    return tile;
  }));
}

// A story's cover: its photo when there is one, otherwise artwork in the section's colour.
export function cover(story, className = 'cover') {
  const art = node('span', className);
  art.style.setProperty('--topic', topicById[story.topic]?.color ?? 'var(--accent)');
  const url = story.card.image?.url && sourceLink(story.card.image.url);
  if (url) {
    const img = node('img');
    img.alt = story.card.image.alt ?? '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    // Thumbnails get the small size, covers the large one; a photo that can't load falls back to the section artwork.
    setPhoto(img, url.href, className.includes('thumb') ? 200 : 800, () => { img.remove(); art.querySelector('.cover-credit')?.remove(); art.append(icon(story.topic, 'cover-mark')); });
    art.append(img);
    if (story.card.image.credit) art.append(node('small', 'cover-credit', story.card.image.credit));
  } else art.append(icon(story.topic, 'cover-mark'));
  return art;
}
const topicPill = topic => {
  const pill = node('span', 'topic-pill');
  pill.style.setProperty('--topic', topicById[topic]?.color ?? 'var(--accent)');
  pill.append(icon(topic), node('span', '', shortName(topic)));
  return pill;
};
function keyBadge({value, label}, className = 'row-key') {
  const badge = node('span', className);
  badge.append(node('strong', '', value), node('small', '', label));
  return badge;
}

// Today in 5: the lead as a photo card, then four rows. Each shows why it's here and the story in one line.
function renderBrief() {
  const items = brief();
  $('brief').hidden = !items.length;
  const playlist = items.map(item => item.story);
  $('brief-list').replaceChildren(...items.map(({story, line, role}, index) => {
    const li = node('li');
    const button = node('button', 'brief-item' + (index === 0 ? ' is-lead' : ''));
    button.type = 'button';
    button.dataset.key = story.key;
    button.style.setProperty('--topic', topicById[story.topic]?.color ?? 'var(--accent)');
    const mark = node('span', 'brief-num', String(index + 1));
    const text = node('span', 'brief-text');
    const kicker = node('span', 'brief-kicker');
    kicker.append(icon(story.topic), node('span', '', role + ' · ' + shortName(story.topic)));
    text.append(kicker, node('span', 'brief-headline', story.card.headline));
    if (line && line !== story.card.headline) text.append(node('span', 'brief-line', line));
    if (index === 0) {
      const art = cover(story, 'cover brief-cover');
      if (story.card.keyNumber?.value) art.append(keyBadge(story.card.keyNumber, 'cover-key'));
      button.append(art);
      const body = node('span', 'brief-body');
      body.append(mark, text);
      button.append(body);
    } else {
      button.append(mark, text, cover(story, 'cover cover-thumb'));
    }
    button.addEventListener('click', () => handlers.onBrief(button, index, playlist));
    li.append(button);
    return li;
  }));
}

function storyRow(story, featured = false) {
  const item = node('li');
  const {card} = story;
  const pick = isPosition(card);
  const row = node('button', pick ? 'pick-row' : 'story-row' + (featured ? ' is-featured' : ''));
  row.type = 'button';
  row.dataset.key = story.key;
  const text = node('span', 'story-text');
  if (pick) {
    text.append(node('span', 'story-meta', [card.symbol, card.sector, card.slot === 'dip' ? '52-week low' : null].filter(Boolean).join(' · ')), node('span', 'story-headline', card.headline));
    const side = node('span', 'pick-side');
    side.append(node('span', 'tag tag-' + card.verdict.toLowerCase(), card.verdict), node('span', '', 'below ' + rupees(Math.round(card.buyBelow))));
    row.append(cover(story, 'cover cover-thumb'), text, side);
  } else {
    text.append(node('span', 'story-headline', card.headline), node('span', 'story-meta', storyMeta(card)));
    if (featured) {
      const art = cover(story, 'cover cover-band');
      if (card.keyNumber?.value) art.append(keyBadge(card.keyNumber, 'cover-key'));
      row.append(art);
    }
    row.append(text);
    if (!featured && card.image?.url) row.append(cover(story, 'cover cover-thumb'));
    else if (card.keyNumber?.value && !featured) row.append(keyBadge(card.keyNumber));
    row.append(icon('done', 'check'));
  }
  row.addEventListener('click', () => handlers.onOpen(row, story.key));
  item.append(row);
  return item;
}

// A section tile: header with progress, the lead story (or the first stock picks), and the rest behind "more".
function topicSection(topic) {
  const section = node('section', 'topic' + (opened.has(topic) ? ' is-open' : ''));
  section.id = 'topic-' + topic;
  section.dataset.topic = topic;
  section.setAttribute('aria-labelledby', 'heading-' + topic);
  section.style.setProperty('--topic', topicById[topic]?.color ?? 'var(--accent)');
  const head = node('div', 'topic-head');
  head.append(icon(topic, 'topic-icon'));
  const title = node('h2', '', topicName(topic));
  title.id = 'heading-' + topic;
  const bar = node('span', 'bar');
  bar.append(node('span'));
  bar.setAttribute('aria-hidden', 'true');
  head.append(title, bar, node('span', 'topic-count'));
  section.append(head);
  const stories = state.order.filter(story => story.topic === topic && !(story.card.slot === 'unavailable'));
  const picks = stories.filter(story => isPosition(story.card));
  const rest = stories.filter(story => !picks.includes(story));
  const shown = picks.length ? 2 : 1;
  const list = node('ol', 'story-list');
  const rows = [...picks.map(story => storyRow(story)), ...rest.map((story, index) => storyRow(story, index === 0 && !picks.length))];
  rows.forEach((row, index) => { if (index >= shown) row.classList.add('extra'); });
  list.append(...rows);
  section.append(list);
  const gaps = state.order.filter(story => story.topic === topic && story.card.slot === 'unavailable').length;
  if (gaps) section.append(node('p', 'fine topic-gap', gaps === 1 ? 'One stock slot is empty today: nothing met the rules.' : gaps + ' stock slots are empty today: nothing met the rules.'));
  const hidden = rows.length - shown;
  if (hidden > 0) {
    const more = node('button', 'topic-more');
    more.type = 'button';
    const label = () => opened.has(topic) ? 'Show less' : hidden + ' more ' + (picks.length ? 'stocks' : hidden === 1 ? 'story' : 'stories');
    more.append(node('span', '', label()), icon('down'));
    more.setAttribute('aria-expanded', String(opened.has(topic)));
    more.addEventListener('click', () => {
      if (opened.has(topic)) opened.delete(topic); else opened.add(topic);
      section.classList.toggle('is-open', opened.has(topic));
      more.setAttribute('aria-expanded', String(opened.has(topic)));
      more.firstChild.textContent = label();
    });
    section.append(more);
  }
  return section;
}

// Opens a section (used by the bottom bar) and scrolls to it.
export function goToSection(topic) {
  const section = document.getElementById('topic-' + topic);
  if (!section) return;
  opened.add(topic);
  section.classList.add('is-open');
  const more = section.querySelector('.topic-more');
  if (more) { more.setAttribute('aria-expanded', 'true'); more.firstChild.textContent = 'Show less'; }
  section.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
}

export function renderHome() {
  const issue = state.edition;
  const topics = sectionIds(issue);
  $('greeting').textContent = greeting(issue);
  $('edition-meta').textContent = heroMeta(issue);
  $('today-title').textContent = weekday(issue.date);
  document.title = weekday(issue.date) + ' · Morning Edition';
  note(issue);
  renderBrief();
  markets(issue);
  $('sections').replaceChildren(...topics.map(topicSection));
  $('chips').replaceChildren(...topics.map(topic => {
    const chip = node('button', 'chip');
    chip.append(icon(topic), node('span', '', shortName(topic)));
    chip.style.setProperty('--topic', topicById[topic]?.color ?? 'var(--accent)');
    chip.type = 'button';
    chip.dataset.topic = topic;
    chip.addEventListener('click', () => goToSection(topic));
    return chip;
  }));
  updateHome();
}

// Refreshes read marks, counts, the ring and the Continue button without rebuilding the page.
export function updateHome() {
  if (!state.edition) return;
  const total = state.order.length;
  const read = readCount();
  const next = state.order.find(story => !isRead(story));
  const left = state.order.filter(story => !isRead(story));
  const items = brief();
  const briefRead = items.filter(item => isRead(item.story)).length;
  const briefNext = items.find(item => !isRead(item.story));
  const streak = streakSummary(dates).current;

  $('ring-fill').setAttribute('stroke-dasharray', (total ? read / total * ringLength : 0) + ' ' + ringLength);
  $('play-label').textContent = !read ? 'Read all' : next ? read + '/' + total : 'Done';
  $('play').setAttribute('aria-label', !read ? 'Read the whole edition: ' + total + ' stories' : next ? 'Continue reading: ' + read + ' of ' + total + ' read' : 'All read. Read again');
  $('play').disabled = state.loading || !total;
  $('topbar-meta').textContent = read + '/' + total;

  $('brief-meta').textContent = briefRead === items.length && items.length ? 'Done' : briefRead ? briefRead + ' of ' + items.length + ' read' : 'about ' + minutes(items.map(item => item.story)) + ' min';
  $('brief').classList.toggle('is-done', briefRead === items.length && items.length > 0);
  $('brief-go-label').textContent = !briefRead ? 'Read today in 5' : briefNext ? 'Continue · ' + (items.length - briefRead) + ' left' : next ? 'Keep reading · ' + shortName(next.topic) : 'All caught up';
  $('brief-go').disabled = state.loading || !items.length || (!briefNext && !next);
  $('brief-streak').textContent = streak > 1 ? streak + '-day streak · keep it going' : 'Read today in 5 every day to build a streak';
  $('sections-meta').textContent = left.length ? left.length + ' to read · about ' + minutes(left) + ' min' : 'All read';

  // The floating Continue button only matters once the brief's own button is off screen.
  $('resume-label').textContent = briefNext ? 'Continue today in 5' : next ? 'Continue · ' + shortName(next.topic) : 'All caught up';
  $('resume-meta').textContent = briefNext ? briefNext.story.card.headline : next ? next.card.headline : 'Read again from the start';
  $('resume').disabled = state.loading || !total || (!briefNext && !next);

  for (const row of document.querySelectorAll('[data-key]')) row.classList.toggle('is-read', state.read.has(row.dataset.key));
  for (const topic of sectionIds(state.edition)) {
    const count = readCount(topic);
    const length = getDeck(state.edition, topic).filter(card => card.slot !== 'unavailable').length;
    const fill = (length ? Math.min(count, length) / length * 100 : 0) + '%';
    const section = document.getElementById('topic-' + topic);
    if (section) {
      section.querySelector('.bar > span').style.setProperty('--fill', fill);
      const counter = section.querySelector('.topic-count');
      counter.textContent = count >= length ? 'All read' : count ? count + ' of ' + length : length + (length === 1 ? ' story' : ' stories');
      counter.classList.toggle('is-done', count >= length);
    }
    document.querySelector('#chips [data-topic="' + topic + '"]')?.classList.toggle('is-done', count >= length);
  }
}
