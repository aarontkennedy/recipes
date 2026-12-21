// Scaling a recipe: the amount at the start of an ingredient ("1 1/2 cups flour", "2-3
// cloves", "½ tsp") multiplied, and written back the way a cook would write it.

const VULGAR: Record<string, number> = { '½': 1 / 2, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 1 / 4, '¾': 3 / 4, '⅛': 1 / 8, '⅜': 3 / 8, '⅝': 5 / 8, '⅞': 7 / 8, '⅙': 1 / 6, '⅚': 5 / 6 };
const V = Object.keys(VULGAR).join('');

/** One amount: "1", "1.5", "1/2", "1 1/2", "1½" or "½". */
const AMOUNT = `(?:\\d+(?:\\.\\d+)?\\s*[${V}]|\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+(?:\\.\\d+)?|[${V}])`;
const LEAD = new RegExp(`^(${AMOUNT})(?:(\\s*(?:-|–|to)\\s*)(${AMOUNT}))?(?=\\s|$|[a-zA-Z(])`);

export function parseAmount(s: string): number {
  const t = s.trim();
  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(t);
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

/** An ingredient with its leading amount (or range of amounts) multiplied. Lines without one are kept. */
export function scaleLine(line: string, factor: number): string {
  if (factor === 1) return line;
  const m = LEAD.exec(line);
  if (!m) return line;
  const a = formatAmount(parseAmount(m[1]) * factor);
  const b = m[3] ? `${m[2]}${formatAmount(parseAmount(m[3]) * factor)}` : '';
  return a + b + line.slice(m[0].length);
}
