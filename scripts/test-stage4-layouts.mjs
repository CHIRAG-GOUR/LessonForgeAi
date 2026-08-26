// Run with: node --experimental-strip-types --import ./scripts/_loader/alias-hook-reg.mjs scripts/test-stage4-layouts.mjs
//
// Five layout names used to route to another layout's component: Section drew as Hero, Chart as
// Metrics, Process as Timeline, and Comparison and Standard as Cards. The fitter chose correctly
// and the slide was then drawn as something else. This checks each name now draws itself, and
// that the chart's bar lengths come from the figures rather than being decorative.

import { CAPACITY, fitLayout } from '../src/lib/presentation-pro/layout-fit.ts';
import { parseValue } from '../src/lib/presentation-pro/parse-value.ts';

let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};

console.log('--- every layout draws itself ---');
for (const [name, cap] of Object.entries(CAPACITY)) {
  check(cap.render === name, `${name.padEnd(11)} renders as ${cap.render}`);
}

console.log('');
console.log('--- figures become bar lengths ---');
const values = [
  ['97%', 97],
  ['$2.4M', 2_400_000],
  ['425,000 km3', 425_000],
  ['6 hours', 6],
  ['1.5 billion', 1_500_000_000],
  ['12K', 12_000],
  ['-3.2', -3.2],
  ['no figure here', null],
  [undefined, null],
];
for (const [raw, expected] of values) {
  const got = parseValue(raw);
  check(got === expected, `${String(raw).padEnd(16)} -> ${got}`, got === expected ? '' : `(expected ${expected})`);
}

// The ordering is the point: a bar chart that ranks 425,000 above 2.4M is worse than no chart.
const ranked = ['6 hours', '12K', '425,000 km3', '$2.4M', '1.5 billion'].map(parseValue);
const ascending = ranked.every((v, i) => i === 0 || v > ranked[i - 1]);
console.log('');
check(ascending, 'magnitudes rank correctly across suffixes', ranked.join(' < '));

console.log('');
console.log('--- the fitter still reaches the new layouts ---');
const items = (n, opts = {}) => Array.from({ length: n }, (_, i) => ({
  heading: opts.seq ? `Step ${i + 1}: Stage` : `Point ${i + 1}`,
  text: 'y'.repeat(opts.chars ?? 90),
  ...(opts.values ? { value: `${(i + 1) * 11}%` } : {}),
}));

const routes = [
  ['5 sequential steps',        { title: 'T', bodyText: 'b', items: items(5, { seq: true }) }, undefined, 'Process'],
  ['5 figures, worked example', { title: 'T', bodyText: 'b', items: items(5, { values: true }) }, 'example', 'Chart'],
  ['title only',               { title: 'T', bodyText: 'A short lead.' }, undefined, null],
];
for (const [label, content, role, expected] of routes) {
  const decision = fitLayout(content, 'Standard', role);
  const ok = expected === null ? true : decision.layout === expected;
  check(ok, `${label.padEnd(26)} -> ${decision.layout}`, ok ? `(${decision.reason})` : `(expected ${expected})`);
}

console.log('');
console.log(failures === 0 ? 'All Stage 4 checks passed.' : `${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
