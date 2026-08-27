'use server';

import { db as adminDb, isFirebaseAdminConfigured } from '@/lib/firebase/admin';

export interface GenerationDoc {
  id?: string;
  userId: string;
  userEmail?: string;
  teacherName?: string;
  toolId: string;
  toolName: string;
  inputs: Record<string, unknown>;
  output: Record<string, unknown>;
  /**
   * The fully generated presentation, for tools that build one.
   *
   * `output` holds the outline the model planned; this holds what the teacher actually ended up
   * with — every slide's written content, its three pitches, key terms, hand-placed pictures and
   * any edits. Those cost minutes of generation and real spend, and lived only in component
   * state, so a refresh threw them away and the teacher started again from the outline.
   */
  deck?: Record<string, unknown>;
  /** ISO string for documents written by saveGeneration; older rows may hold a Firestore Timestamp. */
  createdAt: string | number | { toDate: () => Date };
  status: 'completed' | 'failed';
}

const COLLECTION = 'lessonforge_generations';

/**
 * Save a generation to Firestore.
 *
 * Returns an empty id rather than throwing when Firebase is simply not configured for this
 * environment. A Server Action that throws answers the browser with an HTTP 500, so an
 * unconfigured deployment filled the console with failed POSTs to the tool page even though the
 * caller already treats history as optional and the document itself was never at risk.
 * A genuine write failure still throws, because that is worth surfacing.
 */
export async function saveGeneration(data: Omit<GenerationDoc, 'id' | 'createdAt'>): Promise<string> {
  if (!isFirebaseAdminConfigured()) {
    console.warn('saveGeneration skipped: Firebase Admin is not configured in this environment.');
    return '';
  }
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

/** Get all generations for a specific user, most recent first */
export async function getUserGenerations(userId: string): Promise<GenerationDoc[]> {
  try {
    let docs: GenerationDoc[] = [];
    try {
      const snapshot = await adminDb.collection(COLLECTION)
        .where('userId', '==', userId)
        .orderBy('createdAt', 'desc')
        .limit(100)
        .get();
      docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as GenerationDoc));
    } catch {
      // Fallback without orderBy in case composite index is not yet built in Firestore
      const snapshot = await adminDb.collection(COLLECTION)
        .where('userId', '==', userId)
        .get();
      docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as GenerationDoc));
      docs.sort((a, b) => {
        const timeA = new Date(typeof a.createdAt === 'object' && a.createdAt && 'toDate' in a.createdAt ? (a.createdAt as any).toDate() : a.createdAt).getTime() || 0;
        const timeB = new Date(typeof b.createdAt === 'object' && b.createdAt && 'toDate' in b.createdAt ? (b.createdAt as any).toDate() : b.createdAt).getTime() || 0;
        return timeB - timeA;
      });
    }
    return docs;
  } catch (e) {
    console.error("getUserGenerations error", e);
    return [];
  }
}

/** Get all generations across all teachers & administrators (for school-wide review) */
export async function getAllGenerations(limitCount = 200): Promise<GenerationDoc[]> {
  try {
    let docs: GenerationDoc[] = [];
    try {
      const snapshot = await adminDb.collection(COLLECTION)
        .orderBy('createdAt', 'desc')
        .limit(limitCount)
        .get();
      docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as GenerationDoc));
    } catch {
      const snapshot = await adminDb.collection(COLLECTION)
        .limit(limitCount)
        .get();
      docs = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as GenerationDoc));
      docs.sort((a, b) => {
        const timeA = new Date(typeof a.createdAt === 'object' && a.createdAt && 'toDate' in a.createdAt ? (a.createdAt as any).toDate() : a.createdAt).getTime() || 0;
        const timeB = new Date(typeof b.createdAt === 'object' && b.createdAt && 'toDate' in b.createdAt ? (b.createdAt as any).toDate() : b.createdAt).getTime() || 0;
        return timeB - timeA;
      });
    }
    return docs;
  } catch (e) {
    console.error("getAllGenerations error", e);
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
