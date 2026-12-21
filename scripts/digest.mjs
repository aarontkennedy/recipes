// Prints what the import found for some recipes, compactly, to write them up from:
//   node scripts/digest.mjs <id> ...     (or --list to see which have a recipe, and which are written)
import { readFileSync, readdirSync, existsSync } from 'node:fs';

const RAW = new URL('../data/raw/', import.meta.url);
const OUT = new URL('../data/recipes/', import.meta.url);
const args = process.argv.slice(2);

if (args[0] === '--list') {
  for (const f of readdirSync(RAW).sort()) {
    const r = JSON.parse(readFileSync(new URL(f, RAW), 'utf8'));
    const ok = r.recipe?.ingredients?.length ? 'recipe' : 'none  ';
    const done = existsSync(new URL(f, OUT)) ? 'written' : '';
    console.log(`${ok} ${r.from.padEnd(7)} ${r.id} ${done}`);
  }
} else {
  for (const id of args) {
    const r = JSON.parse(readFileSync(new URL(`${id}.json`, RAW), 'utf8'));
    const x = r.recipe ?? {};
    const cut = (s, n) => (s.length > n ? s.slice(0, n) + '…' : s);
    console.log(`=== ${r.id} | ${r.title}`);
    console.log(`url: ${r.url} | from: ${r.from}${r.archive ? ` ${r.archive}` : ''} | fetched ${r.fetched}`);
    console.log(`name: ${x.name} | author: ${(x.author ?? []).join(', ')} | yield: ${(x.yield ?? []).join(' / ')} | prep ${x.prepTime} cook ${x.cookTime} total ${x.totalTime}`);
    console.log(`category: ${(x.category ?? []).join(', ')} | cuisine: ${(x.cuisine ?? []).join(', ')} | keywords: ${x.keywords ?? ''}`);
    if (x.description) console.log(`description: ${cut(x.description, 300)}`);
    console.log('INGREDIENTS:');
    for (const i of x.ingredients ?? []) console.log(`- ${i}`);
    console.log('STEPS:');
    for (const s of x.steps ?? []) console.log(`- ${s.section ? `[${s.section}] ` : ''}${s.text}`);
    if (r.notes?.length) console.log(`NOTES:\n${r.notes.map((n) => `* ${cut(n, 1500)}`).join('\n')}`);
    if (r.comments?.length) console.log(`COMMENTS (${r.comments.length}):\n${r.comments.filter((c, i, a) => a.indexOf(c) === i).slice(0, 30).map((c) => `> ${cut(c, 220)}`).join('\n')}`);
    if (!x.ingredients?.length && r.pageText) console.log(`PAGE TEXT:\n${cut(r.pageText, 6000)}`);
    console.log();
  }
}
