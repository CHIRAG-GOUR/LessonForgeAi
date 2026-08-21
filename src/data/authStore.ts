import { db } from '@/lib/firebase/admin';

export interface AdminUser {
  email: string;
  role: 'superadmin' | 'admin' | 'subadmin' | 'coordinator' | 'teacher';
  allowedTools?: string[];
  approvedUntil?: number | null;
  inviteSent?: boolean;
  teacherId?: string;
  name?: string;
  teacherName?: string;
  preContext?: string;
  defaultGrade?: string;
  isVerified?: boolean;
  createdAt?: number;
  verifiedBy?: string;
  verifiedAt?: number;
}

export interface UserUsage {
  totalApiCalls: number;
  toolUsage: Record<string, number>;
  lastActive: number;
}

export interface AuthRequest {
  token: string;
  email: string;
  expires: number;
  approved: boolean;
}

const COLLECTION = 'lessonforge_users_access';

export async function getAdmins(): Promise<AdminUser[]> {
  try {
    const doc = await db.collection(COLLECTION).doc('admins').get();
    if (doc.exists) {
      const data = doc.data();
      if (data?.admins && Array.isArray(data.admins)) {
        return data.admins.map((a: AdminUser) => ({
          ...a,
          role: (a.role as any) === 'superadmin' ? 'admin' : a.role
        }));
      }
    }
    return [];
  } catch (e) {
    console.error('Firestore get admins error:', e);
    return [];
  }
}

export async function saveAdmins(admins: AdminUser[]) {
  try {
    await db.collection(COLLECTION).doc('admins').set({ admins });
  } catch (e) {
    console.error('Firestore set admins error:', e);
  }
}

export async function verifyTeacher(email: string, verifiedBy: string): Promise<boolean> {
  try {
    const admins = await getAdmins();
    const index = admins.findIndex(a => a.email.toLowerCase() === email.toLowerCase());
    if (index >= 0) {
      admins[index].isVerified = true;
      admins[index].verifiedBy = verifiedBy;
      admins[index].verifiedAt = Date.now();
      await saveAdmins(admins);
      return true;
    }
    return false;
  } catch (e) {
    console.error('Error verifying teacher:', e);
    return false;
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

export async function getUserUsage(email: string): Promise<UserUsage> {
  try {
    const doc = await db.collection('lessonforge_users_usage').doc(email.toLowerCase()).get();
    if (doc.exists) {
      return doc.data() as UserUsage;
    }
  } catch (e) {
    console.error('Error getting usage:', e);
  }
  return { totalApiCalls: 0, toolUsage: {}, lastActive: 0 };
}

export async function getAllUserUsage(): Promise<Record<string, UserUsage>> {
  try {
    const snapshot = await db.collection('lessonforge_users_usage').get();
    const usage: Record<string, UserUsage> = {};
    snapshot.forEach(doc => {
      usage[doc.id] = doc.data() as UserUsage;
    });
    return usage;
  } catch (e) {
    console.error('Error getting all usage:', e);
    return {};
  }
}

export async function incrementUserUsage(email: string, toolId: string) {
  try {
    const emailKey = email.toLowerCase();
    const docRef = db.collection('lessonforge_users_usage').doc(emailKey);
    const doc = await docRef.get();

    if (doc.exists) {
      const data = doc.data() as UserUsage;
      const currentToolCount = (data.toolUsage && data.toolUsage[toolId]) || 0;
      await docRef.update({
        totalApiCalls: (data.totalApiCalls || 0) + 1,
        [`toolUsage.${toolId}`]: currentToolCount + 1,
        lastActive: Date.now()
      });
    } else {
      await docRef.set({
        totalApiCalls: 1,
        toolUsage: { [toolId]: 1 },
        lastActive: Date.now()
      });
    }
  } catch (e) {
    console.error('Error incrementing usage:', e);
  }
}
