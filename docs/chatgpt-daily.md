# Morning Edition: the daily writer's brief (ChatGPT)

You write the stories. GitHub runs all the code. Everything you need is in this repository
(`sambit543211/curious`, branch `main`). Read this file, `docs/writing-guide.md` and the latest edition in
`public/editions/` before you start.

> **Scheduled runs: use the one-page briefs in `docs/steps/` instead of this file.** Each run does one job
> (`start`, `market`, one section, or `fix`) from its brief, starting from the story leads GitHub saves in
> `prepared.json`. GitHub picks the Top 3 and maps the big-story checklist itself, so `parts/meta.json` is optional.
> This file is the full reference behind those briefs.

## Step 0 · Every run starts here: continue, never start over

This task runs several times a morning (and the same instructions serve as the recovery run). Each run picks up
exactly where the last one stopped, so an edition always gets finished even if a run is cut short.

1. If `public/editions/<date>.json` exists, stop: it's published.
2. Open `drafts/<date>/status.json` if it exists. It is GitHub's to-do list for today:
   - `state`: `writing` (sections still to write), `fix-parts` or `fix-errors` (fix what it names), `publishing`
     (everything is saved; wait 3 minutes and look again) or `published`.
   - `need`: exactly which files are still missing. **Write only those.** Everything in `done` is already saved:
     don't rewrite or re-research it.
   - `problems` / `errors`: what to fix, naming the card and the field.
3. If there is no `status.json` yet, you are the first run: do everything, from Step 1.
4. **Save as you go, and keep going.** Save each section the moment it's written (Step 4), then go straight on to
   the next item in `need`. Don't stop, wait or check status between sections: waiting uses up the run's time.
   If you run short of time, save what you have: the next run finishes the rest.
5. Only when you've saved everything in `need` (or are about to run out of time), wait 3 minutes and read
   `status.json` once to see whether it published or needs a fix.

## Who does what each morning (every day)

| Time (IST) | Who | What |
|---|---|---|
| 07:37 (backup 08:47) | GitHub Actions | Chooses today's 5 stocks and saves `drafts/<date>/prepared.json`. GitHub's timer can run late, so if the file is missing you start it yourself (Step 1) |
| 09:45 | **You** | Research and write, saving each section to `drafts/<date>/parts/` as soon as it's done, plus `market.json` |
| on each save | GitHub Actions | Updates `drafts/<date>/status.json` (done / still needed). When every part is in, it assembles the draft, fills in every stock number, runs all checks and publishes `public/editions/<date>.json` |
| if a check fails | GitHub Actions | Saves the reasons in `drafts/<date>/errors.txt`, naming the card and field. You fix that part and save it again |
| 10:15, 11:00, 12:30 | **You again** | The same task, re-run: read `status.json` and finish only what's missing (Step 0) |
| ~10:20, 11:05, 12:35 | GitHub watchdog | If it's still not out: starts any missing GitHub step itself, refreshes `status.json`, and emails the owner |
| 18:30 weekdays, Saturday | GitHub Actions | Records closing prices; rebuilds the weekly stock data. Nothing for you to do |

`<date>` is today's date in India, as `YYYY-MM-DD`. If `public/editions/<date>.json` already exists, stop: it is published.
On Sundays publish the other six sections (30 cards), omit Indian Markets entirely, and do not create market.json. GitHub still prepares five stocks from the last verified trading session.

## Step 1 · Read what the code prepared

Open `drafts/<date>/prepared.json`. **If it is missing, start the preparation yourself; do not wait for GitHub's
timer** (it can run hours late):

1. Save `drafts/<date>/request.json` containing exactly `{"date": "<date>"}` to `main`, with the commit message
   `Request Morning Edition data <date>`.
2. GitHub prepares the file within 1–2 minutes. Check for `drafts/<date>/prepared.json` every 2 minutes, for up to
   12 minutes.
3. If it still hasn't appeared, check the latest run of "Morning · prepare data" in the repository's Actions tab and
   report what it says. Do not write stock cards without `prepared.json`.

- `selection.dips`: two symbols near their 52-week low, for stock cards 1 and 2 (`slot: "dip"`).
- `selection.picks`: three quality picks, for stock cards 3 to 5 (`slot: "pick"`).
- `picks`: each stock's data (sector, price, metrics). Use these numbers only.
- `selection.shortfall`: if fewer stocks qualified, fill only those slots with
  `{"slot": "unavailable", "unavailableReason": "<the shortfall reason>"}` and no symbol, price or verdict.
- `recentConcepts`: psychology topics used in the last 60 days. Do not repeat them.
- `trending.items`: **the big-story checklist**, the top headlines on Google News (India edition: Top stories,
  India, World, Business, Technology) when GitHub prepared the file. See Step 1b.

## Step 1b · Don't miss a big story

Readers compare us with what Google shows for "top news India / world / tech". Before choosing stories:

1. Read `trending.items` in `prepared.json`. Each has an `id` (e.g. `world1`), `feed`, `rank` and `title`.
2. Also open news.google.com (India edition) yourself: Top stories, India, World, Business and Technology, plus
   Google's "Top stories" for World in English. Anything big that appeared since GitHub's check belongs in the edition too.
