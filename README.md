# Recipes

An offline phone web app for a personal recipe box: recipes saved from around the web, each on
one clean page with no ads. Each page credits and links the original site and author. Search
by any word or filter by tag, scale the servings, tick off ingredients and steps as you cook,
and keep the screen on. Each recipe's notes boil down the author's tips and what readers said
in the comments.

```
npm install
npm run dev        # http://localhost:5173 (also on your phone over Wi-Fi)
npm test           # unit tests with coverage
npm run test:e2e   # iPhone (WebKit) and Android (Chromium) in Playwright
npm run check      # everything CI runs
```

## Adding recipes

1. Add the page to `data/sources.json` (`{ "url", "title" }`).
2. `npm run import -- <id>` reads the page into `data/raw/<id>.json`. The id is the title
   made into a slug. It tries the live page first, then the Internet Archive's copy, and
   pauses between archive requests. `npm run import -- --missing` retries any without a
   recipe. `data/raw/` holds other sites' text word for word, so it is never committed.
3. `node scripts/digest.mjs <id>` prints what was found: details, ingredients, steps, the
   recipe's notes and readers' comments. `node scripts/digest.mjs --list` shows which are
   written up.
4. Write `data/recipes/<id>.json` (the `Recipe` type in `src/recipes.ts`):
   - **ingredients** as published, with only stray HTML cleaned up;
   - **steps** in our own words;
   - **notes**: `author` for the recipe's own tips, `readers` for what commenters agreed on.
     Only say what they actually said, and leave it empty when there's nothing useful;
   - **source** with the site, author, URL, `archive` if it came from the archive, and the date.

The unit tests check every recipe file: required fields, lowercase tags, a source that is in
`data/sources.json`, and no leftover HTML.

See [docs/DESIGN.md](docs/DESIGN.md), [docs/TESTING.md](docs/TESTING.md) and
[docs/LEGAL.md](docs/LEGAL.md).
