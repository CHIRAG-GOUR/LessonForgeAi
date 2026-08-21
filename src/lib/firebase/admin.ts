import { initializeApp, getApps, cert, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { getAuth } from 'firebase-admin/auth';
import fs from 'fs';
import path from 'path';
import { errorMessage } from '@/lib/errors';

function getFirebaseApp() {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT;

  if (serviceAccountJson) {
    try {
      let cleanedJson = serviceAccountJson.trim();
      if (cleanedJson.startsWith('"') && cleanedJson.endsWith('"')) {
        cleanedJson = cleanedJson.substring(1, cleanedJson.length - 1);
      }
      
      const serviceAccount = JSON.parse(cleanedJson) as ServiceAccount;
      
      // The JSON file uses snake_case keys that ServiceAccount does not declare.
      const serviceAccountAny = serviceAccount as ServiceAccount & {
        private_key?: string;
        privateKey?: string;
      };
      if (serviceAccountAny.private_key) {
        serviceAccountAny.private_key = serviceAccountAny.private_key.replace(/\\n/g, '\n');
      }
      if (serviceAccountAny.privateKey) {
        serviceAccountAny.privateKey = serviceAccountAny.privateKey.replace(/\\n/g, '\n');
      }

      return initializeApp({
        credential: cert(serviceAccount),
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'skillizee-products.firebasestorage.app',
      });
    } catch (e: unknown) {
      console.error('Failed to parse FIREBASE_SERVICE_ACCOUNT env var:', e);
      throw new Error(`Failed to parse FIREBASE_SERVICE_ACCOUNT environment variable: ${errorMessage(e)}`);
    }
  }

  try {
    const filePath = path.join(process.cwd(), 'firebase-service-account.json');
    if (fs.existsSync(filePath)) {
      const fileContent = fs.readFileSync(filePath, 'utf8');
      const serviceAccount = JSON.parse(fileContent) as ServiceAccount;
      return initializeApp({
        credential: cert(serviceAccount),
        storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'skillizee-products.firebasestorage.app',
      });
    }
  } catch (e: unknown) {
    console.error('Failed to load local firebase-service-account.json:', e);
  }

  throw new Error('Firebase credentials are not configured. Set FIREBASE_SERVICE_ACCOUNT env var or place firebase-service-account.json in the project root.');
}

const app = getFirebaseApp();
export const db = getFirestore(app);
export const storage = getStorage(app);
export const authAdmin = getAuth(app);
