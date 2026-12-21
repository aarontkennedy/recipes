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
    ['1-1/2', 1.5],
    ['2 and 1/2', 2.5],
    ['1 and ½', 1.5],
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

  it('reads "1-1/2" as one and a half, not a range', () => {
    expect(scaleLine('1-1/2 teaspoons salt', 2)).toBe('3 teaspoons salt');
    expect(scaleLine('2-1/2 quart dish', 2)).toBe('5 quart dish');
    expect(scaleLine('1-2 pounds pork', 2)).toBe('2-4 pounds pork');
  });

  it('handles an amount stuck to its unit', () => {
    expect(scaleLine('8oz cheese', 2)).toBe('16oz cheese');
    expect(scaleLine('2lbs venison', 0.5)).toBe('1lbs venison');
  });

  it('scales a line that starts with "about" or "Optional:"', () => {
    expect(scaleLine('about 1 to 2 cups water', 2)).toBe('about 2 to 4 cups water');
    expect(scaleLine('Optional: 3 Tbsp. corn starch', 2)).toBe('Optional: 6 Tbsp. corn starch');
  });

  it('scales amounts in brackets too', () => {
    expect(scaleLine('15.5 oz. can kidney beans (439g)', 2)).toBe('31 oz. can kidney beans (878g)');
    expect(scaleLine('1 tablespoon (15 ml) iodine-free salt (fine-grain) (2%)', 2)).toBe('2 tablespoon (30 ml) iodine-free salt (fine-grain) (2%)');
    expect(scaleLine('1 cup celery (sliced thin, about 2 stalks)', 3)).toBe('3 cup celery (sliced thin, about 6 stalks)');
    expect(scaleLine('1 teaspoon fresh thyme (or 1/2 teaspoon dried thyme)', 2)).toBe('2 teaspoon fresh thyme (or 1 teaspoon dried thyme)');
    expect(scaleLine('1-2 pounds pork (chopped into ½” pieces)', 2)).toBe('2-4 pounds pork (chopped into ½” pieces)');
    expect(scaleLine('28 ounces tomatoes (2 x 14 ounce / 400 gram cans)', 2)).toBe('56 ounces tomatoes (2 x 14 ounce / 400 gram cans)');
  });

  it('reads "2 and 1/2" as one amount', () => {
    expect(scaleLine('2 and 1/2 cups diced potatoes', 2)).toBe('5 cups diced potatoes');
    expect(scaleLine('1 and ½ tsp. salt', 2)).toBe('3 tsp. salt');
  });

  it('keeps rates and the size of each one', () => {
    expect(scaleLine('3-4 tablespoons olive oil (1 tablespoon per serving)', 2)).toBe('6-8 tablespoons olive oil (1 tablespoon per serving)');
    expect(scaleLine('1 medium-sized (5 oz.) Yukon gold potato', 2)).toBe('2 medium-sized (5 oz.) Yukon gold potato');
    expect(scaleLine('3 to 4 cups flour (I use closer to 3)', 2)).toBe('6 to 8 cups flour (I use closer to 6)');
  });

  it('leaves package sizes alone: doubling means two packages', () => {
    expect(scaleLine('1 (8 ounce) package cream cheese', 2)).toBe('2 (8 ounce) package cream cheese');
    expect(scaleLine('1 can (10 3/4 oz) condensed soup', 2)).toBe('2 can (10 3/4 oz) condensed soup');
    expect(scaleLine('2 (10 ounce) cans soup (or 3 cans if you want it creamy)', 2)).toBe('4 (10 ounce) cans soup (or 6 cans if you want it creamy)');
  });

  it('keeps lines with no leading amount', () => {
    expect(scaleLine('salt and pepper, to taste', 2)).toBe('salt and pepper, to taste');
    expect(scaleLine('a pinch of salt (about 1/8 teaspoon)', 2)).toBe('a pinch of salt (about 1/8 teaspoon)');
  });
});
