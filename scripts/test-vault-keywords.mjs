// Run with: node --experimental-strip-types --import ./scripts/_loader/alias-hook-reg.mjs scripts/test-vault-keywords.mjs
//
// Vault keywords are what decide whether two slides get handed the same picture. When they record
// how the art looks rather than what it shows, every image in a deck shares them and unrelated
// slides collide. This checks the taxonomy call returns subject terms.

import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';

// Load the API key the same way the server does, so the taxonomy call is actually exercised
// rather than silently falling back.
for (const line of readFileSync('.env', 'utf8').split(String.fromCharCode(10))) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

const sa = JSON.parse(readFileSync('firebase-service-account.json', 'utf8'));
if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(sa) });

const mod = await import('../src/lib/firebase/image-vault.ts');
const expand = mod.expandTopicTaxonomy ?? mod.default?.expandTopicTaxonomy;

if (typeof expand !== 'function') {
  console.log('expandTopicTaxonomy is not exported — cannot test it directly.');
  process.exit(0);
}

// The style string every slide in one deck shares.
const ART_STYLE = 'clear educational textbook illustration, labeled scientific infographic, clean white background';

// Words that describe the artwork rather than the subject. A keyword that fits every picture in
// the deck cannot tell two of them apart.
const STYLE_TELLS = [
  'vibrant', 'colorful', 'detailed', 'infographic', 'illustration', 'diagram', 'poster',
  'labeled', 'clean', 'minimal', 'realistic', 'titled', 'educational', 'textbook', 'scientific',
  'background', 'white',
];

const cases = [
  ['opening slide', 'A cross-section of a leaf showing chloroplasts and stomata'],
  ['closing slide', 'A plant in sunlight with arrows showing gas exchange at the leaf surface'],
  ['unrelated',     'The Indian Ocean seen from orbit with monsoon cloud formations'],
];

let failures = 0;
const allKeywords = [];

for (const [label, prompt] of cases) {
  const result = await expand(prompt, ART_STYLE);
  const kw = result.keywords || [];
  allKeywords.push(new Set(kw));

  const leaked = kw.filter(k => STYLE_TELLS.includes(k));
  const ok = leaked.length === 0;
  if (!ok) failures++;

  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label.padEnd(14)} ${result.primaryTopic}`);
  console.log(`        keywords: ${kw.join(', ')}`);
  if (leaked.length) console.log(`        style words leaked in: ${leaked.join(', ')}`);
}

// The two photosynthesis prompts should still share subject terms — the vault is meant to reuse
// art across genuinely related slides. The unrelated one must not overlap with either.
const overlap = (a, b) => [...a].filter(t => b.has(t)).length;
const relatedOverlap = overlap(allKeywords[0], allKeywords[1]);
const unrelatedOverlap = Math.max(overlap(allKeywords[0], allKeywords[2]), overlap(allKeywords[1], allKeywords[2]));

console.log('');
console.log(`Related slides share ${relatedOverlap} keyword(s); unrelated shares ${unrelatedOverlap}.`);
// findMatchingImage requires overlap >= 2 to reuse an asset.
const separates = unrelatedOverlap < 2;
if (!separates) failures++;
console.log(separates
  ? 'PASS  an unrelated subject stays below the reuse threshold of 2.'
  : 'FAIL  an unrelated subject would still match and be handed the same image.');

console.log('');
console.log(failures === 0 ? 'All keyword checks passed.' : `${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
