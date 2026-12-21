import { describe, expect, it, vi } from 'vitest';
import { RecipePage } from './recipePage';
import { recipeById, type Recipe } from './recipes';
import { cookingOf, saveCooking } from './store';

const stew = recipeById('green-chile-stew')!;

const plain: Recipe = {
  id: 'plain',
  title: 'Plain <Toast>',
  summary: 'Toast.',
  tags: ['breakfast'],
  ingredients: [{ items: ['1 slice bread'] }],
  steps: [{ items: ['Toast it.'] }],
  notes: { author: [], readers: [] },
  source: { site: 'Old Site', url: 'https://old.example/toast', archive: 'https://web.archive.org/web/2019/https://old.example/toast', copied: '2026-12-20' },
};

function open(recipe = stew) {
  const root = document.createElement('div');
  document.body.append(root);
  const page = new RecipePage(root, recipe);
  return { root, page };
}

const tick = (root: HTMLElement, sel: string) => {
  const box = root.querySelector<HTMLInputElement>(sel)!;
  box.click();
  return box;
};

const ingredients = (root: HTMLElement) => [...root.querySelectorAll('[data-got]')].map((b) => b.closest('label')!.textContent);

function fakeWakeLock() {
  const release = vi.fn().mockResolvedValue(undefined);
  const request = vi.fn().mockResolvedValue({ release });
  Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true });
  return { request, release };
}

describe('a recipe page', () => {
  it('credits the source and shows the facts, ingredients, numbered steps and notes', () => {
    const { root } = open();
    expect(root.querySelector('h1')!.textContent).toBe('Green Chile Stew');
    const credit = root.querySelector('.credit a') as HTMLAnchorElement;
    expect(credit.textContent).toBe('Barefeet in the Kitchen');
    expect(credit.href).toBe(stew.source.url);
    expect(root.querySelector('.facts')!.textContent).toBe('Prep 15 minCook 1 hrTotal 1 hr 15 min');
    expect(root.querySelectorAll('[data-got]')).toHaveLength(13);
    expect(root.querySelectorAll('[data-done]')).toHaveLength(6);
    expect(root.querySelector('[data-done="1.0"]')!.closest('label')!.querySelector('.n')!.textContent).toBe('6');
    expect([...root.querySelectorAll('h3')].map((h) => h.textContent)).toEqual(['Slow cooker', 'From the recipe', 'From readers’ comments']);
    expect(root.querySelector('.source')!.textContent).toContain('Copied December 20, 2026');
    expect(root.querySelector<HTMLElement>('[data-reset]')!.hidden).toBe(true);
  });

  it('notes when it came from the Internet Archive, and leaves out what the recipe doesn’t have', () => {
    const { root } = open(plain);
    expect(root.querySelector('h1')!.textContent).toBe('Plain <Toast>');
    expect(root.querySelector('.credit')!.textContent).toContain('Internet Archive’s copy');
    expect(root.querySelector<HTMLAnchorElement>('.credit a:last-child')!.href).toBe(plain.source.archive);
    expect(root.querySelector('.facts')).toBeNull();
    expect(root.querySelector('[data-serves]')).toBeNull();
    expect(root.textContent).not.toContain('Notes');
  });

  it('names the author when there is one', () => {
    const { root } = open({ ...plain, source: { ...plain.source, author: 'Ann', archive: undefined } });
    expect(root.querySelector('.credit')!.textContent).toBe('From Old Site, by Ann.');
  });

  it('ticks off ingredients and steps, and keeps them until Start over', () => {
    const { root, page } = open();
    tick(root, '[data-got="0.0"]');
    tick(root, '[data-done="0.1"]');
    expect(cookingOf(stew.id)).toEqual({ got: ['0.0'], done: ['0.1'] });
    expect(root.querySelector<HTMLElement>('[data-reset]')!.hidden).toBe(false);
    tick(root, '[data-got="0.0"]');
    expect(cookingOf(stew.id).got).toEqual([]);
    tick(root, '[data-got="0.2"]');
    page.destroy();

    const again = open();
    expect(again.root.querySelector<HTMLInputElement>('[data-got="0.2"]')!.checked).toBe(true);
    expect(again.root.querySelector<HTMLInputElement>('[data-done="0.1"]')!.checked).toBe(true);
    const scroll = vi.fn();
    Element.prototype.scrollIntoView = scroll;
    again.root.querySelector<HTMLButtonElement>('[data-reset]')!.click();
    expect(cookingOf(stew.id)).toEqual({ got: [], done: [] });
    expect(again.root.querySelector<HTMLInputElement>('[data-got="0.2"]')!.checked).toBe(false);
    expect(scroll).toHaveBeenCalled();
  });

  it('ignores changes to anything but the tick boxes', () => {
    const { root } = open();
    root.querySelector('h1')!.dispatchEvent(new Event('change', { bubbles: true }));
    root.querySelector('h1')!.click();
    expect(cookingOf(stew.id)).toEqual({ got: [], done: [] });
  });

  it('scales the amounts with the servings, and remembers them', () => {
    const { root } = open();
    const value = root.querySelector('[data-serves-value]')!;
    const hint = root.querySelector<HTMLElement>('[data-scaled]')!;
    expect(value.textContent).toBe('4');
    expect(hint.hidden).toBe(true);
    expect(ingredients(root)[1]).toBe('¼ cup all-purpose flour (or cornstarch)');

    for (let i = 0; i < 4; i++) root.querySelector<HTMLButtonElement>('[data-serves="1"]')!.click();
    expect(value.textContent).toBe('8');
    expect(hint.hidden).toBe(false);
    expect(ingredients(root)[0]).toBe('2-4 pounds pork stew meat or pork shoulder (chopped into ½” pieces)');
    expect(ingredients(root)[1]).toBe('½ cup all-purpose flour (or cornstarch)');
    expect(ingredients(root)[3]).toBe('1 teaspoon freshly ground black pepper');
    expect(cookingOf(stew.id).serves).toBe(8);
    expect(root.querySelector<HTMLElement>('[data-reset]')!.hidden).toBe(false);

    for (let i = 0; i < 10; i++) root.querySelector<HTMLButtonElement>('[data-serves="-1"]')!.click();
    expect(value.textContent).toBe('1');

    for (let i = 0; i < 3; i++) root.querySelector<HTMLButtonElement>('[data-serves="1"]')!.click();
    expect(value.textContent).toBe('4');
    expect(cookingOf(stew.id).serves).toBeUndefined();
  });

  it('starts from servings saved earlier', () => {
    saveCooking(stew.id, { got: [], done: [], serves: 2 });
    const { root } = open();
    expect(root.querySelector('[data-serves-value]')!.textContent).toBe('2');
    expect(ingredients(root)[1]).toBe('⅛ cup all-purpose flour (or cornstarch)');
  });
});

