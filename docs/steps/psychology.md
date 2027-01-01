# Morning Edition · Psychology

You have one job in this run: write the **Psychology** section and save it. Don't read other docs or past editions.
Everything you need is on this page and in `drafts/<date>/prepared.json`. `<date>` is today in India (YYYY-MM-DD).

## 1 · Start from the leads
- Open `drafts/<date>/prepared.json`. Use `leads.psychology` for recent studies (open the study itself); classic studies you can pick yourself.
- Pick the 5 most important, distinct stories. Open each story's original article (and one more source if you can)
  and write from what you read. Never invent a fact or a number.

## 2 · Write 5 cards
Each card is a JSON object. Shape: copy `docs/steps/examples/psychology.json` exactly (field names and order).
The file is a JSON **array of 5 cards**. Each is a **short lesson from first principles**: 3 classic studies and 2 recent
ones (published in the last two years). Don't reuse any concept in `prepared.json` → `recentConcepts`.
Every card also has:
- `id`: `"<date>-<short-slug>"`, unique. `rank`: 1–5. `label`: e.g. `"Psychology"`.
- `headline`: the news in everyday words, **max 12 words**.
- `crux`: the whole story in one line, **max 25 words**.
- `summary` (50–75 words: what happened, from the ground up), `why` (30–50: the backstory), `soWhat` (15–25: why
  the reader should care), `take` (8–15: our view), `watch` (8–15: what happens next). These five together:
  **80–170 words**.
- `terms`: hard words used, `[{"term", "meaning"}]`, each meaning under 10 words (may be `[]`).
- `sources`: `[{"label", "url"}]`, the pages you actually opened. `image`: `null` (GitHub adds the photo).
  `photo`: the exact English Wikipedia title of the place/person/company, as a fallback picture.
Psychology cards have **no `crux` or `watch`**. Instead, in this order (word limits in brackets):
- `concept` (the idea's plain name), `study` `{authors, year, published (YYYY-MM-DD), sample (people), era: "classic"|"recent"}`
- `summary` (20–70): the everyday puzzle · `belief` (10–50): what we usually assume · `experiment` (25–90): what the
  researchers did · `finding` (15–70): the surprise, with the paper's numbers · `why` (25–90): why our minds do this ·
  `examples`: 2–3 everyday Indian examples (max 35 words each) · `soWhat` (10–50) · `useThisWeek` (8–40) ·
  `limits` (8–45): how sure we are · `take` (5–18): one line to remember. All together 190–380 words.

## 3 · Voice (GitHub checks these)
- Plain words, short sentences, like explaining to a friend. Explain every hard term.
- Don't write: "amid", "watch whether", "it remains to be seen", "could disrupt", "in a significant move",
  "prepared", "verified", "respectively", "attribution", "statistical", "commence", "trajectory", "utilise".

## 4 · Save, then you're done
Save the JSON to `drafts/<date>/parts/psychology.json` on `main`, commit message `Draft Morning Edition <date>`.
Don't wait afterwards. If you still have time, open `drafts/<date>/status.json` and do its `task` next.
