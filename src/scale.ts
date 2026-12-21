// Scaling a recipe: the amount at the start of an ingredient ("1 1/2 cups flour", "2-3
// cloves", "½ tsp") multiplied, and written back the way a cook would write it.

const VULGAR: Record<string, number> = { '½': 1 / 2, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 1 / 4, '¾': 3 / 4, '⅛': 1 / 8, '⅜': 3 / 8, '⅝': 5 / 8, '⅞': 7 / 8, '⅙': 1 / 6, '⅚': 5 / 6 };
const V = Object.keys(VULGAR).join('');

/** One amount: "1", "1.5", "1/2", "1 1/2", "1-1/2" or "1 and 1/2" (as some sites write it), "1½" or "½". */
const AMOUNT = `(?:\\d+\\s+and\\s+(?:\\d+/\\d+|[${V}])|\\d+(?:\\.\\d+)?\\s*[${V}]|\\d+(?:\\s+|-)\\d+/\\d+|\\d+/\\d+|\\d+(?:\\.\\d+)?|[${V}])`;
const LEAD = new RegExp(`^(${AMOUNT})(?:(\\s*(?:-|–|to)\\s*)(${AMOUNT}))?(?=\\s|$|[a-zA-Z(])`);

export function parseAmount(s: string): number {
  const t = s.trim();
  const and = new RegExp(`^(\\d+)\\s+and\\s+(.+)$`).exec(t);
  if (and) return Number(and[1]) + parseAmount(and[2]);
  const mixed = /^(\d+)(?:\s+|-)(\d+)\/(\d+)$/.exec(t);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const frac = /^(\d+)\/(\d+)$/.exec(t);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  const vulgar = new RegExp(`^(\\d*(?:\\.\\d+)?)\\s*([${V}])$`).exec(t);
  if (vulgar) return Number(vulgar[1] || 0) + VULGAR[vulgar[2]];
  return Number(t);
}

const NICE: [number, string][] = [
  [0, ''],
  [1 / 8, '⅛'],
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [3 / 8, '⅜'],
  [1 / 2, '½'],
  [5 / 8, '⅝'],
  [2 / 3, '⅔'],
  [3 / 4, '¾'],
  [7 / 8, '⅞'],
  [1, ''],
];

/** An amount as a cook would write it: whole numbers and common fractions ("1½", "⅓"). */
export function formatAmount(n: number): string {
  if (n >= 10) return String(Math.round(n));
  const whole = Math.floor(n);
  const [part, sign] = NICE.reduce((best, x) => (Math.abs(n - whole - x[0]) < Math.abs(n - whole - best[0]) ? x : best));
  const w = whole + (part === 1 ? 1 : 0);
  if (!sign) return String(w || (n > 0 ? '⅛' : '0'));
  return w ? `${w}${sign}` : sign;
}

/** "about " or "Optional: " before the amount. */
const PREFIX = /^(?:about\s+|optional:\s*)/i;

/** An amount (or range) inside brackets: at the start, or after "about", "or" or "to". Not "2 x 14 ounce". */
const INNER = new RegExp(`(^|\\babout\\s+|\\bor\\s+|\\bto\\s+)(${AMOUNT})(?:(\\s*(?:-|–|to)\\s*)(${AMOUNT}))?(?=\\s|$|[a-zA-Z])(?!\\s*x\\b)`, 'gi');

/**
 * Brackets giving the size of each one, which stays the same when there are more: "1 (8 ounce)
 * package", "1 can (10 3/4 oz)", "1 medium-sized (5 oz.) potato".
 */
const EACH = /^\s*(?:(?:extra[- ])?(?:small|medium|large)(?:-sized)?\s*)?$|\b(?:cans?|packages?|jars?|bags?|box(?:es)?|bottles?|containers?)\s*$/i;

const times = (amount: string, factor: number) => formatAmount(parseAmount(amount) * factor);

/**
 * An ingredient with its amounts multiplied: the one at the start (or a range), and amounts in
 * brackets like "(about 2 stalks)", "(15 ml)" or "(or 1/2 teaspoon dried)". Sizes of each one,
 * rates ("per serving") and lines without an amount are kept.
 */
export function scaleLine(line: string, factor: number): string {
  if (factor === 1) return line;
  const prefix = PREFIX.exec(line)?.[0] ?? '';
  const rest = line.slice(prefix.length);
  const m = LEAD.exec(rest);
  if (!m) return line;
  const lead = times(m[1], factor) + (m[3] ? `${m[2]}${times(m[3], factor)}` : '');
  const after = rest.slice(m[0].length).replace(/\(([^()]*)\)/g, (whole, inner: string, at: number, all: string) =>
    EACH.test(all.slice(0, at)) || /\bper\b/i.test(inner)
      ? whole
      : `(${inner.replace(INNER, (_x, pre: string, a: string, dash?: string, b?: string) => pre + times(a, factor) + (b ? dash + times(b, factor) : ''))})`,
  );
  return prefix + lead + after;
}
