'use server';

import { db as adminDb } from '@/lib/firebase/admin';

export async function getUserProfile(uid: string) {
  try {
    const doc = await adminDb.collection('users').doc(uid).get();
    if (doc.exists) {
      return JSON.parse(JSON.stringify(doc.data()));
    }
    return null;
  } catch (e) {
    console.error('getUserProfile error', e);
    return null;
  }
}

export async function setUserProfile(uid: string, data: Record<string, unknown>) {
  try {
    await adminDb.collection('users').doc(uid).set(data, { merge: true });
    return true;
  } catch (e) {
    console.error('setUserProfile error', e);
    return false;
  }
}

export async function verifyUserAccount(uid: string, token: string) {
  try {
    const userRef = adminDb.collection('users').doc(uid);
    const userSnap = await userRef.get();

    if (!userSnap.exists) {
      return { success: false, message: 'Account not found.' };
    }

    const userData = userSnap.data() || {};

    if (userData.isVerified) {
      return { success: true, message: 'Your account is already verified! You can now log in.' };
    }

    if (userData.verificationToken !== token) {
      return { success: false, message: 'Invalid or expired verification token.' };
    }

    await userRef.update({
      isVerified: true,
      verificationToken: null
    });

    return { success: true, message: 'Your account has been successfully verified! Welcome aboard.' };
  } catch (err: unknown) {
    console.error('Verification error:', err);
    return { success: false, message: 'An error occurred during verification. Please try again.' };
  }
}
