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

/**
 * The Admin SDK is resolved on first use, not on import.
 *
 * `const app = getFirebaseApp()` at module scope meant an environment without credentials threw
 * the moment *anything* imported this file — and fourteen modules do, including `data/users` and
 * `firebase/firestore`, which the tools page imports. So a missing service account did not
 * degrade one feature, it returned an opaque HTML 500 for the whole page and every API route
 * that touched it, before a single line of their own code ran.
 *
 * Deferring resolution to first property access moves the failure inside the call sites, which
 * already handle it: the vault lookup falls back to "no match", the vault save falls back to an
 * inline data URI, and the feedback lookup falls back to null. The same lazy-proxy shape as
 * `lib/gemini/client.ts`, for the same reason.
 */

type AdminApp = ReturnType<typeof getFirebaseApp>;
let cachedApp: AdminApp | null = null;

function app(): AdminApp {
  if (!cachedApp) cachedApp = getFirebaseApp();
  return cachedApp;
}

/** True when the Admin SDK can actually be initialised in this environment. */
export function isFirebaseAdminConfigured(): boolean {
  try {
    app();
    return true;
  } catch {
    return false;
  }
}

/**
 * Defers `resolve()` until a property is read, keeping `this` bound to the real instance so
 * getters and private fields resolve against it rather than against the proxy.
 */
function lazyService<T extends object>(resolve: () => T): T {
  return new Proxy({} as T, {
    get(_target, prop) {
      const instance = resolve();
      const value = Reflect.get(instance as object, prop, instance);
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(instance) : value;
    },
    has(_target, prop) {
      return prop in (resolve() as object);
    },
    getPrototypeOf() {
      return Object.getPrototypeOf(resolve() as object);
    }
  });
}

export const db = lazyService(() => getFirestore(app()));
export const storage = lazyService(() => getStorage(app()));
export const authAdmin = lazyService(() => getAuth(app()));
