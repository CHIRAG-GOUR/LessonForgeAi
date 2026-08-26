// Run with: node --experimental-strip-types scripts/test-apply-level.mjs
//
// The pitch toggle is a view over one deck, so its whole correctness is in the fallbacks. A deck
// made before differentiation existed, or a slide where the model returned only the core, must
// still show something — silently blanking a slide because a variant is missing would be far
// worse than showing the core version of it.

import { applyLevel, hasLevel, notesForLevel } from '../src/lib/presentation-pro/apply-level.ts';

let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};

const full = {
  title: 'Evaporation',
  bodyText: 'Core body.',
  items: [{ heading: 'A', text: 'core a' }, { heading: 'B', text: 'core b' }],
  variants: {
    support: { bodyText: 'Support body.', items: [{ heading: 'A', text: 'support a' }, { heading: 'B', text: 'support b' }], speakerNotes: 'Support notes.' },
    stretch: { bodyText: 'Stretch body.', items: [{ heading: 'A', text: 'stretch a' }, { heading: 'B', text: 'stretch b' }], speakerNotes: 'Stretch notes.' },
  },
};

console.log('--- switching pitch ---');
check(applyLevel(full, 'core').bodyText === 'Core body.', 'core shows core');
check(applyLevel(full, 'support').bodyText === 'Support body.', 'support shows support');
check(applyLevel(full, 'stretch').bodyText === 'Stretch body.', 'stretch shows stretch');
check(applyLevel(full, 'support').items[0].text === 'support a', 'items switch too');
check(applyLevel(full, 'support').title === 'Evaporation', 'title is shared, not re-pitched');

console.log('');
console.log('--- decks made before differentiation existed ---');
const legacy = { title: 'Old slide', bodyText: 'Only ever had core.', items: [{ heading: 'A', text: 'a' }] };
for (const level of ['core', 'support', 'stretch']) {
  const out = applyLevel(legacy, level);
  check(out.bodyText === 'Only ever had core.' && out.items.length === 1, `${level} falls back to core rather than blanking`);
}

console.log('');
console.log('--- a variant that came back empty ---');
const hollow = { ...full, variants: { support: { bodyText: '', items: [] } } };
const out = applyLevel(hollow, 'support');
check(out.bodyText === 'Core body.', 'empty bodyText falls back to core');
check(out.items.length === 2 && out.items[0].text === 'core a', 'empty items fall back to core');

console.log('');
console.log('--- the toggle only appears when there is something to toggle to ---');
check(hasLevel(full, 'support') && hasLevel(full, 'stretch'), 'reports both pitches on a full slide');
check(!hasLevel(legacy, 'support') && !hasLevel(legacy, 'stretch'), 'reports neither on a legacy slide');
check(!hasLevel(hollow, 'support'), 'reports none for an empty variant');
check(hasLevel(legacy, 'core'), 'core is always available');

console.log('');
console.log('--- notes follow the pitch ---');
const slide = { content: full, speakerNotes: 'Core notes.' };
check(notesForLevel(slide, 'core') === 'Core notes.', 'core notes');
check(notesForLevel(slide, 'support') === 'Support notes.', 'support notes');
check(notesForLevel({ content: legacy, speakerNotes: 'Core notes.' }, 'stretch') === 'Core notes.', 'falls back when a pitch has no notes');

console.log('');
console.log(failures === 0 ? 'All pitch checks passed.' : `${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
