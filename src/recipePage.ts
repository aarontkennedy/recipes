// A recipe's page: where it's from, how long it takes, how much to make (½× to 4×), ingredients and
// steps to tick off as you go (each with the amounts it uses under it), and the notes. Keep screen on holds off the phone's sleep while
// you cook (where the browser allows it).
import { minutes, stepText, stepUses, type Recipe, type Step } from './recipes';
import { cookingOf, saveCooking, type Cooking } from './store';
import { formatAmount, scaleLine } from './scale';
import { CHEVRON, esc } from './html';

interface Lock {
  release(): Promise<void>;
}

/** Half, the original, and multiples: what scaling offers. */
const SCALES: [number, string][] = [
  [0.5, '½×'],
  [1, '1×'],
  [2, '2×'],
  [3, '3×'],
  [4, '4×'],
];

const wakeLock = () => (navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<Lock> } }).wakeLock;

/** "December 20, 2026" from "2026-12-20". */
const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

export class RecipePage {
  private lock: Lock | null = null;
  private wantLock = false;
  private cooking: Cooking;

  constructor(
    private readonly root: HTMLElement,
    private readonly recipe: Recipe,
  ) {
    this.cooking = cookingOf(recipe.id);
    root.innerHTML = this.html();
    this.refresh();
    root.addEventListener('change', this.onChange);
    root.addEventListener('click', this.onClick);
    document.addEventListener('visibilitychange', this.onVisible);
  }

  destroy(): void {
    this.root.removeEventListener('change', this.onChange);
    this.root.removeEventListener('click', this.onClick);
    document.removeEventListener('visibilitychange', this.onVisible);
    this.wantLock = false;
    void this.lock?.release();
    this.lock = null;
  }

  private get factor(): number {
    return this.cooking.scale ?? 1;
  }

  private list<T>(groups: { section?: string; items: T[] }[], kind: 'got' | 'done', item: (it: T, n: number) => string): string {
    let n = 0;
    return groups
      .map(
        (g, gi) => `${g.section ? `<h3>${esc(g.section)}</h3>` : ''}<ul class="${kind === 'got' ? 'checks' : 'steps'}">${g.items
          .map((text, i) => `<li><label class="${kind === 'got' ? 'check' : 'step'}"><input type="checkbox" data-${kind}="${gi}.${i}">${item(text, ++n)}</label></li>`)
          .join('')}</ul>`,
      )
      .join('');
  }

