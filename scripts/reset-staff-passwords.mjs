// Run with: node scripts/reset-staff-passwords.mjs
//
// Sets a known password on the accounts that actually exist in Firebase Authentication.
//
// Only accounts already present in Firebase Auth are touched. The Firestore `users` collection
// holds many more records, but a record there is a profile, not a credential — most have no Auth
// account at all, which is why they fail login with auth/invalid-credential. This script does not
// create accounts; provisioning is a separate decision.

import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';

const NEW_PASSWORD = 'Skillizee@123';

const sa = JSON.parse(readFileSync('firebase-service-account.json', 'utf8'));
if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(sa) });

const db = admin.firestore();
const auth = admin.auth();

const snap = await db.collection('users').get();
const emails = [...new Set(
  snap.docs.map(d => d.data().email).filter(Boolean).map(e => String(e).toLowerCase())
)].sort();

let reset = 0;
let skipped = 0;
const failures = [];

for (const email of emails) {
  let record;
  try {
    record = await auth.getUserByEmail(email);
  } catch (err) {
    if (err.code === 'auth/user-not-found') { skipped++; continue; }
    failures.push([email, err.code || err.message]);
    continue;
  }

  try {
    await auth.updateUser(record.uid, { password: NEW_PASSWORD });
    reset++;
    console.log(`  reset   ${email}`);
  } catch (err) {
    failures.push([email, err.code || err.message]);
    console.log(`  FAILED  ${email}  ${err.code || err.message}`);
  }
}

console.log('');
console.log(`${reset} password(s) reset. ${skipped} record(s) had no Firebase Auth account and were left alone.`);
if (failures.length) {
  console.log(`${failures.length} failure(s):`);
  for (const [email, reason] of failures) console.log(`  ${email}: ${reason}`);
}
process.exit(failures.length ? 1 : 0);
