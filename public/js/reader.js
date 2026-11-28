// The full-screen story reader. A story counts as read when you move on with Next,
// or after you've spent a few seconds on it.
import { topicById, topicName } from '../topics.js';
import { $, icon, node, setIcon } from './dom.js';
import { isRead, state } from './state.js';
import { minutes, shareMessage } from './story.js';
import { renderArticle } from './story-view.js';

const dwell = 3000;
let position = 0;
let openedAt = 0;
let returnFocus;
let touch;
let options;
// A playlist (Today in 5) or, by default, the whole edition in reading order.
let queue = null;
// Between two sections the reader pauses on a short "India done · Up next: World" screen.
let pause = null;

const list = () => queue ?? state.order;
const story = () => list()[position];
const shortTopic = topic => topicName(topic).replace('Stock Investing', 'Stocks').replace('Indian Markets', 'Markets');

function settle(forward) {
  const current = story();
  if (current && !isRead(current) && (forward || performance.now() - openedAt >= dwell)) options.onRead(current);
}

function segments(current) {
  const siblings = queue ?? state.order.filter(item => item.topic === current.topic);
  $('reader-segments').replaceChildren(...siblings.map(item => {
    const bar = node('span');
    if (item === current) bar.className = 'is-current';
    else if (isRead(item)) bar.className = 'is-read';
    return bar;
  }));
}

function hideTerm() {
  $('term-tip').hidden = true;
}
function showTerm(word) {
  $('term-tip-word').textContent = word.dataset.term;
  $('term-tip-meaning').textContent = word.dataset.meaning;
  $('term-tip').hidden = false;
  $('term-tip-close').focus({preventScroll:true});
}

function show(index, direction = 0) {
  hideTerm();
  position = index;
  pause = null;
  openedAt = performance.now();
  const current = story();
  $('reader-finish').hidden = true;
  $('reader-scroll').hidden = false;
  $('reader-nav').hidden = false;
  $('reader-bar').hidden = false;
  $('reader').setAttribute('aria-labelledby', 'reader-title');
  $('reader-topic').textContent = queue ? 'Today in 5' : shortTopic(current.topic);
  $('reader-position').textContent = '· ' + (queue ? position + 1 + ' of ' + queue.length : current.index + 1 + ' of ' + current.total);
  segments(current);
  const article = renderArticle(current);
  if (direction) article.classList.add(direction > 0 ? 'slide-next' : 'slide-prev');
  $('reader-scroll').replaceChildren(article);
  $('reader-scroll').scrollTop = 0;
  $('previous').disabled = position === 0;
  const next = list()[position + 1];
  $('next-kicker').textContent = !next ? 'Last story' : next.topic !== current.topic ? 'Up next · ' + shortTopic(next.topic) : 'Up next';
  $('next-title').textContent = next ? next.card.headline : queue ? 'Finish today in 5' : 'Finish the edition';
  setIcon($('next-icon'), next ? 'arrow' : 'check');
  $('reader-announcement').textContent = shortTopic(current.topic) + ', ' + (current.index + 1) + ' of ' + current.total + '. ' + current.card.headline;
  $('reader-title').focus({preventScroll:true});
}

// The pause between sections: what you just finished, the journey so far, and what comes next.
function sectionBreak(target) {
  hideTerm();
  const done = story();
  const next = list()[target];
  pause = target;
  const topics = [...new Set(state.order.map(item => item.topic))];
  const journey = node('div', 'journey');
  journey.setAttribute('aria-hidden', 'true');
  topics.forEach((topic, index) => {
    const finished = state.order.filter(item => item.topic === topic).every(isRead);
    const dot = node('span', topic === next.topic ? 'is-next' : finished ? 'is-done' : '');
    dot.style.setProperty('--topic', topicById[topic]?.color ?? 'var(--accent)');
    dot.append(icon(finished && topic !== next.topic ? 'done' : topic));
    if (index) journey.append(node('i'));
    journey.append(dot);
  });
  const stories = state.order.filter(item => item.topic === next.topic);
  const left = stories.filter(item => !isRead(item));
  const screen = node('div', 'section-break');
  screen.style.setProperty('--topic', topicById[next.topic]?.color ?? 'var(--accent)');
  const doneChip = node('span', 'break-done');
  doneChip.append(icon('done'), node('span', '', shortTopic(done.topic) + ' done'));
  const big = node('span', 'break-icon');
  big.append(icon(next.topic));
  screen.append(doneChip, journey, big, node('small', '', 'Up next'), node('h2', '', topicName(next.topic)),
    node('p', '', (left.length || stories.length) + ' stories · about ' + minutes(left.length ? left : stories) + ' min'),
    node('p', 'break-lead', next.card.headline));
  screen.id = 'reader-title';
  screen.tabIndex = -1;
  $('reader-scroll').replaceChildren(screen);
  $('reader-scroll').scrollTop = 0;
  $('reader-topic').textContent = shortTopic(done.topic);
  $('reader-position').textContent = '· done';
  $('next-kicker').textContent = 'Start';
  $('next-title').textContent = topicName(next.topic);
  setIcon($('next-icon'), 'arrow');
  $('reader-announcement').textContent = shortTopic(done.topic) + ' done. Up next: ' + topicName(next.topic) + '.';
  screen.focus({preventScroll:true});
}

