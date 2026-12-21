// Reads each bookmarked recipe (data/sources.json) from its page, or from the Internet
// Archive's copy when the page is gone or turns scripts away, and saves what it finds to
// data/raw/<id>.json: the recipe as published, the author's notes, and readers' comments.
// The raw files stay on this computer (they're the sites' own words); the app's recipes in
// data/recipes/ are written from them, with the steps and notes in our own words.
//
//   node scripts/import.mjs            every recipe not imported yet
//   node scripts/import.mjs <id> ...   just these, again
//   node scripts/import.mjs --missing  again, those without a recipe yet
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const ROOT = new URL('../data/', import.meta.url);
const RAW = new URL('raw/', ROOT);
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';

export const slug = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const clean = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const asArray = (x) => (x === undefined || x === null ? [] : Array.isArray(x) ? x : [x]);

/** Every object in a page's JSON-LD blocks, including those inside @graph. */
function jsonLd(doc) {
  const out = [];
  const walk = (x) => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (x && typeof x === 'object') {
      out.push(x);
      if (x['@graph']) walk(x['@graph']);
    }
  };
  for (const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      walk(JSON.parse(s.textContent));
    } catch {
      // A broken block: skip it.
    }
  }
  return out;
}

const isRecipe = (x) => asArray(x['@type']).includes('Recipe');

/** The steps as published: plain strings, grouped into sections where the page has them. */
function instructions(x) {
  const out = [];
  const add = (step, section) => {
    if (typeof step === 'string') return out.push({ section, text: clean(new JSDOM(step).window.document.body.textContent) });
    if (!step || typeof step !== 'object') return;
    if (asArray(step['@type']).includes('HowToSection')) return asArray(step.itemListElement).forEach((s) => add(s, clean(step.name)));
    const text = clean(step.text ?? step.name);
    if (text) out.push({ section, text });
  };
  asArray(x).forEach((s) => add(s, undefined));
  return out;
}

function fromJsonLd(r) {
  const author = asArray(r.author).map((a) => (typeof a === 'string' ? a : a?.name)).filter(Boolean);
  const reviews = [...asArray(r.review), ...asArray(r.comment)].map((c) => clean(c.reviewBody ?? c.text ?? c.description)).filter(Boolean);
  return {
    name: clean(r.name),
    author,
    description: clean(r.description),
    yield: asArray(r.recipeYield).map(String),
    prepTime: r.prepTime,
    cookTime: r.cookTime,
    totalTime: r.totalTime,
    category: asArray(r.recipeCategory),
    cuisine: asArray(r.recipeCuisine),
    keywords: r.keywords,
    ingredients: asArray(r.recipeIngredient ?? r.ingredients).map(clean).filter(Boolean),
    steps: instructions(r.recipeInstructions),
    reviews,
  };
}

/** Older pages mark the recipe up with microdata instead. */
function fromMicrodata(doc) {
  const root = doc.querySelector('[itemtype*="schema.org/Recipe" i]');
  if (!root) return null;
  const text = (sel) => [...root.querySelectorAll(sel)].map((e) => clean(e.textContent)).filter(Boolean);
  const ingredients = text('[itemprop="recipeIngredient"], [itemprop="ingredients"]');
  const steps = [...root.querySelectorAll('[itemprop="recipeInstructions"]')].flatMap((e) => {
    const items = [...e.querySelectorAll('li, p')].map((x) => clean(x.textContent)).filter(Boolean);
    return (items.length ? items : [clean(e.textContent)]).map((t) => ({ text: t }));
  });
  if (!ingredients.length) return null;
  return { name: text('[itemprop="name"]')[0] ?? '', author: text('[itemprop="author"]').slice(0, 1), ingredients, steps, yield: text('[itemprop="recipeYield"]'), reviews: [] };
}

const NOTES = [
  '.wprm-recipe-notes',
  '.tasty-recipes-notes',
  '.tasty-recipe-notes',
  '.mv-create-notes',
  '.recipe-notes',
  '.ERSNotes',
  '.wpurp-recipe-notes',
  '.recipe-callout',
  '.mntl-sc-block-callout',
];
const COMMENTS = [
  '.comment-content',
  '.comment-text',
  '[itemprop="commentText"]',
  '.comment-body > p',
  '.wprm-comment-content',
  '.ReviewText',
  '.feedback__text',
];

