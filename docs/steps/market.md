# Morning Edition · market figures (not on Sundays)

One job: save today's market figures to `drafts/<date>/market.json`. Do it after 9:45 AM IST.

Look up each figure on an official or reliable page (NSE, BSE, RBI/FBIL, or a major financial news site) and write:

```json
{"date": "<date>", "timestamp": "<date>T09:45:00+05:30", "session": "open",
 "sources": [{"label": "...", "url": "https://..."}],
 "series": {
   "Nifty 50": {"level": 0, "url": "https://...", "history": [{"date": "<previous trading day>", "level": 0}]},
   "Sensex": {...}, "Bank Nifty": {...}, "Nifty Midcap 150": {...}, "Nifty Smallcap 250": {...},
   "₹/US$": {...}, "Brent": {...}, "Gold (₹/10 g)": {...}, "India 10-year G-sec yield": {...}, "India VIX": {...}},
 "flows": {"fii": 0, "dii": 0, "fiiMtd": 0, "diiMtd": 0, "url": "https://...", "asOf": "<YYYY-MM-DD>"},
 "niftyPE": {"now": 0, "median5y": 0, "url": "https://...", "asOf": "<YYYY-MM-DD>"}}
```

- **Nifty 50 and Sensex are required**, each with the previous trading day's close in `history`. Add history for a
  week ago, a month ago and 31 Dec of last year if you find them quickly; skip them otherwise.
- Anything you can't verify quickly: `{"url": "<page you checked>", "unavailableReason": "why"}` instead of a level
  (flows/P/E: numbers `null` plus `"unavailableReason"`). **Never guess a number.** Every `url` also goes in `sources`.
- Read later than 9:45? Use the real time and add `"mode": "latest"`. Market holiday: `"session": "closed"`,
  `"lastSession": "<last trading day>"`, `"calendarUrl"` (NSE holiday list, also in `sources`).

Save with commit message `Draft Morning Edition <date>`. Don't wait. If you have time, open
`drafts/<date>/status.json` and do its `task` next.
