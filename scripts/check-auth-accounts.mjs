// Run with: node scripts/check-auth-accounts.mjs [email ...]
//
// Users live in two places: the Firestore `users` collection, which the admin console writes and
// which carries role and allowedTools, and Firebase Authentication, which holds the actual
// credentials. An account created in only the first one looks completely set up in the admin UI
// and fails at the login screen with auth/invalid-credential.

import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';

const sa = JSON.parse(readFileSync('firebase-service-account.json', 'utf8'));
if (!admin.apps.length) admin.initializeApp({ credential: admin.credential.cert(sa) });

const db = admin.firestore();
const auth = admin.auth();

const asked = process.argv.slice(2).map(e => e.toLowerCase());

const snap = await db.collection('users').get();
const firestoreUsers = snap.docs.map(d => ({ id: d.id, ...d.data() }))
  .filter(u => u.email)
  .filter(u => asked.length === 0 || asked.includes(String(u.email).toLowerCase()));

console.log(`Checking ${firestoreUsers.length} Firestore user record(s) against Firebase Auth.\n`);

let missing = 0;
let disabled = 0;

for (const u of firestoreUsers) {
  const email = String(u.email).toLowerCase();
  try {
    const rec = await auth.getUserByEmail(email);
    const flags = [];
    if (rec.disabled) { flags.push('DISABLED'); disabled++; }
    if (!rec.passwordHash && !rec.providerData.some(p => p.providerId === 'password')) {
      flags.push('no password provider (Google-only sign-in)');
    }
    console.log(`  OK       ${email.padEnd(38)} uid=${rec.uid.slice(0, 10)}… ${flags.join(', ')}`);
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      missing++;
      console.log(`  MISSING  ${email.padEnd(38)} in Firestore but has no Firebase Auth account`);
    } else {
      console.log(`  ERROR    ${email.padEnd(38)} ${err.code || err.message}`);
    }
  }
}

console.log('');
if (missing === 0 && disabled === 0) {
  console.log('Every Firestore user has a matching Firebase Auth account, so auth/invalid-credential');
  console.log('here means a wrong password rather than a missing account.');
} else {
  console.log(`${missing} account(s) exist in Firestore but not in Firebase Auth — those cannot sign in`);
  console.log(`at all, whatever password is used. ${disabled} disabled.`);
}
process.exit(0);
