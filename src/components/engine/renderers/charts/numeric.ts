/**
 * Numeric coercion for chart data.
 *
 * Chart values come straight from the model, and a schema that says `number` does not guarantee
 * one arrives: `"25%"`, `"twelve"`, `null` and a missing field all turn up. Every builder then
 * did arithmetic on it and emitted `NaN` into an SVG coordinate, which the browser rejects with
 * `<path> attribute d: Expected number` and draws nothing at all.
 *
 * Coercing at the edge means a bad datum costs one slice, not the whole chart.
 */

/** Parses anything into a finite number, falling back when it cannot. */
export function toFiniteNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;
  if (typeof value === 'string') {
    // Tolerate the units and separators models add: "25%", "1,200", "8 marks".
    const cleaned = value.replace(/[^0-9.\-]/g, '');
    const parsed = Number.parseFloat(cleaned);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

/** Coerces and constrains to a range — for values a chart treats as a percentage. */
export function toBoundedNumber(value: unknown, min: number, max: number, fallback = min): number {
  const parsed = toFiniteNumber(value, fallback);
  return Math.min(max, Math.max(min, parsed));
}
