import { describe, expect, it, vi } from 'vitest';
import { cookingOf, saveCooking, underWay } from './store';

describe('what you’re cooking', () => {
  it('starts with nothing ticked', () => {
    expect(cookingOf('soup')).toEqual({ got: [], done: [] });
    expect(underWay()).toEqual([]);
  });

  it('keeps ticks and how much you’re making for each recipe', () => {
    saveCooking('soup', { got: ['0.1'], done: [], scale: 2 });
    saveCooking('stew', { got: [], done: ['0.0'] });
    expect(cookingOf('soup')).toEqual({ got: ['0.1'], done: [], scale: 2 });
    expect(underWay()).toEqual(['soup', 'stew']);
    expect(JSON.parse(localStorage.getItem('recipes:cooking')!).stew.done).toEqual(['0.0']);
  });

  it('remembers the amount alone but doesn’t count them as under way', () => {
    saveCooking('soup', { got: [], done: [], scale: 3 });
    expect(cookingOf('soup').scale).toBe(3);
    expect(underWay()).toEqual([]);
  });

  it('forgets a recipe started over', () => {
    saveCooking('soup', { got: ['0.0'], done: [] });
    saveCooking('soup', { got: [], done: [] });
    expect(localStorage.getItem('recipes:cooking')).toBe('{}');
    saveCooking('stew', { got: ['0.0'], done: [] });
    saveCooking('stew', null);
    expect(underWay()).toEqual([]);
  });

  it('keeps working in memory where storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    saveCooking('soup', { got: ['0.0'], done: [] });
    expect(cookingOf('soup').got).toEqual(['0.0']);
    expect(underWay()).toEqual(['soup']);
  });
});
