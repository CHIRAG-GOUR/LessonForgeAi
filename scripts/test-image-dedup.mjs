// Run with: node --experimental-strip-types --import ./scripts/_loader/alias-hook-reg.mjs scripts/test-image-dedup.mjs
//
// The vault matches on shared keywords, so two slides about one subject in one art style resolve
// to the same stored asset. An exported deck came back with slide 1 and slide 12 carrying
// byte-identical images. The endpoint takes an `excludeUrls` list for exactly this case; nothing
// in the presentation renderers was passing one. This checks the guard actually works.

import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';

const sa = JSON.parse(readFileSync('firebase-service-account.json', 'utf8'));
if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(sa) });

const { findMatchingImage, buildSearchTokens } = await import('../src/lib/firebase/image-vault.ts');

const db = admin.firestore();

// Take a real record out of the vault and build two prompts that both point at it.
const snap = await db.collection('lessonforge_shared_assets')
  .orderBy('reuseCount', 'desc').limit(25).get();

if (snap.empty) {
  console.log('Vault is empty — nothing to test against.');
  process.exit(0);
}

// Find a record with enough keywords that two differently-worded prompts can both match it.
let subject = null;
for (const doc of snap.docs) {
  const d = doc.data();
  if ((d.keywords || []).length >= 3 && d.storageUrl && d.artStyle) { subject = d; break; }
}
if (!subject) {
  console.log('No vault record with enough keywords to exercise semantic matching.');
  process.exit(0);
}

const keywords = subject.keywords.slice(0, 4);
console.log(`Subject asset: ${subject.primaryTopic}`);
console.log(`  keywords: ${keywords.join(', ')}`);
console.log(`  style:    ${subject.artStyle}`);
console.log('');

// Two prompts phrased differently but about the same thing — exactly the shape of an opening
// slide and a closing slide on one topic.
const promptA = `A detailed view of ${keywords.join(' and ')}`;
const promptB = `An overview showing ${keywords.slice().reverse().join(' with ')}`;

console.log(`  A: "${promptA}"`);
console.log(`     tokens: ${buildSearchTokens(promptA).join(', ')}`);
console.log(`  B: "${promptB}"`);
console.log(`     tokens: ${buildSearchTokens(promptB).join(', ')}`);
console.log('');

const first = await findMatchingImage(promptA, subject.artStyle, []);
if (!first?.storageUrl) {
  console.log('No match for prompt A — cannot exercise the duplicate path.');
  process.exit(0);
}
console.log(`Prompt A matched: ${first.primaryTopic}`);

// This is the bug: a different prompt, no exclusion list, same asset back.
const second = await findMatchingImage(promptB, subject.artStyle, []);
const repeats = second?.storageUrl === first.storageUrl;
console.log(`Prompt B, no exclusion list: ${repeats ? 'SAME asset returned' : 'different asset'}`);

// And this is the fix: the same call, told what the deck has already used.
const third = await findMatchingImage(promptB, subject.artStyle, [first.storageUrl]);
const avoided = third?.storageUrl !== first.storageUrl;
console.log(`Prompt B, excluding it:      ${avoided ? (third ? 'different asset' : 'no match, so a fresh image gets generated') : 'SAME asset returned'}`);

console.log('');
if (!repeats) {
  console.log('INCONCLUSIVE  these two prompts did not collide, so the guard was not exercised.');
  process.exit(0);
}
console.log(avoided
  ? 'PASS  the duplicate reproduces without the exclusion list, and is prevented with it.'
  : 'FAIL  the exclusion list did not prevent the duplicate.');
process.exit(avoided ? 0 : 1);
