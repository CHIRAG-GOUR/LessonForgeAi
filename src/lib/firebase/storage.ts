import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, query, where, getDocs, serverTimestamp } from 'firebase/firestore';
import { db, storage } from './config';

export interface ImageDoc {
  prompt: string;
  url: string;
  topic?: string;
  createdAt: number;
}

export async function uploadAndCacheImage(prompt: string, originalUrl: string, topic?: string): Promise<string> {
  try {
    // 1. Check if we already have this prompt in Firestore
    const q = query(collection(db, 'generated_images'), where('prompt', '==', prompt));
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      // Return the cached Firebase Storage URL
      return snapshot.docs[0].data().url;
    }

    // 2. Not cached. Fetch the image from Pollinations
    const response = await fetch(originalUrl);
    if (!response.ok) throw new Error('Failed to fetch image from source');
    const blob = await response.blob();

    // 3. Upload to Firebase Storage
    const filename = `${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;
    const storageRef = ref(storage, `presentation_images/${filename}`);
    await uploadBytes(storageRef, blob);
    const firebaseUrl = await getDownloadURL(storageRef);

    // 4. Save metadata to Firestore
    await addDoc(collection(db, 'generated_images'), {
      prompt,
      url: firebaseUrl,
      topic: topic || 'general',
      createdAt: serverTimestamp()
    });

    return firebaseUrl;
  } catch (error) {
    console.error("Image upload to Firebase failed:", error);
    // Fallback to original URL if Firebase upload fails
    return originalUrl;
  }
}
