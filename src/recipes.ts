// The recipes: one JSON file each in data/recipes/, written from the bookmarked pages
// (scripts/import.mjs). Ingredients are as the original published them; steps and notes are
// in our own words, and every recipe names and links its source.

export interface Group {
  /** "For the topping": only when the recipe is in parts. */
  section?: string;
  items: string[];
}

/**
 * A step, with the ingredients it uses when they're marked: each is its place in the whole
 * ingredient list (from 0), or our own line for part of one ("2 cups water" of 6).
 */
export type Step = string | { text: string; uses: (number | string)[] };

export interface StepGroup {
  section?: string;
  items: Step[];
}

/** A step's words. */
export const stepText = (s: Step) => (typeof s === 'string' ? s : s.text);

/** The ingredient lines a step uses. */
export function stepUses(r: Recipe, s: Step): string[] {
  if (typeof s === 'string') return [];
  const lines = allIngredients(r);
  return s.uses.map((u) => (typeof u === 'number' ? lines[u] : u));
}

/** Every ingredient line, in order, ignoring sections. */
export const allIngredients = (r: Recipe) => r.ingredients.flatMap((g) => g.items);

export interface Recipe {
  id: string;
  title: string;
  /** One line on what it is, in our words. */
  summary: string;
  tags: string[];
  /** Servings, when the recipe says: what scaling is based on. */
  serves?: number;
  /** What it makes, when that says more than servings ("1 loaf", "about 3 pints"). */
  makes?: string;
  /** Minutes. */
  time?: { prep?: number; cook?: number; total?: number };
  ingredients: Group[];
  /** Each step can list the ingredients it uses, shown under it so there's no scrolling back up. */
  steps: StepGroup[];
  notes: {
    /** Tips and swaps from the recipe itself. */
    author: string[];
    /** What readers said in the comments, boiled down. */
    readers: string[];
  };
  source: {
    site: string;
    author?: string;
    url: string;
    /** The Internet Archive's copy, when the page is gone or wasn't readable. */
    archive?: string;
    /** When it was copied, as YYYY-MM-DD. */
    copied: string;
  };
}

const files = import.meta.glob<Recipe>('../data/recipes/*.json', { eager: true, import: 'default' });

export const RECIPES: Recipe[] = Object.values(files).sort((a, b) => a.title.localeCompare(b.title));

export const recipeById = (id: string) => RECIPES.find((r) => r.id === id);

/** Every tag in use, most used first. */
export function allTags(recipes = RECIPES): string[] {
  const count = new Map<string, number>();
  for (const r of recipes) for (const t of r.tags) count.set(t, (count.get(t) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
}

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** Recipes with every word of the search somewhere in them (title, summary, tags, ingredients, site), and every tag chosen. */
export function search(query: string, tags: string[] = [], recipes = RECIPES): Recipe[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return recipes.filter((r) => {
    if (!tags.every((t) => r.tags.includes(t))) return false;
    const text = fold([r.title, r.summary, r.tags.join(' '), r.source.site, ...r.ingredients.flatMap((g) => g.items)].join(' '));
    return words.every((w) => text.includes(w));
  });
}

/** "1 hr 15 min" */
export function minutes(n: number): string {
  const h = Math.floor(n / 60);
  const m = n % 60;
  if (!h) return `${m} min`;
  if (h >= 24 && !m && h % 24 === 0) return h === 24 ? '1 day' : `${h / 24} days`;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}
