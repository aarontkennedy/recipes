# Design

Made to be read on a phone propped up on the counter, with messy hands.

- **One clean page per recipe**, top to bottom: title, one-line summary, credit, times,
  how much to make, Keep screen on, ingredients, steps, notes, Start over, then the source again.
- **Big text, big targets**: no font under 18px (`--text-sm`), and everything you tap at
  least 44px high (`--tap`). Ingredients and steps are whole-row tick boxes. A ticked line is
  struck through and faded, so you can see where you are. `src/design.test.ts` checks these.
- **Amounts under each step**: each step repeats the ingredients it uses, scaled, in a
  quieter block under its words, so you never scroll back up to the list mid-step.
- **Scaling** (½× to 4×) multiplies the amount at the start of each ingredient line (ranges,
  "1-1/2" and "2 and 1/2" included) and amounts in its brackets ("about 2 stalks", "15 ml"),
  and writes them back as a cook would (1½, ⅓). Package sizes ("1 (8 ounce) package") and rates
  ("per serving") stay as they are. A hint says to check things like eggs, pan sizes and
  times.
- **Warm palette**: off-white paper (`#f6f3ef`) and terracotta accent (`#b0462c`) by day,
  near-black (`#151110`) with a lighter coral (`#f08b6c`) at night. Appearance follows the
  phone unless set in Settings.
- **No photos**, so there's nothing to load and nothing copied. Works offline after the
  first visit.
- **Plain words**: sentence case, no jargon, steps short enough to read at a glance.