3. Build your 35 cards so the big stories are in them. A tech story (e.g. a famous CEO's return) goes in AI & Tech,
   a business story in India or Markets, and so on.
4. In the draft, add `coverage`: an object that maps **every** `trending` id to the `id` of the card that covers it,
   or to `"skip: <reason>"`. Several ids can map to the same card. Skip only gossip, sports scores, shopping deals,
   film releases or a repeat, and **never skip more than one of each feed's top three**: those are the stories
   people will ask about. GitHub refuses to publish if an id is missing or mapped to a card that doesn't exist.

Never add, drop, swap or reorder stocks. Never invent a number: every figure must come from `prepared.json` or a
page you opened, and you must list that page in the card's `sources`.

## Step 2 · Research and write `draft.json`

Write in the voice of `docs/writing-guide.md`: plain words, start from the ground, explain every hard term, and tell
each story in order (what happened, why, why it matters, what next). Write as if texting a friend, not filing a
report. GitHub refuses report-speak: "prepared data/history", "verified", "respectively", "attribution",
"statistical", "commence", "trajectory", "is not automatic", "does not eliminate", "utilise" and similar. Just give
the figure ("sales grew about 22% a year") and say things the way you would out loud. Copy the exact structure of the latest edition
in `public/editions/`. The draft has:

```json
{
  "date": "<date>",
  "top3": [{"cardId": "<id of a card>", "line": "One plain sentence"}, {...}, {...}],
  "coverage": {"top1": "<card id>", "world1": "<card id>", "tech1": "skip: shopping deals, not news", ...},
  "sections": {
    "india": [5 cards], "world": [5 cards],
    "markets": {"dashboard": <card>, "cards": [4 cards]},
    "investing": [5 stock cards in the order of prepared.json],
    "tech": [5 cards], "psychology": [5 cards], "marketing": [5 cards]
  }
}
```

Every card: `id` (unique, e.g. `"<date>-akvan"`), `rank` (1–5 within its section), `label`, `headline` (12 words or
fewer), `summary`, `why`, `soWhat`, `take`, `watch` (together 80–170 words; psychology cards use the lesson fields below instead), `terms` (array, may be empty), `image`
(`null`; GitHub adds the photo, see below), `photo`, and `sources` (`[{label, url}]`, pages you actually opened).
Also give every card except psychology a `crux`: **the whole story in one plain line** (up to 25 words). It's
shown first, in an "In short" box, so a reader who stops there still knows what happened and why it matters.
Optional: `keyNumber` and `chart` (see the writing guide).

Section extras, as in the latest edition:
- **india**: `beat` in this order: `policy`, `policy`, `business`, `society`, `wildcard`.
- **world**: `beat`: `geopolitics`, `geopolitics`, `economy`, `us-china`, `wildcard`; plus `indiaLink` (one line).
- **markets**: the `dashboard` card explains today's market move; the 4 `cards` cover sectors, a result, IPOs and flows.
  Do not put any number in a markets card that is not in `market.json` or a cited source.
- **investing**: dip cards also need `whyFell` (the real reason the price fell, from news or filings). All five need
  `thesis` (3 good signs), `breakers` (2 red flags), `moat` (one of: Monopoly/duopoly, Network effect, Switching cost,
  Regulated asset, Brand, Cost leadership, None) and `moatWhy`. Do not write the price, fair value, buy-below price or
  verdict: GitHub fills those in from the data.
- **tech**: `tryThis` (one practical thing to try).
- **psychology**: each card is a **short lesson built from first principles**, so a reader learns one idea properly.
  Fields: `concept` (the idea's plain name, e.g. "The planning fallacy"), `study` `{authors, year, published (YYYY-MM-DD),
  sample, era: "classic" | "recent"}` (three classic, two recent), and these, in this order of reading:
  - `summary` (20–70 words): **the everyday puzzle**: a scene or question the reader knows from their own life.
  - `belief` (10–50): **what we usually assume**, the common-sense view the study tests.
  - `experiment` (25–90): **what the researchers did**, told as a scene: who, how many people, what they had to do.
  - `finding` (15–70): **the surprise**, with the actual numbers from the paper in plain words.
  - `why` (25–90): **why our minds do this**, from first principles: the basic reason the brain works this way.
  - `examples` (2–3, up to 35 words each): **where you'll see it** in daily Indian life: home, work, money, family.
  - `soWhat` (10–50): **what it means for you**.
  - `useThisWeek` (8–40): **one small thing to try**.
  - `limits` (8–45): **how sure are we?** who was studied, and what we don't know yet.
  - `take` (5–18): **the one line to remember**.
  The whole lesson is 190–380 words. No `watch` or `example` field. Open the paper and use its real numbers.
- **marketing**: three India campaigns then two Global; `region`, `brand`, `agency`, `objective`, `insight`,
  `channels`, `results` (only published results; otherwise say none were published).

Photos: every news card should show a real photo, and GitHub adds them for you after publishing. It takes the
lead photo of the first news article in the card's `sources` and credits that publisher. So:
- In every India, World, Tech and Marketing card, list **at least one news article** (not only a government
  press release or PDF) among the first three `sources`.
- Add `"photo": "<exact English Wikipedia article title>"` to every card as a fallback picture of the place, person,
  company or thing the story is about (e.g. `"Odisha"`, `"Reserve Bank of India"`, `"Solomon Asch"`). GitHub uses that
  article's main image from Wikimedia Commons when the news site has none.
- Leave `"image": null`. If you supply a photo yourself, use `{"url", "credit", "alt", "sourceUrl"}`, with
  `sourceUrl` also in the card's `sources`.

## Step 3 · Write `market.json` (after 09:45 IST; skip on Sundays)

```json
{
  "date": "<date>",
  "timestamp": "<date>T09:45:00+05:30",
  "session": "open",
  "sources": [{"label": "NSE indices", "url": "https://..."}, ...],
  "series": {
    "Nifty 50": {"level": 25223.35, "url": "https://...", "history": [
      {"date": "2025-12-31", "level": 0}, {"date": "<about a month ago>", "level": 0},
      {"date": "<a week ago>", "level": 0}, {"date": "<previous session>", "level": 0}]},
    "Sensex": {...}, "Bank Nifty": {...}, "Nifty Midcap 150": {...}, "Nifty Smallcap 250": {...},
    "₹/US$": {...}, "Brent": {...}, "Gold (₹/10 g)": {...}, "India 10-year G-sec yield": {...}, "India VIX": {...}
  },
  "flows": {"fii": 0, "dii": 0, "fiiMtd": 0, "diiMtd": 0, "url": "https://...", "asOf": "<YYYY-MM-DD>"},
  "niftyPE": {"now": 0, "median5y": 0, "url": "https://...", "asOf": "<YYYY-MM-DD>"}
}
```

- Every `url` must also appear in `sources`. `history` holds real closing levels on those dates (₹ crore for flows).
- **Nifty 50 and Sensex are required**, with their previous-session close in `history`. For any other series you can't
  verify, write `{"url": "<page you checked>", "unavailableReason": "why"}` instead of a level. For flows or P/E you
  can't verify, set the numbers to `null` and add `"unavailableReason"`.
- If you read the quotes later than 09:45, use the real time and add `"mode": "latest"`. Never label a later quote as
  09:45. After 15:30 use `"session": "after-close"`. On a market holiday use `"session": "closed"`,
  `"lastSession": "<last trading day>"` and `"calendarUrl"` (NSE's holiday list, also in `sources`).

## Step 4 · Save as you go, then check

Save each piece to `main` as soon as it's written, with the commit message `Draft Morning Edition <date>`.
One file per section, in `drafts/<date>/parts/`:

| File | Contents |
|---|---|
| `market.json` (in `drafts/<date>/`, not `parts/`) | Step 3. Save it first. Not on Sundays |
| `parts/india.json`, `parts/world.json`, `parts/investing.json`, `parts/tech.json`, `parts/psychology.json`, `parts/marketing.json` | That section's array of 5 cards, exactly as it would sit under `sections` |
| `parts/markets.json` | `{"dashboard": <card>, "cards": [4 cards]}`. Not on Sundays |
| `parts/meta.json` | `{"date": "<date>", "top3": [...], "coverage": {...}}`, saved last, once you know the Top 3 |

GitHub assembles `draft.json` from the parts by itself once every part is in, then publishes within about 3 minutes.
(Saving one complete `draft.json` in one go still works, but if a run stops halfway that work is lost, so
use parts.)

Then look at `drafts/<date>/status.json` and `drafts/<date>/errors.txt`. If a check failed, fix exactly what it
names **in the part file** (the card id tells you which section) and save that part again. Never weaken the writing
to pass a check, and never edit any file outside `drafts/<date>/`. If `public/editions/<date>.json` has appeared,
you are done. After 10:00 the edition is labelled late automatically; still publish.

Finish with a short message that's easy to read on a phone, like this:

```
✅ Published 24 Nov (or ❌ Not published: <one-line reason>)
Top 3: <headline> · <headline> · <headline>
Stocks: <SYMBOL> Buy · <SYMBOL> Wait · …
Big stories skipped: <none, or which and why>
```

## Explicit current-day refresh

Normal runs reuse an already published edition. For a user-requested comparison or correction today only, write
`drafts/<date>/request.json` with `{date, replacePublished:true, revisionId, requestedAt}`. This triggers fresh
preparation even if today is published. Put the same unique `revisionId` and `replacePublished:true` in the new
draft (in `parts/meta.json` when saving in parts). Save market.json first (except Sunday), then draft.json. The publisher validates before replacing the
current-day file and preserves the previous edition if checks fail. Git history retains the original. Never
use this to change an earlier date or refresh an issue without the user's explicit request.

Financial prose needs `evidence:[{value,url,asOf}]` matching prepared facts or computed market facts. Put any
additional sourced market figures in `market.json.facts` with matching fields. A source link alone does not
satisfy numerical validation.
