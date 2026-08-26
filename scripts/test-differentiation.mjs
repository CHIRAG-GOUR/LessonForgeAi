// Run with: node --experimental-strip-types --import ./scripts/_loader/alias-hook-reg.mjs scripts/test-differentiation.mjs
//
// Support and Stretch are only useful if they are the SAME lesson at a different demand. Three
// versions that wander onto different examples cannot be handed to different students in one
// room, because the class can no longer discuss the same thing afterwards. So this checks the
// shape matches and the subject holds — not merely that three objects came back.

import { readFileSync } from 'node:fs';
import { GoogleGenAI } from '@google/genai';
import { buildSlidePrompt, buildSlideSchema } from '../src/lib/presentation-pro/slide-prompt.ts';

for (const line of readFileSync('.env', 'utf8').split(String.fromCharCode(10))) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const schema = buildSlideSchema('Hindi');

const prompt = buildSlidePrompt(
  { title: 'How Evaporation Drives the Water Cycle', intent: 'Explain evaporation as the first stage, and what supplies the energy.', role: 'concept' },
  {
    presentationTitle: 'The Water Cycle',
    targetAudience: 'Class 7 CBSE Science students',
    tone: 'Clear and curious',
    gradeLevel: 'Class 7',
    glossaryLanguage: 'Hindi',
    deckOutline: ['1. Where does the puddle go? [hook]', '2. How Evaporation Drives the Water Cycle [concept]', '3. Condensation [concept]'],
    slidePosition: 2,
    slideCount: 3,
  }
);

const res = await ai.models.generateContent({
  model: 'gemini-2.5-flash',
  contents: [{ role: 'user', parts: [{ text: 'Generate the slide content now.' }] }],
  config: { systemInstruction: prompt, responseMimeType: 'application/json', responseSchema: schema, temperature: 0.7, maxOutputTokens: 8192 },
});

const c = JSON.parse(res.text);

const levels = {
  support: c.support,
  core: { bodyText: c.bodyText, items: c.items },
  stretch: c.stretch,
};

let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};

console.log(`SLIDE: ${c.title}\n`);
for (const [name, v] of Object.entries(levels)) {
  const items = v?.items || [];
  console.log(`[${name}] ${items.length} items`);
  console.log(`  ${String(v?.bodyText || '').slice(0, 130)}`);
  for (const it of items.slice(0, 2)) console.log(`   - ${it.heading}: ${String(it.text).slice(0, 80)}`);
  console.log('');
}

console.log('--- all three levels exist ---');
check(!!levels.support?.bodyText, 'support written');
check(!!levels.core?.bodyText, 'core written');
check(!!levels.stretch?.bodyText, 'stretch written');

console.log('');
console.log('--- same lesson, not three lessons ---');
const coreCount = (levels.core.items || []).length;
check((levels.support?.items || []).length === coreCount, 'support has the same number of items as core', `${(levels.support?.items || []).length} vs ${coreCount}`);
check((levels.stretch?.items || []).length === coreCount, 'stretch has the same number of items as core', `${(levels.stretch?.items || []).length} vs ${coreCount}`);

// Subject overlap: the three should share the vocabulary of the topic, or they are not one lesson.
const words = t => new Set(String(t).toLowerCase().match(/[a-z]{5,}/g) || []);
const overlap = (a, b) => { const B = words(b); return [...words(a)].filter(w => B.has(w)).length; };
const supportOverlap = overlap(levels.support?.bodyText, levels.core.bodyText);
const stretchOverlap = overlap(levels.stretch?.bodyText, levels.core.bodyText);
check(supportOverlap >= 2, 'support is about the same thing as core', `${supportOverlap} shared terms`);
check(stretchOverlap >= 2, 'stretch is about the same thing as core', `${stretchOverlap} shared terms`);

console.log('');
console.log('--- demand actually differs ---');
const readingLoad = t => {
  const text = String(t || '');
  const sentences = (text.match(/[.!?]+/g) || []).length || 1;
  return text.length / sentences;   // characters per sentence, a rough proxy for demand
};
const s = readingLoad(levels.support?.bodyText);
const co = readingLoad(levels.core.bodyText);
const st = readingLoad(levels.stretch?.bodyText);
console.log(`        chars/sentence  support=${s.toFixed(0)}  core=${co.toFixed(0)}  stretch=${st.toFixed(0)}`);
check(s < st, 'support reads lighter than stretch');

console.log('');
console.log('--- bilingual key terms ---');
const terms = c.keyTerms || [];
console.log(terms.map(t => `        ${t.term}${t.translation ? ` = ${t.translation}` : ''} — ${String(t.meaning || '').slice(0, 60)}`).join('\n'));
check(terms.length > 0, 'key terms returned', `${terms.length}`);
const translated = terms.filter(t => t.translation && t.translation.trim()).length;
check(translated === terms.length, 'every term carries its Hindi translation', `${translated}/${terms.length}`);
// The meaning line stays in English — translating it removes the English the student is learning.
const devanagari = /[ऀ-ॿ]/;
const meaningsInEnglish = terms.filter(t => !devanagari.test(String(t.meaning || ''))).length;
check(meaningsInEnglish === terms.length, 'meanings stay in English', `${meaningsInEnglish}/${terms.length}`);

console.log('');
console.log(failures === 0 ? 'All differentiation checks passed.' : `${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
