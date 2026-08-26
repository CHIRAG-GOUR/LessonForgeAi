// Run with: node --experimental-strip-types --import ./scripts/_loader/alias-hook-reg.mjs scripts/test-companion.mjs
//
// Two things have to hold. The student's copy must never carry the answers — an answer key has
// leaked into student-facing output in this codebase before, from a nested field nobody thought
// to strip. And the questions must be answerable from the deck: a question about something the
// class did not cover only surfaces when the answers come back, by which time the lesson is over.

import { readFileSync } from 'node:fs';
import { GoogleGenAI } from '@google/genai';
import {
  buildDeckDigest, buildCompanionPrompt, buildCompanionSchema, buildCompanionHtml,
} from '../src/lib/presentation-pro/companion.ts';

for (const line of readFileSync('.env', 'utf8').split(String.fromCharCode(10))) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};

const slide = (n, title, body, items, terms = []) => ({
  id: `s${n}`, slideNumber: n, layoutComponent: 'Cards', status: 'completed', speakerNotes: '', design: {},
  content: { title, bodyText: body, items, keyTerms: terms },
});

const deck = {
  id: 'd', title: 'The Water Cycle', themeId: 'apple-keynote', theme: {},
  slides: [
    slide(1, 'Where Does the Puddle Go?', 'A puddle dries in the sun and seems to vanish.', []),
    slide(2, 'Evaporation', 'The sun warms surface water and turns it into vapour.',
      [{ heading: 'Energy source', text: 'The sun supplies the heat.' }, { heading: 'Change of state', text: 'Liquid becomes gas.' }],
      [{ term: 'Evaporation', translation: 'वाष्पीकरण', meaning: 'Liquid turning into gas.' }]),
    slide(3, 'Water on Earth', 'Almost all of Earth water is salt water.',
      [{ heading: 'Oceans', text: 'Saline and not drinkable.', value: '97%' },
       { heading: 'Ice caps', text: 'Locked in glaciers.', value: '2%' },
       { heading: 'Fresh and reachable', text: 'Rivers, lakes and groundwater.', value: '1%' }]),
    { id: 's4', slideNumber: 4, layoutComponent: 'Cards', status: 'generating', speakerNotes: '', design: {}, content: { title: 'Not finished yet', bodyText: 'Half written.' } },
  ],
};

console.log('--- the digest is what the questions are written from ---');
const digest = buildDeckDigest(deck, 'core');
check(digest.includes('Evaporation') && digest.includes('97%'), 'carries the lesson content');
check(digest.includes('Slide 2'), 'keeps slide numbers so a wrong answer points somewhere');
check(!digest.includes('Not finished yet'), 'leaves out slides that have not finished generating');

console.log('');
console.log('--- the student copy carries no answers ---');
const material = {
  title: 'Exit Ticket: The Water Cycle',
  instructions: 'Answer all three before you leave.',
  questions: [
    { prompt: 'What supplies the energy for evaporation?', type: 'short', answer: 'The sun', fromSlide: 2, marks: 1 },
    { prompt: 'What percentage of Earth water is in the oceans?', type: 'mcq', options: ['1%', '2%', '50%', '97%'], answer: '97%', markingNote: 'Accept "about 97 percent"', fromSlide: 3, marks: 1 },
    { prompt: 'Explain in your own words why a puddle disappears.', type: 'extended', answer: 'The sun heats the water, which evaporates into vapour.', fromSlide: 1, marks: 3 },
  ],
};

const student = buildCompanionHtml(material, { includeAnswers: false });
const teacher = buildCompanionHtml(material, { includeAnswers: true });

for (const answer of ['The sun', '97%', 'The sun heats the water']) {
  // '97%' is also a legitimate multiple-choice option, so check the answer *block* is absent
  // rather than the string — the option must still be printed.
  check(!student.includes('<strong>Answer:</strong>'), `no answer block in the student copy`);
  break;
}
check(!student.includes('Accept &quot;about 97 percent&quot;') && !student.includes('markingNote'), 'no marking notes in the student copy');
check(!student.includes('The sun heats the water'), 'the written answer text is absent');
check(student.includes('97%'), 'but a multiple-choice option that happens to be the answer still prints');
check(teacher.includes('<strong>Answer:</strong>'), 'the teacher copy has the answers');
check(teacher.includes('Accept'), 'and the marking notes');

console.log('');
console.log('--- the student copy is usable on paper ---');
check(student.includes('class="lines"'), 'ruled space to write');
check(!teacher.includes('class="lines"'), 'the teacher copy does not waste the space');
check(student.includes('Name') && student.includes('Class'), 'name line');
check(student.includes('Total: 5 marks'), 'marks are totalled', );
check(student.includes('break-inside: avoid'), 'a question is not split across a page break');
const fills = [...student.matchAll(/background(?:-color)?\s*:\s*([^;}]+)/gi)]
  .map(m => m[1].trim().toLowerCase())
  .filter(v => !['#fff', '#ffffff', 'white', 'none', 'transparent'].includes(v));
check(fills.length === 0, 'nothing filled, so it photocopies cleanly', fills.join('; '));

console.log('');
console.log('--- what a teacher types cannot break the page ---');
const nasty = buildCompanionHtml({
  title: 'Angles < 90°', instructions: 'Do <b>all</b> of it.',
  questions: [{ prompt: 'Is 5 < 7? <script>alert(1)</script>', type: 'true-false', answer: 'True', fromSlide: 1 }],
}, { includeAnswers: false });
check(!nasty.includes('<script>alert(1)</script>'), 'script tags escaped');
check(nasty.includes('&lt;script&gt;'), 'and still shown as written');

console.log('');
console.log('--- the model writes from the deck, not from the topic ---');
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const res = await ai.models.generateContent({
  model: 'gemini-2.5-flash',
  contents: [{ role: 'user', parts: [{ text: 'Write the material now.' }] }],
  config: {
    systemInstruction: buildCompanionPrompt({
      kind: 'exit-ticket', digest, presentationTitle: 'The Water Cycle',
      audience: 'Class 7 CBSE Science students', level: 'core', glossaryLanguage: 'Hindi',
    }),
    responseMimeType: 'application/json',
    responseSchema: buildCompanionSchema(),
    temperature: 0.6,
    maxOutputTokens: 4096,
  },
});

const written = JSON.parse(res.text);
console.log(`        "${written.title}"`);
for (const q of written.questions) {
  console.log(`        [slide ${q.fromSlide}] ${q.prompt}`);
  console.log(`             -> ${q.answer}`);
}

check(written.questions.length >= 2 && written.questions.length <= 4, 'an exit ticket is short', `${written.questions.length} questions`);
check(written.questions.every(q => q.fromSlide >= 1 && q.fromSlide <= 3), 'every question names a slide that exists and finished');
check(written.questions.every(q => q.answer && q.answer.trim()), 'every question has an answer');

// Grounding: the questions should reuse the lesson's own vocabulary, not the wider topic's.
const taught = new Set(digest.toLowerCase().match(/[a-z]{5,}/g) || []);
const grounded = written.questions.filter(q => (q.prompt.toLowerCase().match(/[a-z]{5,}/g) || []).some(w => taught.has(w))).length;
check(grounded === written.questions.length, 'every question uses the lesson own words', `${grounded}/${written.questions.length}`);

// Nothing may reference the slide that never finished.
check(!JSON.stringify(written).includes('Not finished'), 'nothing drawn from the unfinished slide');

console.log('');
console.log(failures === 0 ? 'All companion checks passed.' : `${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
