# Testing

- `npm test`: Vitest (jsdom) with coverage; lines, branches, functions and statements must
  stay at 95% or more. Covers every recipe file (complete, credited to a bookmarked page, no
  stray HTML), search and tags, scaling amounts, saved ticks and servings, the design rules
  in the stylesheet, and the pages, including keep-screen-on.
- `npm run test:e2e`: Playwright on an iPhone 13 (WebKit) and a Pixel 7 (Chromium), against
  the production build: finding a recipe and cooking from it, no sideways scrolling on any
  recipe page, About and Settings, and (Chromium only, which supports service workers in
  tests) every recipe offline.
- `npm run licenses`: every dependency's license is on the allowed list.