function scrape(html) {
  const doc = new JSDOM(html).window.document;
  const ld = jsonLd(doc).find(isRecipe);
  const recipe = ld ? fromJsonLd(ld) : fromMicrodata(doc);
  const notes = [...new Set(NOTES.flatMap((sel) => [...doc.querySelectorAll(sel)].map((e) => clean(e.textContent))).filter(Boolean))];
  const comments = [...new Set(COMMENTS.flatMap((sel) => [...doc.querySelectorAll(sel)].map((e) => clean(e.textContent))).filter((t) => t.length > 20))];
  doc.querySelectorAll('script, style, noscript, nav, header, footer, aside, form, iframe').forEach((e) => e.remove());
  const main = doc.querySelector('article, main, .entry-content, #content') ?? doc.body;
  return {
    recipe,
    notes,
    comments: [...new Set([...comments, ...(recipe?.reviews ?? [])])].slice(0, 80),
    // Without a recipe block, the page's text, to write the recipe from by hand.
    pageText: recipe?.ingredients.length ? undefined : clean(main?.textContent).slice(0, 30000),
  };
}

const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function get(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(40_000) });
  return { status: res.status, url: res.url, html: res.status === 200 ? await res.text() : '' };
}

/** The Internet Archive asks for requests to be spaced out: a pause before each, and a longer wait when it says it's busy. */
async function fromArchive(url, json = false) {
  for (const wait of [30_000, 60_000, 120_000, 240_000]) {
    await sleep(6_000);
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60_000) });
    if (res.status !== 429 && res.status !== 503) return { status: res.status, html: json ? '' : await res.text(), json: json && res.ok ? await res.json() : null };
    console.log(`  archive busy (${res.status}), waiting ${wait / 1000} s`);
    await sleep(wait);
  }
  return { status: 429, html: '', json: null };
}

/** The Internet Archive's copy closest to now, as the page was (without the archive's toolbar). */
async function archived(url) {
  const found = await fromArchive(`https://archive.org/wayback/available?url=${encodeURIComponent(url)}`, true);
  const snap = found.json?.archived_snapshots?.closest;
  if (!snap?.available) return null;
  const raw = snap.url.replace(/\/web\/(\d+)\//, '/web/$1id_/').replace(/^http:/, 'https:');
  const page = await fromArchive(raw);
  return { ...page, archive: snap.url.replace(/^http:/, 'https:'), date: `${snap.timestamp.slice(0, 4)}-${snap.timestamp.slice(4, 6)}-${snap.timestamp.slice(6, 8)}` };
}

const found = (s) => !!s?.recipe?.ingredients.length;

async function importOne(src) {
  const id = slug(src.title);
  const out = { id, title: src.title, url: src.url, fetched: new Date().toISOString().slice(0, 10) };
  let live = null;
  try {
    const page = await get(src.url);
    out.status = page.status;
    if (page.html) live = scrape(page.html);
  } catch (e) {
    out.status = String(e.cause?.code ?? e.name);
  }
  if (found(live)) return { ...out, from: 'live', ...live };
  try {
    const page = await archived(src.url);
    if (page?.html) {
      const old = scrape(page.html);
      if (found(old) || !live) return { ...out, from: 'archive', archive: page.archive, archiveDate: page.date, ...old };
    }
  } catch (e) {
    out.archiveError = String(e.cause?.code ?? e.message);
  }
  return { ...out, from: live ? 'live' : 'none', ...(live ?? {}) };
}

async function main() {
  const sources = JSON.parse(readFileSync(new URL('sources.json', ROOT), 'utf8'));
  const args = process.argv.slice(2);
  const missing = args.includes('--missing');
  const only = args.filter((a) => !a.startsWith('--'));
  mkdirSync(RAW, { recursive: true });
  for (const src of sources) {
    const id = slug(src.title);
    const file = new URL(`${id}.json`, RAW);
    const have = existsSync(file) && found(JSON.parse(readFileSync(file, 'utf8')));
    if (only.length ? !only.includes(id) : missing ? have : existsSync(file)) continue;
    const r = await importOne(src);
    writeFileSync(file, JSON.stringify(r, null, 2) + '\n');
    const what = found(r) ? `${r.recipe.ingredients.length} ingredients, ${r.recipe.steps.length} steps` : 'NO RECIPE';
    console.log(`${r.from.padEnd(7)} ${String(r.status).padEnd(4)} ${id}: ${what}, ${r.notes?.length ?? 0} notes, ${r.comments?.length ?? 0} comments`);
    await sleep(800);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
