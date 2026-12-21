import { describe, expect, it } from 'vitest';
import { formatAmount, parseAmount, scaleLine } from './scale';

describe('reading amounts', () => {
  it.each([
    ['2', 2],
    ['1.5', 1.5],
    ['1/2', 0.5],
    ['1 1/2', 1.5],
    ['½', 0.5],
    ['1½', 1.5],
    ['1 ¾', 1.75],
  ])('%s is %d', (s, n) => expect(parseAmount(s)).toBeCloseTo(n));
});

describe('writing amounts', () => {
  it.each([
    [0.5, '½'],
    [1.5, '1½'],
    [0.33, '⅓'],
    [2, '2'],
    [2.97, '3'],
    [0.05, '⅛'],
    [0, '0'],
    [12.4, '12'],
    [7 / 8, '⅞'],
  ])('%d is %s', (n, s) => expect(formatAmount(n)).toBe(s));
});

describe('scaling an ingredient', () => {
  it('leaves the line alone at the original size', () => {
    expect(scaleLine('1 1/2 cups flour', 1)).toBe('1 1/2 cups flour');
  });

  it('multiplies the leading amount', () => {
    expect(scaleLine('1 1/2 cups flour', 2)).toBe('3 cups flour');
    expect(scaleLine('½ tsp salt', 2)).toBe('1 tsp salt');
    expect(scaleLine('2 tbsp butter', 0.5)).toBe('1 tbsp butter');
    expect(scaleLine('1/4 cup milk', 3)).toBe('¾ cup milk');
  });

  it('scales both ends of a range', () => {
    expect(scaleLine('2-3 cloves garlic', 2)).toBe('4-6 cloves garlic');
    expect(scaleLine('1 to 2 teaspoons rosemary', 2)).toBe('2 to 4 teaspoons rosemary');
    expect(scaleLine('4 –5 cloves', 2)).toBe('8 –10 cloves');
  });

  it('handles an amount stuck to its unit', () => {
    expect(scaleLine('8oz cheese', 2)).toBe('16oz cheese');
    expect(scaleLine('2lbs venison', 0.5)).toBe('1lbs venison');
  });

  it('keeps lines with no leading amount', () => {
    expect(scaleLine('salt and pepper, to taste', 2)).toBe('salt and pepper, to taste');
    expect(scaleLine('about 1 cup water', 2)).toBe('about 1 cup water');
  });
});
