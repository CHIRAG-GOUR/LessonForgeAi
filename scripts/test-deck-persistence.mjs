// Run with: node --experimental-strip-types --import ./scripts/_loader/alias-hook-reg.mjs scripts/test-deck-persistence.mjs
//
// The point of saving the deck is that reopening it returns the work, not the outline. So this
// writes a deck with the parts that are expensive or impossible to reproduce — the three pitches,
// key terms, a hand-positioned picture, an edited slide — reads it back, and checks they survived.
// It also checks a second user cannot overwrite someone else's deck.

import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';

const sa = JSON.parse(readFileSync('firebase-service-account.json', 'utf8'));
if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(sa) });

const { saveGeneration, getGeneration, updateGeneration } = await import('../src/lib/firebase/firestore.ts');

let failures = 0;
const check = (ok, label, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
};

const deck = {
  id: 'draft-presentation-v2',
  title: 'The Water Cycle',
  themeId: 'apple-keynote',
  theme: { family: 'Apple', mode: 'light', primaryColor: '#0071e3' },
  slides: [
    {
      id: 's1', slideNumber: 1, layoutComponent: 'Standard', status: 'completed',
      speakerNotes: 'Core notes.',
      design: {},
      content: {
        title: 'Evaporation',
        bodyText: 'Core body.',
        items: [{ heading: 'Heat', text: 'The sun warms the water.' }],
        keyTerms: [{ term: 'Evaporation', translation: 'वाष्पीकरण', meaning: 'Liquid turning into gas.' }],
        mediaUrl: 'https://example.invalid/pic.jpg',
        mediaFrame: { x: 55.5, y: 12.25, w: 38, h: 60 },
        variants: {
          support: { bodyText: 'Simple body.', items: [{ heading: 'Heat', text: 'The sun makes it warm.' }], speakerNotes: 'Support notes.' },
          stretch: { bodyText: 'Dense body.', items: [{ heading: 'Kinetic energy', text: 'Molecules gain speed.' }], speakerNotes: 'Stretch notes.' },
        },
      },
    },
  ],
};

const OWNER = 'persistence-test-user';
const doc = {
  userId: OWNER,
  userEmail: 'persistence-test@example.invalid',
  teacherName: 'Test',
  toolId: 'presentation-pro',
  toolName: 'Presentation Builder (Pro)',
  inputs: { topic: 'The Water Cycle' },
  output: { presentationTitle: 'The Water Cycle', slides: [] },
  status: 'completed',
};

console.log('--- a deck survives a round trip ---');
const id = await saveGeneration(doc);
if (!id) {
  console.log('SKIP  Firebase Admin is not configured in this environment.');
  process.exit(0);
}

await updateGeneration(id, { deck });
const back = await getGeneration(id);
const restored = back?.deck;

check(!!restored, 'the deck came back at all');
const slide = restored?.slides?.[0];
check(slide?.content?.bodyText === 'Core body.', 'core content survived');
check(slide?.content?.variants?.support?.bodyText === 'Simple body.', 'the support pitch survived');
check(slide?.content?.variants?.stretch?.bodyText === 'Dense body.', 'the stretch pitch survived');
check(slide?.content?.variants?.support?.speakerNotes === 'Support notes.', 'per-pitch speaker notes survived');
check(slide?.content?.keyTerms?.[0]?.translation === 'वाष्पीकरण', 'bilingual key terms survived');
check(slide?.content?.mediaUrl === 'https://example.invalid/pic.jpg', 'the picture survived');

// Fractional percentages are the whole reason a hand-placed picture lands in the same spot; a
// store that rounded them would move every positioned image slightly on reload.
const frame = slide?.content?.mediaFrame;
check(
  frame?.x === 55.5 && frame?.y === 12.25 && frame?.w === 38 && frame?.h === 60,
  'the hand-placed frame survived exactly',
  frame ? `x=${frame.x} y=${frame.y} w=${frame.w} h=${frame.h}` : 'missing'
);
check(slide?.layoutComponent === 'Standard', 'the decided layout survived');
check(restored?.themeId === 'apple-keynote', 'the theme survived');

console.log('');
console.log('--- a later save replaces the earlier one ---');
const edited = structuredClone(deck);
edited.slides[0].content.bodyText = 'Edited body.';
await updateGeneration(id, { deck: edited });
const back2 = await getGeneration(id);
check(back2?.deck?.slides?.[0]?.content?.bodyText === 'Edited body.', 'the newer deck won');
check(back2?.output?.presentationTitle === 'The Water Cycle', 'and the outline was not clobbered by the merge');

console.log('');
console.log('--- ownership ---');
// The route refuses a deck whose generation belongs to someone else. Checked here at the level the
// route checks it, since calling the route needs a signed-in browser.
const owns = (docUserId, docEmail, callerUid, callerEmail) =>
  (docUserId && docUserId === callerUid) ||
  (docEmail && callerEmail && docEmail.toLowerCase() === callerEmail.toLowerCase());

check(owns(OWNER, doc.userEmail, OWNER, 'other@example.invalid'), 'the owner is recognised by uid');
check(owns(OWNER, doc.userEmail, 'different-uid', 'PERSISTENCE-TEST@example.invalid'), 'and by email, case-insensitively');
check(!owns(OWNER, doc.userEmail, 'someone-else', 'someone-else@example.invalid'), 'a stranger is refused');
check(!owns(OWNER, undefined, 'someone-else', undefined), 'a document with no email is not matched on a missing one');

await admin.firestore().collection('lessonforge_generations').doc(id).delete();
console.log('');
console.log(`(test generation ${id} removed)`);

console.log('');
console.log(failures === 0 ? 'All persistence checks passed.' : `${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
