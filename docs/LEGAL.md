# Legal

Conservative guidelines, not legal advice.

- **Credit**: every recipe names its site and author (when known) and links the original page,
  at the top and again at the bottom. Where the archive's copy was used, it links that too.
- **What's copied**: only the ingredient lists, as published. A list of ingredients is a
  statement of facts and isn't protected by copyright. Everything else is our own: steps
  rewritten in our own words, and notes that summarize the author's tips and readers'
  comments without quoting them. No photos, headnotes, stories or videos from the originals.
- **Raw imports** (`data/raw/`) hold the originals' text word for word, for writing up only.
  They are gitignored and never published.
- **Bookmarks**: the bookmarks file the list came from also holds unrelated private links.
  Only recipe URLs go into `data/sources.json`. Never commit the bookmarks file.
- **Take-down**: the About page offers to change or remove any recipe on request. Honor that
  promptly.
- **Code**: only our own, plus dependencies with permissive licenses (`npm run licenses`
  checks them; `scripts/check-licenses.mjs` lists the allowed ones). The app ships no
  third-party code at run time other than the service worker Workbox generates (MIT).
- **AI and safety**: the About page says the steps and notes were rewritten with AI and may
  contain mistakes, points to the original, and covers safe cooking temperatures and
  preserving. It also says the app comes without warranty. Keep those notes if the About
  page changes.
- **About page** (`src/about.ts`) must stay in step with `LICENSE` and
  `public/THIRD_PARTY_NOTICES.txt`.