function finish() {
  $('reader-scroll').hidden = true;
  $('reader-nav').hidden = true;
  $('reader-bar').hidden = true;
  $('reader-finish').hidden = false;
  $('reader').setAttribute('aria-labelledby', 'finish-title');
  const brief = !!queue;
  const left = state.order.filter(item => !isRead(item));
  $('finish-title').textContent = brief ? 'That’s today in 5.' : 'You’re caught up.';
  $('finish-meta').textContent = brief ? (left.length ? 'You know what matters today. ' + left.length + ' more stories in the sections, about ' + minutes(left) + ' min.' : 'And every other story is read too.') :
    state.order.length + ' stories, about ' + minutes(state.order) + ' minutes of reading. ' + (options.isLatest() ? 'The next edition arrives tomorrow around 10 AM.' : '');
  $('finish-more').hidden = !brief || !left.length;
  $('finish-close').classList.toggle('primary', $('finish-more').hidden);
  options.onFinish();
  $('finish-title').focus({preventScroll:true});
}

function move(step) {
  if (!$('reader').open || !$('reader-finish').hidden) return;
  if (pause !== null) return show(step > 0 ? pause : position, step);
  const target = position + step;
  if (target < 0) return;
  settle(step > 0);
  if (target >= list().length) return finish();
  if (step > 0 && !queue && list()[target].topic !== story().topic) return sectionBreak(target);
  show(target, step);
}

// Opens the reader at a story. Pass a playlist (Today in 5) to read just those, in that order.
export function openReader(trigger, index, playlist = null) {
  queue = playlist?.length ? playlist : null;
  if (index < 0 || index >= list().length) return;
  if (!$('reader').open) {
    returnFocus = trigger;
    $('reader').showModal();
  }
  show(index);
}

async function share() {
  const current = story();
  if (!current) return;
  const url = new URL(location.origin + '/');
  url.searchParams.set('edition', state.edition.date);
  url.searchParams.set('story', current.key);
  const message = shareMessage(current.topic, current.card);
  const data = {title:current.card.headline, text:message + '\n\nRead it on Morning Edition:', url:url.href};
  try {
    if (navigator.share) await navigator.share(data);
    else {
      await navigator.clipboard.writeText(data.text + '\n' + url.href);
      $('reader-announcement').textContent = 'Story copied';
    }
  } catch { /* The share sheet was dismissed. */ }
}

export function initReader(settings) {
  options = settings;
  const reader = $('reader');
  for (const id of ['reader-close', 'finish-close', 'finish-x']) $(id).addEventListener('click', () => reader.close());
  // After Today in 5: keep reading the rest of the edition from the first unread story.
  $('finish-more').addEventListener('click', () => {
    queue = null;
    const next = state.order.findIndex(item => !isRead(item));
    show(next < 0 ? 0 : next);
  });
  $('previous').addEventListener('click', () => move(-1));
  $('next').addEventListener('click', () => move(1));
  $('reader-share').addEventListener('click', share);
  // Tap an underlined word to see what it means; tap anywhere else or scroll to dismiss.
  $('reader-scroll').addEventListener('click', event => {
    const word = event.target.closest('.term');
    if (word) showTerm(word);
    else hideTerm();
  });
  $('reader-scroll').addEventListener('scroll', hideTerm, {passive:true});
  $('term-tip-close').addEventListener('click', hideTerm);
  reader.addEventListener('close', () => {
    hideTerm();
    if ($('reader-finish').hidden && pause === null) settle(false);
    pause = null;
    $('reader-announcement').textContent = '';
    if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
  });
  reader.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest('a, summary, .table-scroll')) return;
    const step = {ArrowLeft:-1, ArrowRight:1}[event.key];
    if (step) { event.preventDefault(); move(step); }
  });

  // Swipe sideways to change story; swipe down from the top bar, or from the top of a story, to close.
  const start = event => {
    const point = event.touches[0];
    touch = event.touches.length === 1 && !event.target.closest('.table-scroll, .tiles') ?
      {x:point.clientX, y:point.clientY, top:$('reader-scroll').scrollTop <= 0, bar:!!event.target.closest('.reader-bar')} : null;
  };
  const end = event => {
    if (!touch) return;
    const point = event.changedTouches[0];
    const dx = point.clientX - touch.x;
    const dy = point.clientY - touch.y;
    const began = touch;
    touch = null;
    if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.6) return move(dx < 0 ? 1 : -1);
    if (dy > 110 && Math.abs(dy) > Math.abs(dx) * 2 && (began.bar || began.top)) reader.close();
  };
  for (const area of [$('reader-scroll'), $('reader-bar')]) {
    area.addEventListener('touchstart', start, {passive:true});
    area.addEventListener('touchend', end, {passive:true});
    area.addEventListener('touchcancel', () => { touch = null; }, {passive:true});
  }
}
