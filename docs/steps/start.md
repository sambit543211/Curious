# Morning Edition · start the day

1. If `public/editions/<date>.json` exists, stop: it's published. `<date>` is today in India (YYYY-MM-DD).
2. If `drafts/<date>/prepared.json` is missing, save `drafts/<date>/request.json` containing exactly
   `{"date": "<date>"}` to `main` (commit message `Request Morning Edition data <date>`). GitHub prepares the stock data
   and the story leads within about a minute.
3. Don't wait for it. Go straight on to `docs/steps/market.md` (on Sundays, to `docs/steps/india.md`).
