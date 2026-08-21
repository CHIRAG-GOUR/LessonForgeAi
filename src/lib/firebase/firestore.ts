'use server';

import { db as adminDb } from '@/lib/firebase/admin';

export interface GenerationDoc {
  id?: string;
  userId: string;
  toolId: string;
  toolName: string;
  inputs: Record<string, unknown>;
  output: Record<string, unknown>;
  /** ISO string for documents written by saveGeneration; older rows may hold a Firestore Timestamp. */
  createdAt: string | number | { toDate: () => Date };
  status: 'completed' | 'failed';
}

const COLLECTION = 'lessonforge_generations';

/** Save a generation to Firestore */
export async function saveGeneration(data: Omit<GenerationDoc, 'id' | 'createdAt'>) {
  try {
    const docRef = await adminDb.collection(COLLECTION).add({
      ...data,
      createdAt: new Date().toISOString(),
    });
    return docRef.id;
  } catch (e) {
    console.error("saveGeneration error", e);
    throw e;
  }
}

/** Get all generations for a user, most recent first */
export async function getUserGenerations(userId: string): Promise<GenerationDoc[]> {
  try {
    const snapshot = await adminDb.collection(COLLECTION)
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .get();
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as GenerationDoc));
  } catch (e) {
    console.error("getUserGenerations error", e);
    return [];
  }
}

/** Get a single generation by ID */
export async function getGeneration(id: string): Promise<GenerationDoc | null> {
  try {
    const snap = await adminDb.collection(COLLECTION).doc(id).get();
    if (!snap.exists) return null;
    return { id: snap.id, ...snap.data() } as GenerationDoc;
  } catch (e) {
    console.error("getGeneration error", e);
    return null;
  }
}

/** Update an existing generation by ID */
export async function updateGeneration(id: string, partialData: Partial<GenerationDoc>) {
  try {
    await adminDb.collection(COLLECTION).doc(id).set(partialData, { merge: true });
  } catch (e) {
    console.error("updateGeneration error", e);
  }
}

