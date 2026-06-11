import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  getDocs,
  doc,
  getDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from './config';

export interface GenerationDoc {
  id?: string;
  userId: string;
  toolId: string;
  toolName: string;
  inputs: Record<string, any>;
  output: any;
  createdAt: Timestamp | any;
  status: 'completed' | 'failed';
}

const COLLECTION = 'lessonforge_generations';

/** Save a generation to Firestore */
export async function saveGeneration(data: Omit<GenerationDoc, 'id' | 'createdAt'>) {
  const docRef = await addDoc(collection(db, COLLECTION), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

/** Get all generations for a user, most recent first */
export async function getUserGenerations(userId: string): Promise<GenerationDoc[]> {
  const q = query(
    collection(db, COLLECTION),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc')
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as GenerationDoc));
}

/** Get a single generation by ID */
export async function getGeneration(id: string): Promise<GenerationDoc | null> {
  const snap = await getDoc(doc(db, COLLECTION, id));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as GenerationDoc;
}

/** Update an existing generation by ID */
export async function updateGeneration(id: string, partialData: Partial<GenerationDoc>) {
  const { updateDoc } = await import('firebase/firestore');
  await updateDoc(doc(db, COLLECTION, id), partialData);
}
