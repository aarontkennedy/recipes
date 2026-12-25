import { describe, expect, it, vi } from 'vitest';
import { startApp } from './app';
import { RECIPES, allTags } from './recipes';
import { saveCooking } from './store';
import { getAppearance } from './theme';

function start(hash = '') {
  history.replaceState(null, '', `/recipes/${hash}`);
  const root = document.createElement('div');
  document.body.append(root);
  const stop = startApp(root);
  return { root, stop };
}

const go = (hash: string) => {
  location.hash = hash;
  window.dispatchEvent(new HashChangeEvent('hashchange'));
};

const cards = (root: HTMLElement) => [...root.querySelectorAll('[data-results] .card-title')].map((e) => e.textContent);
const count = (root: HTMLElement) => root.querySelector('[data-count]')!.textContent;

function type(root: HTMLElement, text: string) {
  const input = root.querySelector<HTMLInputElement>('[data-search]')!;
  input.value = text;
  input.dispatchEvent(new Event('input'));
}

const tag = (root: HTMLElement, name: string) => root.querySelector<HTMLButtonElement>(`[data-tag="${name}"]`)!;

describe('the recipe list', () => {
  it('lists every recipe, with its time and source', () => {
    const { root, stop } = start();
    expect(document.title).toBe('Recipes');
    expect(cards(root)).toHaveLength(RECIPES.length);
    expect(count(root)).toBe(`${RECIPES.length} recipes`);
    const stew = root.querySelector<HTMLAnchorElement>('[href="#/r/green-chile-stew"]')!;
    expect(stew.querySelector('.card-meta')!.textContent).toBe('1 hr 15 min · Barefeet in the Kitchen');
    expect(root.querySelector('.cooking')).toBeNull();
    stop();
  });

  it('searches as you type, and says when nothing matches', () => {
    const { root, stop } = start();
    type(root, 'venison stew');
    expect(cards(root)).toEqual(expect.arrayContaining(['Slow Cooker Venison Stew', 'Two-Day Venison Stew']));
    expect(count(root)).toMatch(new RegExp(`^\\d of ${RECIPES.length} recipes$`));
    type(root, 'zzzz');
    expect(cards(root)).toEqual([]);
    expect(count(root)).toBe('No recipes match. Try fewer words or tags.');
    type(root, '');
    stop();
  });

  it('narrows by tags, shows more tags on request, and keeps the choice after opening a recipe', () => {
    const { root, stop } = start();
    const tags = allTags();
    expect(root.querySelectorAll('[data-tag]')).toHaveLength(10);
    root.querySelector<HTMLButtonElement>('[data-more]')!.click();
    expect(root.querySelectorAll('[data-tag]')).toHaveLength(tags.length);
    expect(document.activeElement).toBe(root.querySelector('[data-more]'));
    expect(root.querySelector('[data-more]')!.textContent).toBe('Fewer tags');

    const rare = tags[tags.length - 1];
    const common = tags[0];
    tag(root, rare).click();
    expect(tag(root, rare).getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(tag(root, rare));
    root.querySelector<HTMLButtonElement>('[data-more]')!.click();
    // A chosen tag stays in view when the rest are hidden.
    expect(tag(root, rare)).not.toBeNull();
    tag(root, common).click();
    const both = RECIPES.filter((r) => r.tags.includes(rare) && r.tags.includes(common));
    expect(cards(root)).toHaveLength(both.length);

    go('#/r/venison-chili');
    expect(root.querySelector('h1')!.textContent).toBe('Award-Winning Venison Chili');
    go('#/');
    expect(tag(root, common).getAttribute('aria-pressed')).toBe('true');
    tag(root, common).click();
    tag(root, rare).click();
    expect(cards(root)).toHaveLength(RECIPES.length);
    root.querySelector('[data-tags]')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    stop();
  });

  it('puts recipes you’re part way through at the top', () => {
    saveCooking('pumpkin-bread', { got: ['0.0'], done: [] });
    saveCooking('no-longer-here', { got: ['0.0'], done: [] });
    const { root, stop } = start();
    const cooking = [...root.querySelectorAll('.cooking .card-title')].map((e) => e.textContent);
    expect(cooking).toEqual(['Pumpkin Bread']);
    stop();
  });

  it('shares with the share sheet, or offers text and email links', async () => {
    const { root, stop } = start();
    const button = root.querySelector<HTMLButtonElement>('[data-share]')!;
    const menu = root.querySelector<HTMLElement>('[data-share-menu]')!;
    button.click();
    await vi.waitFor(() => expect(menu.hidden).toBe(false));
    expect(button.getAttribute('aria-expanded')).toBe('true');

    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'share', { value: share, configurable: true });
    button.click();
    await vi.waitFor(() => expect(share).toHaveBeenCalled());
    expect(menu.hidden).toBe(false);
    Reflect.deleteProperty(navigator, 'share');
    stop();
  });
});

describe('the other pages', () => {
  it('opens a recipe by its address, and goes back to the list for an unknown one', () => {
    const { root, stop } = start('#/r/pumpkin-bread');
    expect(document.title).toBe('Pumpkin Bread - Recipes');
    expect(root.querySelector('.back')!.getAttribute('href')).toBe('#/');
    go('#/r/nothing-here');
    expect(document.title).toBe('Recipes');
    expect(root.querySelector('[data-search]')).not.toBeNull();
    stop();
  });

  it('shows About', () => {
    const { root, stop } = start('#/about');
    expect(document.title).toBe('About - Recipes');
    expect(root.querySelector('h1')!.textContent).toBe('About');
    expect(root.querySelector('.about h2')!.textContent).toBe('Where the recipes come from');
    stop();
  });

  it('changes the appearance in Settings', () => {
    const { root, stop } = start('#/settings');
    expect(document.title).toBe('Settings - Recipes');
    const dark = root.querySelector<HTMLButtonElement>('[data-appearance="dark"]')!;
    expect(root.querySelector('[data-appearance="auto"]')!.getAttribute('aria-pressed')).toBe('true');
    dark.click();
    expect(getAppearance()).toBe('dark');
    expect(dark.getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('[data-appearance="auto"]')!.getAttribute('aria-pressed')).toBe('false');
    stop();
  });

  it('stops following the address once stopped', () => {
    const { root, stop } = start('#/r/pumpkin-bread');
    stop();
    go('#/about');
    expect(root.querySelector('h1')!.textContent).toBe('Pumpkin Bread');
  });
});
