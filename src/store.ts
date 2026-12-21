// What you're cooking, saved on this device: for each recipe, the servings you chose and the
// ingredients and steps you've ticked off, kept until you tap Start over.

export interface Cooking {
  serves?: number;
  /** Ingredients ticked off, as "group.item". */
  got: string[];
  /** Steps done, as "group.item". */
  done: string[];
}

const KEY = 'recipes:cooking';

/** Where storage is blocked (some private browsing), ticks last until the app closes. */
let memory: Record<string, Cooking> = {};

function all(): Record<string, Cooking> {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : memory;
  } catch {
    return memory;
  }
}

export const cookingOf = (id: string): Cooking => ({ got: [], done: [], ...(all()[id] as Partial<Cooking> | undefined) });

export function saveCooking(id: string, c: Cooking | null): void {
  const data = { ...all() };
  if (c && (c.got.length || c.done.length || c.serves !== undefined)) data[id] = c;
  else delete data[id];
  memory = data;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage blocked: kept in memory instead.
  }
}

/** The recipes with anything ticked: under way. */
export const underWay = (): string[] => Object.keys(all()).filter((id) => all()[id].got.length || all()[id].done.length);

/** Forgets the copy kept in memory (for tests). */
export function forget(): void {
  memory = {};
}
