import { db } from '@/lib/firebase/admin';

export interface AdminUser {
  email: string;
  role: 'superadmin' | 'admin' | 'coordinator' | 'teacher';
  allowedTools?: string[];
  approvedUntil?: number | null;
  inviteSent?: boolean;
}

export interface AuthRequest {
  token: string;
  email: string;
  expires: number;
  approved: boolean;
}

const COLLECTION = 'lessonforge_users_access';

export async function getAdmins(): Promise<AdminUser[]> {
  const defaultAdmins: AdminUser[] = [
    { email: 'pa1@skillizee.io', role: 'superadmin' },
    { email: 'tech@skillizee.io', role: 'superadmin' }
  ];

  try {
    const doc = await db.collection(COLLECTION).doc('admins').get();
    if (doc.exists) {
      const data = doc.data();
      if (data?.admins && Array.isArray(data.admins)) {
        // Merge to ensure default superadmins are never lost
        const merged = [...data.admins];
        defaultAdmins.forEach(defAdmin => {
          if (!merged.find(a => a.email.toLowerCase() === defAdmin.email.toLowerCase())) {
            merged.push(defAdmin);
          }
        });
        return merged;
      }
    }
    return defaultAdmins;
  } catch (e) {
    console.error('Firestore get admins error:', e);
    return defaultAdmins;
  }
}

export async function saveAdmins(admins: AdminUser[]) {
  try {
    await db.collection(COLLECTION).doc('admins').set({ admins });
  } catch (e) {
    console.error('Firestore set admins error:', e);
  }
}

export async function getPendingRequests(): Promise<Record<string, AuthRequest>> {
  try {
    const doc = await db.collection(COLLECTION).doc('pendingRequests').get();
    if (doc.exists) {
      const requests = (doc.data() as Record<string, AuthRequest>) || {};
      const validRequests: Record<string, AuthRequest> = {};
      const now = Date.now();
      for (const [token, req] of Object.entries(requests)) {
        if (req && typeof req === 'object' && req.expires > now) {
          validRequests[token] = req;
        }
      }
      return validRequests;
    }
    return {};
  } catch (e) {
    console.error('Firestore get pending requests error:', e);
    return {};
  }
}

export async function savePendingRequests(requests: Record<string, AuthRequest>) {
  try {
    await db.collection(COLLECTION).doc('pendingRequests').set(requests);
  } catch (e) {
    console.error('Firestore set pending requests error:', e);
  }
}
