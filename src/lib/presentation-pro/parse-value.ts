/**
 * Pulls a comparable magnitude out of a written figure.
 *
 * Slide values arrive as prose, not numbers: "97%", "$2.4M", "425,000 km³", "6 hours". A chart
 * has to rank them to draw bars, and stripping to digits alone puts 425,000 above 2.4M, so the
 * magnitude suffix has to be honoured. A chart that ranks its bars wrongly is worse than no chart.
 *
 * Returns null when there is no number to read, which the caller shows as a labelled row with no
 * bar rather than dropping the item.
 */
export function parseValue(raw?: string): number | null {
  if (!raw) return null;
  const text = String(raw).trim().toLowerCase();

  const match = /(-?[\d,]+(?:\.\d+)?)/.exec(text);
  if (!match) return null;

  const magnitude = Number(match[1].replace(/,/g, ''));
  if (!Number.isFinite(magnitude)) return null;

  // Only the suffix immediately following the digits counts, so "6 hours" is not read as
  // 6 billion because the word happens to start with a letter that also means a magnitude.
  const after = text.slice(match.index + match[1].length).trimStart();
  if (/^k\b/.test(after) || after.startsWith('thousand')) return magnitude * 1e3;
  if (/^m\b/.test(after) || after.startsWith('million')) return magnitude * 1e6;
  if (/^b\b/.test(after) || after.startsWith('billion')) return magnitude * 1e9;
  if (/^t\b/.test(after) || after.startsWith('trillion')) return magnitude * 1e12;
  return magnitude;
}
