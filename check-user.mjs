import { readFileSync } from 'node:fs';
import admin from 'firebase-admin';
const sa = JSON.parse(readFileSync('firebase-service-account.json','utf8'));
admin.initializeApp({ credential: admin.credential.cert(sa) });
const db = admin.firestore();
for (const email of ['pa2@skillizee.io','tech@skillizee.io']) {
  const snap = await db.collection('users').where('email','==',email).get();
  if (snap.empty) { console.log(`${email}: no user document`); continue; }
  snap.forEach(d => {
    const u = d.data();
    console.log(`${email}  role=${u.role}  allowedTools=${Array.isArray(u.allowedTools) ? `[${u.allowedTools.length}] ${u.allowedTools.join(', ')}` : u.allowedTools}`);
  });
}
process.exit(0);
