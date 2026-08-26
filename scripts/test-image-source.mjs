// Run with: node --experimental-strip-types --import ./scripts/_loader/alias-hook-reg.mjs scripts/test-image-source.mjs
//
// The image source setting only means anything if choosing "no images" or "vault only" actually
// prevents a render. A setting that still calls the image model has cost the teacher exactly what
// they were trying to avoid, so this checks the model is never reached rather than checking a
// flag was passed along.

import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';

for (const line of readFileSync('.env', 'utf8').split(String.fromCharCode(10))) {
  const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

const sa = JSON.parse(readFileSync('firebase-service-account.json', 'utf8'));
if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(sa) });

const { generateEducationalImage } = await import('../src/lib/images/generate.ts');
const { parseImageSource, DEFAULT_IMAGE_SOURCE } = await import('../src/lib/images/source.ts');

// Count calls to the image model. Anything that reaches it has spent money.
const geminiModule = await import('../src/lib/gemini/client.ts');
let renderCalls = 0;
const realGenerate = geminiModule.gemini.models.generateContent.bind(geminiModule.gemini.models);
geminiModule.gemini.models.generateContent = async (...args) => {
  renderCalls++;
  return realGenerate(...args);
};

let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};

console.log('--- parsing ---');
check(parseImageSource('none') === 'none', "'none' parses");
check(parseImageSource('vault') === 'vault', "'vault' parses");
check(parseImageSource('generated') === 'generated', "'generated' parses");
// An unrecognised value must not silently empty the deck.
check(parseImageSource('stock') === DEFAULT_IMAGE_SOURCE, "unknown value falls back to generating", `-> ${parseImageSource('stock')}`);
check(parseImageSource(undefined) === DEFAULT_IMAGE_SOURCE, 'missing value falls back to generating');

// A subject nothing in the vault can match, so 'vault' has to come back empty rather than render.
const UNMATCHABLE = `zzqx unrepeatable subject ${Date.now()} thylakoid gribbleflux apparatus`;

console.log('');
console.log('--- no images ---');
renderCalls = 0;
const off = await generateEducationalImage({ prompt: UNMATCHABLE, artStyle: 'test style', source: 'none' });
check(off.imageUrl === '', 'returns no picture');
check(off.skipped === 'images-disabled', 'reports why', `skipped=${off.skipped}`);
check(renderCalls === 0, 'never calls the image model', `calls=${renderCalls}`);

console.log('');
console.log('--- vault only, nothing to match ---');
renderCalls = 0;
const vault = await generateEducationalImage({ prompt: UNMATCHABLE, artStyle: 'test style', source: 'vault' });
check(vault.imageUrl === '', 'returns no picture rather than rendering one');
check(vault.skipped === 'no-vault-match', 'reports why', `skipped=${vault.skipped}`);
check(renderCalls === 0, 'never calls the image model', `calls=${renderCalls}`);

console.log('');
console.log('--- vault only, with a match ---');
const db = admin.firestore();
const snap = await db.collection('lessonforge_shared_assets').orderBy('reuseCount', 'desc').limit(1).get();
if (snap.empty) {
  console.log('SKIP  vault is empty, cannot exercise a hit');
} else {
  const asset = snap.docs[0].data();
  renderCalls = 0;
  const hit = await generateEducationalImage({ prompt: asset.prompt, artStyle: asset.artStyle, source: 'vault' });
  check(!!hit.imageUrl, 'returns the stored picture', hit.primaryTopic || '');
  check(hit.cached === true, 'marked as reused');
  check(renderCalls === 0, 'never calls the image model', `calls=${renderCalls}`);
}

console.log('');
console.log(failures === 0 ? 'All image-source checks passed.' : `${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