  private html(): string {
    const r = this.recipe;
    const by = r.source.author ? `, by ${esc(r.source.author)}` : '';
    const archive = r.source.archive
      ? ` The original page is gone or unreadable, so this came from the <a href="${esc(r.source.archive)}">Internet Archive’s copy</a>.`
      : '';
    const facts = [
      r.time?.prep ? `Prep ${minutes(r.time.prep)}` : '',
      r.time?.cook ? `Cook ${minutes(r.time.cook)}` : '',
      r.time?.total ? `Total ${minutes(r.time.total)}` : '',
      r.makes ? `Makes ${r.makes}` : '',
    ].filter(Boolean);
    if (r.serves) facts.push('');
    const scale = `<div class="field"><span class="field-label" id="scale-label">Make</span>
  <div class="segmented" role="group" aria-labelledby="scale-label">${SCALES.map(
    ([n, label]) => `<button type="button" data-scale="${n}" aria-pressed="false" aria-label="${n === 1 ? 'The original amount' : `${label} the recipe`}">${label}</button>`,
  ).join('')}</div></div>
  <p class="hint" data-scaled hidden>Check anything that doesn’t scale simply, like eggs, pan sizes and cooking times.</p>`;
    const notes = [
      r.notes.author.length ? `<h3>From the recipe</h3><ul class="notes">${r.notes.author.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : '',
      r.notes.readers.length ? `<h3>From readers’ comments</h3><ul class="notes">${r.notes.readers.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : '',
    ].join('');
    return `<header class="topbar"><a class="back" href="#/">${CHEVRON}<span>Recipes</span></a></header>
<main class="page recipe">
  <h1>${esc(r.title)}</h1>
  <p class="summary">${esc(r.summary)}</p>
  <p class="credit">From <a href="${esc(r.source.url)}">${esc(r.source.site)}</a>${by}.${archive}</p>
  ${facts.length ? `<p class="facts">${facts.map((f) => (f ? `<span>${esc(f)}</span>` : '<span data-serves></span>')).join('')}</p>` : ''}
  ${scale}
  ${wakeLock() ? '<button type="button" class="btn secondary wide" data-wake aria-pressed="false">Keep screen on</button>' : ''}
  <section><h2>Ingredients</h2><div data-ingredients></div></section>
  <section><h2>Steps</h2>${this.list(r.steps, 'done', (step: Step, n) => `<span class="n">${n}</span><span class="step-body"><span>${esc(stepText(step))}</span>${stepUses(r, step).length ? `<span class="uses" data-uses="${n - 1}"></span>` : ''}</span>`)}</section>
  ${notes ? `<section><h2>Notes</h2>${notes}</section>` : ''}
  <button type="button" class="btn secondary wide" data-reset hidden>Start over</button>
  <footer class="source">
    <p>Original recipe: <a href="${esc(r.source.url)}">${esc(r.source.url)}</a></p>
    <p>Copied ${esc(longDate(r.source.copied))}. Ingredients are as published there; the steps and notes are rewritten in this app’s own words.</p>
  </footer>
</main>`;
  }

  /** Redraws what changes: the scaled ingredients, the ticks, and Start over. */
  private refresh(): void {
    const r = this.recipe;
    const factor = this.factor;
    this.root.querySelector('[data-ingredients]')!.innerHTML = this.list(r.ingredients, 'got', (text: string) => `<span>${esc(scaleLine(text, factor))}</span>`);
    const steps = r.steps.flatMap((g) => g.items);
    this.root.querySelectorAll<HTMLElement>('[data-uses]').forEach((el) => {
      el.innerHTML = stepUses(r, steps[Number(el.dataset.uses)]).map((line) => `<span class="use">${esc(scaleLine(line, factor))}</span>`).join('');
    });
    this.root.querySelectorAll<HTMLInputElement>('[data-got]').forEach((b) => (b.checked = this.cooking.got.includes(b.dataset.got!)));
    this.root.querySelectorAll<HTMLInputElement>('[data-done]').forEach((b) => (b.checked = this.cooking.done.includes(b.dataset.done!)));
    this.root.querySelectorAll<HTMLButtonElement>('[data-scale]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.scale) === factor)));
    this.root.querySelector<HTMLElement>('[data-scaled]')!.hidden = factor === 1;
    const serves = this.root.querySelector('[data-serves]');
    if (serves) serves.textContent = `Serves ${formatAmount(r.serves! * factor)}`;
    this.root.querySelector<HTMLElement>('[data-reset]')!.hidden = !this.cooking.got.length && !this.cooking.done.length && factor === 1;
  }

  private save(): void {
    saveCooking(this.recipe.id, this.cooking);
    this.refresh();
  }

  private readonly onChange = (ev: Event): void => {
    const box = ev.target as HTMLInputElement;
    const kind = box.dataset.got !== undefined ? 'got' : box.dataset.done !== undefined ? 'done' : null;
    if (!kind) return;
    const key = box.dataset[kind]!;
    const set = new Set(this.cooking[kind]);
    if (box.checked) set.add(key);
    else set.delete(key);
    this.cooking[kind] = [...set];
    this.save();
  };

  private readonly onClick = (ev: Event): void => {
    const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (b.dataset.scale) {
      const n = Number(b.dataset.scale);
      this.cooking.scale = n === 1 ? undefined : n;
      this.save();
    } else if (b.dataset.reset !== undefined) {
      this.cooking = { got: [], done: [] };
      this.save();
      this.root.querySelector<HTMLElement>('h1')!.scrollIntoView();
    } else if (b.dataset.wake !== undefined) {
      void this.toggleWake(b);
    }
  };

  private async toggleWake(b: HTMLButtonElement): Promise<void> {
    this.wantLock = !this.wantLock;
    b.setAttribute('aria-pressed', String(this.wantLock));
    b.textContent = this.wantLock ? 'Screen stays on' : 'Keep screen on';
    if (this.wantLock) await this.takeLock();
    else {
      await this.lock?.release();
      this.lock = null;
    }
  }

  private async takeLock(): Promise<void> {
    try {
      this.lock = await wakeLock()!.request('screen');
    } catch {
      // Refused (low battery, or the page isn't showing): the screen sleeps as usual.
    }
  }

  /** The phone drops the lock when the app is hidden; take it again on coming back. */
  private readonly onVisible = (): void => {
    if (this.wantLock && document.visibilityState === 'visible') void this.takeLock();
  };
}
