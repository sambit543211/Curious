# Morning Edition · fix what the check found

1. Open `drafts/<date>/status.json`. Its `problems` and `errors` name each card id and the field that's wrong.
2. The card id's slug tells you the section; open that part file, `drafts/<date>/parts/<section>.json`.
3. Fix **exactly** what is named, nothing else, and save that part again (commit `Draft Morning Edition <date>`).
   - "coverage: … is missing": a big story on Google isn't in the edition. Add it by replacing your weakest card
     in the right section with a card on it, or if it's gossip, a puzzle, a deal or a repeat, add
     `"<id>": "skip: <short reason>"` to `coverage` in `drafts/<date>/parts/meta.json` (create the file as
     `{"coverage": {...}}` if it doesn't exist). At most one of each feed's top three may be skipped.
   - A word-count or missing-field error: rewrite just that field.
4. Don't weaken the writing to pass a check. Don't wait afterwards: GitHub re-checks on every save.
