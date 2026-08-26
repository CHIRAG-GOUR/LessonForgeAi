// Run with: node --experimental-strip-types --import ./scripts/_loader/alias-hook-reg.mjs scripts/test-slide-command.mjs
//
// An edit button is only trusted if it does what was asked and nothing else. A teacher who asks
// to simplify the wording has not asked for a different example or a new title, and the moment an
// edit quietly changes something they did not mention they stop using it. This checks the edit
// lands, the slide stays about the same thing, and the pitches are rewritten along with it —
// leaving those stale would have the teacher printing a handout of the slide as it used to be.

import { readFileSync } from 'node:fs';
import { GoogleGenAI } from '@google/genai';
import { buildSlideCommandPrompt, buildSlideSchema, SLIDE_COMMAND_PRESETS } from '../src/lib/presentation-pro/slide-prompt.ts';
import { fitLayout } from '../src/lib/presentation-pro/layout-fit.ts';

for (const line of readFileSync('.env', 'utf8').split(String.fromCharCode(10))) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};

const current = {
  title: 'Evaporation in the Water Cycle',
  bodyText: 'Evaporation is the phase transition by which liquid water at the surface absorbs sufficient thermal energy to overcome intermolecular forces and enter the gaseous phase as water vapour.',
  items: [
    { heading: 'Thermal input', text: 'Solar radiation raises the kinetic energy of surface molecules until they escape the liquid.' },
    { heading: 'Surface area dependence', text: 'A larger exposed surface permits a greater rate of molecular escape per unit time.' },
  ],
  keyTerms: [{ term: 'Evaporation', translation: 'वाष्पीकरण', meaning: 'Liquid turning into gas.' }],
};

const presentationContext = {
  presentationTitle: 'The Water Cycle',
  targetAudience: 'Class 7 CBSE Science students',
  glossaryLanguage: 'Hindi',
  deckOutline: ['1. Where does the puddle go? [hook]', '2. Evaporation in the Water Cycle [concept]', '3. Condensation [concept]'],
};

const run = async (command, hasPicture = false) => {
  const res = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [{ role: 'user', parts: [{ text: 'Rewrite the slide now.' }] }],
    config: {
      systemInstruction: buildSlideCommandPrompt({ command, current, presentationContext, hasPicture }),
      responseMimeType: 'application/json',
      responseSchema: buildSlideSchema('Hindi'),
      temperature: 0.6,
      maxOutputTokens: 8192,
    },
  });
  return JSON.parse(res.text);
};

const readingLoad = t => {
  const text = String(t || '');
  const sentences = (text.match(/[.!?]+/g) || []).length || 1;
  return text.length / sentences;
};
const words = t => new Set(String(t).toLowerCase().match(/[a-z]{5,}/g) || []);
const shared = (a, b) => { const B = words(b); return [...words(a)].filter(w => B.has(w)).length; };

console.log('--- "Simplify this slide" ---');
const simpler = await run(SLIDE_COMMAND_PRESETS[0].command);
console.log(`        before: ${current.bodyText.slice(0, 95)}`);
console.log(`        after:  ${String(simpler.bodyText).slice(0, 95)}`);
check(readingLoad(simpler.bodyText) < readingLoad(current.bodyText), 'the wording actually got lighter',
  `${readingLoad(current.bodyText).toFixed(0)} -> ${readingLoad(simpler.bodyText).toFixed(0)} chars/sentence`);
check(shared(simpler.bodyText, current.bodyText) >= 2, 'still about the same thing', `${shared(simpler.bodyText, current.bodyText)} shared terms`);
check(/evapor/i.test(simpler.title), 'the title was not quietly replaced', simpler.title);
check((simpler.items || []).length >= 2, 'the parts of the slide survived', `${(simpler.items || []).length} items`);

console.log('');
console.log('--- the pitches are rewritten with it ---');
check(!!simpler.support?.bodyText, 'support rewritten');
check(!!simpler.stretch?.bodyText, 'stretch rewritten');
check(simpler.support?.bodyText !== current.bodyText, 'support is not the old text left behind');
check(readingLoad(simpler.support?.bodyText) < readingLoad(simpler.stretch?.bodyText), 'support still reads lighter than stretch');

console.log('');
console.log('--- key terms stay bilingual through an edit ---');
const terms = simpler.keyTerms || [];
check(terms.length > 0, 'key terms kept', `${terms.length}`);
check(terms.every(t => t.translation && t.translation.trim()), 'each still carries its Hindi', terms.map(t => `${t.term}=${t.translation}`).join(', '));
check(!/[ऀ-ॿ]/.test(String(simpler.bodyText)), 'the slide itself stays in English');

console.log('');
console.log('--- "Break into steps" changes the shape, so the layout must follow ---');
const stepped = await run(SLIDE_COMMAND_PRESETS[5].command);
const before = fitLayout({ ...current, title: current.title }, 'Cards');
const after = fitLayout({ title: stepped.title, bodyText: stepped.bodyText, items: stepped.items }, 'Cards');
console.log(`        items: ${(stepped.items || []).length}`);
console.log(`        headings: ${(stepped.items || []).map(i => i.heading).join(' | ')}`);
console.log(`        layout: ${before.layout} -> ${after.layout} (${after.reason})`);
check((stepped.items || []).length >= 3, 'it produced a sequence of steps', `${(stepped.items || []).length}`);
check(after.layout !== before.layout || after.reason.includes('sequence'), 'the layout was re-decided from the new shape');

console.log('');
console.log('--- a slide with a picture keeps asking for one ---');
const withPic = await run('Shorten this slide.', true);
check(withPic.requiresImage === true, 'the picture is not dropped by a text edit');

console.log('');
console.log(failures === 0 ? 'All slide-command checks passed.' : `${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