describe('keep screen on', () => {
  it('isn’t offered where the browser can’t do it', () => {
    const { root } = open();
    expect(root.querySelector('[data-wake]')).toBeNull();
  });

  it('holds the screen on, takes it again on coming back, and lets go', async () => {
    const { request, release } = fakeWakeLock();
    const { root, page } = open();
    const b = root.querySelector<HTMLButtonElement>('[data-wake]')!;
    b.click();
    await vi.waitFor(() => expect(request).toHaveBeenCalledWith('screen'));
    expect(b.getAttribute('aria-pressed')).toBe('true');
    expect(b.textContent).toBe('Screen stays on');

    document.dispatchEvent(new Event('visibilitychange'));
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2));

    b.click();
    await vi.waitFor(() => expect(release).toHaveBeenCalled());
    expect(b.textContent).toBe('Keep screen on');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(request).toHaveBeenCalledTimes(2);

    b.click();
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(3));
    page.destroy();
    expect(release).toHaveBeenCalledTimes(2);
    Reflect.deleteProperty(navigator, 'wakeLock');
  });

  it('carries on quietly when the phone refuses', async () => {
    const { request } = fakeWakeLock();
    request.mockRejectedValue(new Error('low battery'));
    const { root, page } = open();
    root.querySelector<HTMLButtonElement>('[data-wake]')!.click();
    await vi.waitFor(() => expect(request).toHaveBeenCalled());
    page.destroy();
    Reflect.deleteProperty(navigator, 'wakeLock');
  });
});
