// Design rules that can be checked by reading the stylesheet (docs/DESIGN.md).
import { describe, expect, it } from 'vitest';
import css from './style.css?raw';

/** The declarations of the rule whose selector list is exactly `selector`. */
function rule(selector: string): string {
  const at = css.indexOf(`\n${selector} {`);
  expect(at, `no rule for ${selector}`).toBeGreaterThanOrEqual(0);
  return css.slice(at, css.indexOf('}', at));
}

describe('readable text', () => {
  it('sets no font size under 18px', () => {
    const sizes = [...css.matchAll(/font-size:\s*(\d+)px/g)].map((m) => Number(m[1]));
    expect(sizes.every((s) => s >= 18)).toBe(true);
    expect(css).toMatch(/--text-sm: 18px/);
  });
});

describe('tap targets', () => {
  it('makes everything you tap at least a thumb high', () => {
    expect(css).toMatch(/--tap: 44px/);
    for (const s of ['.btn', '.chip', '.back', '.stepper button', '.segmented button', '.check,\n.step']) {
      expect(rule(s)).toContain('min-height: var(--tap)');
    }
    expect(rule('.top-icon')).toContain('height: var(--tap)');
    expect(rule('.search input')).toMatch(/min-height: (5\d|4[4-9])px/);
  });

  it('gives the tick boxes a big target', () => {
    const box = rule('.check input,\n.step input');
    expect(box).toMatch(/width: 2\dpx/);
    expect(box).toMatch(/height: 2\dpx/);
  });
});
