# Morning Edition · Indian Markets

You have one job in this run: write the **Indian Markets** section and save it. Don't read other docs or past editions.
Everything you need is on this page and in `drafts/<date>/prepared.json`. `<date>` is today in India (YYYY-MM-DD).

## 1 · Start from the leads
- Open `drafts/<date>/prepared.json`. Use `leads.markets` and the `trending.items` with feed "Business". `market.json` must already be saved.
- Pick the 5 most important, distinct stories. Open each story's original article (and one more source if you can)
  and write from what you read. Never invent a fact or a number.

## 2 · Write 5 cards
Each card is a JSON object. Shape: copy `docs/steps/examples/markets.json` exactly (field names and order).
The file is `{"dashboard": <card>, "cards": [4 cards]}`. The dashboard card explains today's market move; the 4
cards cover sectors, a company result, IPOs and flows. **Use only numbers from `drafts/<date>/market.json` or a page
you cite**, and list each figure in the card's `evidence` as `{"value", "url", "asOf"}` (see the example).
Every card also has:
- `id`: `"<date>-<short-slug>"`, unique. `rank`: 1–5. `label`: e.g. `"Indian Markets"`.
- `headline`: the news in everyday words, **max 12 words**.
- `crux`: the whole story in one line, **max 25 words**.
- `summary` (50–75 words: what happened, from the ground up), `why` (30–50: the backstory), `soWhat` (15–25: why
  the reader should care), `take` (8–15: our view), `watch` (8–15: what happens next). These five together:
  **80–170 words**.
- `terms`: hard words used, `[{"term", "meaning"}]`, each meaning under 10 words (may be `[]`).
- `sources`: `[{"label", "url"}]`, the pages you actually opened. `image`: `null` (GitHub adds the photo).
  `photo`: the exact English Wikipedia title of the place/person/company, as a fallback picture.

## 3 · Voice (GitHub checks these)
- Plain words, short sentences, like explaining to a friend. Explain every hard term.
- Don't write: "amid", "watch whether", "it remains to be seen", "could disrupt", "in a significant move",
  "prepared", "verified", "respectively", "attribution", "statistical", "commence", "trajectory", "utilise".

## 4 · Save, then you're done
Save the JSON to `drafts/<date>/parts/markets.json` on `main`, commit message `Draft Morning Edition <date>`.
Don't wait afterwards. If you still have time, open `drafts/<date>/status.json` and do its `task` next.
