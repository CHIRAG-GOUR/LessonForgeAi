// Run with: node --experimental-strip-types --import ./scripts/_loader/alias-hook-reg.mjs scripts/test-handout.mjs
//
// The handout exists to be photocopied for a class set, so the things that matter are that it
// carries the right pitch, escapes what teachers type, and puts no filled blocks on the page. A
// grey fill costs toner on every copy and makes the text under it harder to read.

import { buildHandoutHtml } from '../src/lib/presentation-pro/handout.ts';

let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};

const deck = {
  id: 'd', title: 'The Water Cycle', themeId: 'apple-keynote', theme: {},
  slides: [
    {
      id: 's1', slideNumber: 1, layoutComponent: 'Hero', status: 'completed',
      speakerNotes: 'Ask them where the puddle went.',
      design: {},
      content: {
        title: 'Where Does the Puddle Go?',
        bodyText: 'Core explanation of evaporation.',
        items: [{ heading: 'Heat', text: 'The sun warms the surface.' }],
        keyTerms: [{ term: 'Evaporation', translation: 'वाष्पीकरण', meaning: 'Liquid turning into gas.' }],
        variants: {
          support: { bodyText: 'Simple explanation.', items: [{ heading: 'Heat', text: 'The sun makes it warm.' }] },
          stretch: { bodyText: 'Phase transition explanation.', items: [{ heading: 'Kinetic energy', text: 'Molecules gain speed.' }] },
        },
      },
    },
    {
      id: 's2', slideNumber: 2, layoutComponent: 'Cards', status: 'completed',
      speakerNotes: '', design: {},
      // A teacher can type anything into a slide title, and it goes straight onto the page.
      content: { title: 'Angles < 90° & "sharp" <script>alert(1)</script>', bodyText: 'Acute angles.', items: [] },
    },
    { id: 's3', slideNumber: 3, layoutComponent: 'Cards', status: 'failed', speakerNotes: '', design: {}, content: { title: 'Never generated' } },
  ],
};

console.log('--- the handout carries the chosen pitch ---');
for (const [level, expected, notExpected] of [
  ['core', 'Core explanation', 'Simple explanation'],
  ['support', 'Simple explanation', 'Phase transition'],
  ['stretch', 'Phase transition', 'Simple explanation'],
]) {
  const html = buildHandoutHtml(deck, { level });
  check(html.includes(expected) && !html.includes(notExpected), `${level} handout shows the ${level} text`);
}

console.log('');
console.log('--- teacher and student copies differ ---');
const student = buildHandoutHtml(deck, { level: 'core' });
const teacher = buildHandoutHtml(deck, { level: 'core', includeNotes: true, includeWorkspace: false });
check(!student.includes('Ask them where the puddle went'), 'student copy withholds the speaker notes');
check(teacher.includes('Ask them where the puddle went'), 'teacher copy keeps them');
check(student.includes('Name') && student.includes('Class'), 'student copy has a name line');
check(student.includes('class="workspace"'), 'student copy leaves ruled space to write');
check(!teacher.includes('class="workspace"'), 'teacher copy does not');

console.log('');
console.log('--- bilingual key words reach the page ---');
check(student.includes('Evaporation') && student.includes('वाष्पीकरण'), 'key words print in both languages');

console.log('');
console.log('--- safe to photocopy ---');
// Nothing filled except white: a mid-grey block costs toner on every copy in a class set of
// fifty, and makes the text under it harder to read. Values are read out and checked rather than
// pattern-matched around — a lookahead over the whole declaration flagged plain white as a fill.
const declared = [...student.matchAll(/background(?:-color)?\s*:\s*([^;}]+)/gi)].map(m => m[1].trim().toLowerCase());
const inkHungry = declared.filter(v => !['#fff', '#ffffff', 'white', 'none', 'transparent'].includes(v));
check(inkHungry.length === 0, 'no filled backgrounds beyond white', inkHungry.join('; ') || `checked ${declared.length}`);
check(/color:\s*#000/.test(student), 'text is black');
check(student.includes('break-inside: avoid'), 'a slide is not split across a page break');
check(student.includes('size: A4'), 'A4 page size');

console.log('');
console.log('--- what a teacher types cannot break the page ---');
check(!student.includes('<script>alert(1)</script>'), 'script tags are escaped, not executed');
check(student.includes('&lt;script&gt;'), 'and are still shown as written');
check(student.includes('Angles &lt; 90'), 'a less-than sign survives as text');

console.log('');
console.log('--- slides that never generated are left out ---');
check(!student.includes('Never generated'), 'a failed slide is not printed');

console.log('');
console.log(failures === 0 ? 'All handout checks passed.' : `${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
