// Run with: node --experimental-strip-types scripts/test-layout-fit.mjs
//
// Layout selection is the one place where a wrong answer silently deletes content the model was
// already paid to write, so the guarantees are pinned here rather than left to inspection.
import { fitLayout, CAPACITY, RENDERS_VALUES } from '../src/lib/presentation-pro/layout-fit.ts';

const t = (name, content, suggested, role, expect) => {
  const d = fitLayout(content, suggested, role);
  const ok = d.layout === expect;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(46)} ${d.layout}${ok ? '' : `  (expected ${expect})`}  [${d.reason}]`);
  return ok;
};

const items = (n, o = {}) => Array.from({ length: n }, (_, i) => ({
  heading: o.seq ? `Step ${i + 1}: Stage` : `Point ${i + 1}`,
  text: 'A sentence that adds something the heading does not.',
  ...(o.values ? { value: `${(i + 1) * 10}%` } : {}),
}));

let pass = 0, total = 0;
const run = (...a) => { total++; if (t(...a)) pass++; };

console.log('--- Stage 1/2 regressions (must still hold) ---');
run('Hero outline + 4 parallel items',   { title:'T', bodyText:'b', items: items(4) }, 'Hero',  undefined, 'Cards');
run('Hero outline + no items',           { title:'T', bodyText:'b' },                  'Hero',  undefined, 'Hero');
run('3 figures',                         { title:'T', bodyText:'b', items: items(3,{values:true}) }, 'Standard', undefined, 'Metrics');
run('3 steps, no figures',               { title:'T', bodyText:'b', items: items(3,{seq:true}) },    'Standard', undefined, 'Timeline');
run('6 parallel items',                  { title:'T', bodyText:'b', items: items(6) },  'Standard', undefined, 'Cards');
run('Standard suggestion does not win',  { title:'T', bodyText:'b', items: items(4) },  'Standard', undefined, 'Cards');

console.log('\n--- Stage 3: role settles a genuine tie ---');
// Short items: both carry a figure, so this is a figures slide by content, and role must not
// override that however the slide is used.
run('2 short figures, example',          { title:'T', bodyText:'b', items: items(2,{values:true}) }, 'Standard', 'example', 'Metrics');
run('2 short figures, check',            { title:'T', bodyText:'b', items: items(2,{values:true}) }, 'Standard', 'check',   'Metrics');
// Long items: the text cramps Metrics, the two score alike, and role decides.
const wordy = n => items(n,{values:true}).map(i => ({ ...i, text: 'z'.repeat(150) }));
run('2 wordy figures, example',          { title:'T', bodyText:'b', items: wordy(2) }, 'Standard', 'example', 'Metrics');
run('2 wordy figures, check',            { title:'T', bodyText:'b', items: wordy(2) }, 'Standard', 'check',   'Cards');

console.log('\n--- Stage 3: role must never cost content ---');
const overflowCase = { title:'T', bodyText:'b', items: items(6,{values:true}) };
for (const role of ['hook','context','concept','example','practice','check','summary']) {
  total++;
  const d = fitLayout(overflowCase, 'Standard', role);
  const ok = d.overflow.length === 0;
  console.log(`${ok?'PASS':'FAIL'}  6 figures, role=${role.padEnd(9)} -> ${d.layout.padEnd(9)} overflow=${d.overflow.length}`);
  if (ok) pass++;
}

console.log('\n--- Stage 3: figures survive a sequence ---');
const valuedSeq = { title:'T', bodyText:'b', items: items(4,{values:true, seq:true}) };
for (const role of [undefined,'concept','practice']) {
  total++;
  const d = fitLayout(valuedSeq, 'Standard', role);
  // Asked of the module rather than hardcoded: Process gained its own component in Stage 4 and
  // shows figures too, so a fixed pair of names goes stale the moment a layout is added.
  const keeps = RENDERS_VALUES.has(CAPACITY[d.layout].render);
  console.log(`${keeps?'PASS':'FAIL'}  valued sequence, role=${String(role).padEnd(9)} -> ${d.layout} (renders ${CAPACITY[d.layout].render})`);
  if (keeps) pass++;
}

console.log(`\n${pass}/${total} passed`);
process.exit(pass === total ? 0 : 1);
