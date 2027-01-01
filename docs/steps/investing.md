# Morning Edition · Stock Investing

You have one job in this run: write the **Stock Investing** section and save it. Don't read other docs or past editions.
Everything you need is on this page and in `drafts/<date>/prepared.json`. `<date>` is today in India (YYYY-MM-DD).

## 1 · Start from the leads
- Open `drafts/<date>/prepared.json`. The stocks are fixed: `selection` and `picks` (with every number you may use).
- Pick the 5 most important, distinct stories. Open each story's original article (and one more source if you can)
  and write from what you read. Never invent a fact or a number.

## 2 · Write 5 cards
Each card is a JSON object. Shape: copy `docs/steps/examples/investing.json` exactly (field names and order).
The file is a JSON **array of 5 cards**, one per stock in `prepared.json`, **in the order** of `selection.dips`
then `selection.picks`. Never add, drop or swap a stock, and never write the price, fair value, buy-below price or
verdict: GitHub fills those in. If `selection.shortfall` leaves a slot empty, write
`{"slot": "unavailable", "unavailableReason": "<the shortfall reason>"}` for it.
Every card also has:
- `id`: `"<date>-<short-slug>"`, unique. `rank`: 1–5. `label`: e.g. `"Stock Investing"`.
- `headline`: the news in everyday words, **max 12 words**.
- `crux`: the whole story in one line, **max 25 words**.
- `summary` (50–75 words: what happened, from the ground up), `why` (30–50: the backstory), `soWhat` (15–25: why
  the reader should care), `take` (8–15: our view), `watch` (8–15: what happens next). These five together:
  **80–170 words**.
- `terms`: hard words used, `[{"term", "meaning"}]`, each meaning under 10 words (may be `[]`).
- `sources`: `[{"label", "url"}]`, the pages you actually opened. `image`: `null` (GitHub adds the photo).
  `photo`: the exact English Wikipedia title of the place/person/company, as a fallback picture.
- `symbol` and `slot` (`"dip"` for the first two, `"pick"` for the rest), as in `prepared.json`.
- `summary`: what the company does in everyday words, then its growth in plain numbers from `picks[].metrics`.
- `thesis`: 3 good signs. `breakers`: 2 red flags. `moat`: one of Monopoly/duopoly, Network effect, Switching cost,
  Regulated asset, Brand, Cost leadership, None; `moatWhy`: one line.
- Dip cards also need `whyFell`: the real reason the price fell, from news or filings.
- `evidence`: every number you write, as `{"value", "url", "asOf"}` matching `picks[].metricSources`.

## 3 · Voice (GitHub checks these)
- Plain words, short sentences, like explaining to a friend. Explain every hard term.
- Don't write: "amid", "watch whether", "it remains to be seen", "could disrupt", "in a significant move",
  "prepared", "verified", "respectively", "attribution", "statistical", "commence", "trajectory", "utilise".

## 4 · Save, then you're done
Save the JSON to `drafts/<date>/parts/investing.json` on `main`, commit message `Draft Morning Edition <date>`.
Don't wait afterwards. If you still have time, open `drafts/<date>/status.json` and do its `task` next.
