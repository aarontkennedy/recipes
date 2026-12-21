import { describe, expect, it } from 'vitest';
import { RECIPES, allIngredients, allTags, minutes, recipeById, search, stepText, stepUses, type Recipe } from './recipes';
import sources from '../data/sources.json';

const recipe = (over: Partial<Recipe>): Recipe => ({
  id: 'x',
  title: 'X',
  summary: '',
  tags: [],
  ingredients: [],
  steps: [],
  notes: { author: [], readers: [] },
  source: { site: 'Site', url: 'https://example.com/', copied: '2026-12-20' },
  ...over,
});

describe('the recipe files', () => {
  it('are loaded and sorted by title', () => {
    expect(RECIPES.length).toBeGreaterThan(40);
    const titles = RECIPES.map((r) => r.title);
    expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b)));
  });

  it('each have a unique id that works in an address', () => {
    const ids = RECIPES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[\w-]+$/);
  });

  it.each(RECIPES.map((r) => [r.id, r]))('%s is complete and credits its source', (_id, r) => {
    expect(r.title.trim()).not.toBe('');
    // The card shows the site under the title, so the title doesn't repeat it.
    expect(r.title.toLowerCase()).not.toContain(r.source.site.toLowerCase().replace(/^the /, ''));
    expect(r.summary.trim()).not.toBe('');
    expect(r.tags.length).toBeGreaterThan(0);
    for (const t of r.tags) expect(t).toBe(t.toLowerCase());
    expect(r.ingredients.flatMap((g) => g.items).length).toBeGreaterThan(0);
    expect(r.steps.flatMap((g) => g.items).length).toBeGreaterThan(0);
    expect(Array.isArray(r.notes.author) && Array.isArray(r.notes.readers)).toBe(true);
    expect(r.source.site.trim()).not.toBe('');
    expect(r.source.url).toMatch(/^https?:\/\//);
    expect(r.source.copied).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    if (r.serves !== undefined) expect(r.serves).toBeGreaterThan(0);
    for (const v of Object.values(r.time ?? {})) expect(Number.isInteger(v) && v > 0).toBe(true);
  });

  it.each(RECIPES.map((r) => [r.id, r]))('%s shows each ingredient under the steps that use it', (_id, r) => {
    const count = allIngredients(r).length;
    const uses = r.steps.flatMap((g) => g.items).flatMap((s) => (typeof s === 'string' ? [] : s.uses));
    for (const u of uses) {
      if (typeof u === 'number') expect(Number.isInteger(u) && u >= 0 && u < count).toBe(true);
      else expect(u.trim()).not.toBe('');
    }
    // Every ingredient turns up under some step, unless it's split between steps in parts.
    const shown = new Set(uses);
    const split = uses.some((u) => typeof u === 'string');
    for (let i = 0; i < count; i++) if (!split) expect(shown, allIngredients(r)[i]).toContain(i);
  });

  it('come only from the bookmarked pages', () => {
    const urls = new Set(sources.map((s) => s.url));
    for (const r of RECIPES) expect(urls, r.id).toContain(r.source.url);
  });

  it('have no leftover HTML in them', () => {
    const text = JSON.stringify(RECIPES);
    expect(text).not.toMatch(/&(amp|#\d+|#x[\da-f]+|nbsp|quot|lt|gt);|<\/?[a-z]+[ >]/i);
  });
});

describe('finding a recipe', () => {
  it('by id', () => {
    expect(recipeById(RECIPES[0].id)).toBe(RECIPES[0]);
    expect(recipeById('no-such-recipe')).toBeUndefined();
  });

  const list = [
    recipe({ id: 'a', title: 'Venison Stew', tags: ['stew', 'venison'], ingredients: [{ items: ['2 lbs deer meat'] }] }),
    recipe({ id: 'b', title: 'Beef Stew', tags: ['stew', 'beef'], summary: 'Hearty and slow.' }),
    recipe({ id: 'c', title: 'Crème brûlée', tags: ['dessert'], source: { site: 'Paris Kitchen', url: 'https://x/', copied: '2026-12-20' } }),
  ];
  const ids = (rs: Recipe[]) => rs.map((r) => r.id);

  it('matches every word anywhere: title, summary, ingredients, tags or site', () => {
    expect(ids(search('stew', [], list))).toEqual(['a', 'b']);
    expect(ids(search('deer stew', [], list))).toEqual(['a']);
    expect(ids(search('HEARTY', [], list))).toEqual(['b']);
    expect(ids(search('paris', [], list))).toEqual(['c']);
    expect(ids(search('stew dessert', [], list))).toEqual([]);
  });

  it('ignores accents', () => {
    expect(ids(search('creme brulee', [], list))).toEqual(['c']);
  });

  it('shows everything for an empty search', () => {
    expect(ids(search('  ', [], list))).toEqual(['a', 'b', 'c']);
  });

  it('needs every tag chosen', () => {
    expect(ids(search('', ['stew'], list))).toEqual(['a', 'b']);
    expect(ids(search('', ['stew', 'beef'], list))).toEqual(['b']);
  });

  it('lists the tags, most used first, then by name', () => {
    expect(allTags(list)).toEqual(['stew', 'beef', 'dessert', 'venison']);
    expect(allTags()).toContain('soup');
  });
});

describe('steps', () => {
  const r = recipe({
    ingredients: [{ items: ['1 cup flour'] }, { section: 'Glaze', items: ['2 tbsp sugar'] }],
    steps: [{ items: ['Heat the oven.', { text: 'Mix.', uses: [0, 1, '1 tbsp water'] }] }],
  });

  it('give their words and the ingredient lines they use', () => {
    const [plain, mix] = r.steps[0].items;
    expect(stepText(plain)).toBe('Heat the oven.');
    expect(stepUses(r, plain)).toEqual([]);
    expect(stepText(mix)).toBe('Mix.');
    expect(stepUses(r, mix)).toEqual(['1 cup flour', '2 tbsp sugar', '1 tbsp water']);
  });
});

describe('times', () => {
  it.each([
    [5, '5 min'],
    [60, '1 hr'],
    [75, '1 hr 15 min'],
    [1440, '1 day'],
    [4320, '3 days'],
    [1500, '25 hr'],
    [4350, '72 hr 30 min'],
  ])('%d minutes is %s', (n, s) => expect(minutes(n)).toBe(s));
});
