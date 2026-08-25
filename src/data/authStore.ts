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

import fs from 'fs';
import path from 'path';

const BACKUP_FILE = path.join(process.cwd(), 'src', 'data', 'admins-backup.json');

export const DEFAULT_SYSTEM_ADMINS: AdminUser[] = [
  {
    email: 'pa1@skillizee.io',
    name: 'PA 1',
    teacherName: 'PA 1',
    role: 'admin',
    isVerified: true,
    allowedTools: [
      'lesson-forge', 'assessment-studio', 'rubric-builder', 'academic-content',
      'lesson-hook', 'worksheet-generator', 'text-proofreader', 'presentation-generator',
      'unit-plan-generator', 'letter-of-recommendation', 'project-based-learning', 'presentation-pro'
    ],
    createdAt: 1720000000000
  },
  {
    email: 'pa2@skillizee.io',
    name: 'PA 2',
    teacherName: 'PA 2',
    role: 'admin',
    isVerified: true,
    allowedTools: [
      'lesson-forge', 'assessment-studio', 'rubric-builder', 'academic-content',
      'lesson-hook', 'worksheet-generator', 'text-proofreader', 'presentation-generator',
      'unit-plan-generator', 'letter-of-recommendation', 'project-based-learning', 'presentation-pro'
    ],
    createdAt: 1720000000000
  },
  {
    email: 'aarna@cambridgecourtgroup.com',
    name: 'Aarna',
    teacherName: 'Aarna',
    role: 'admin',
    isVerified: true,
    allowedTools: [
      'lesson-forge', 'assessment-studio', 'rubric-builder', 'academic-content',
      'lesson-hook', 'worksheet-generator', 'text-proofreader', 'presentation-generator',
      'unit-plan-generator', 'letter-of-recommendation', 'project-based-learning', 'presentation-pro'
    ],
    createdAt: 1720000000000
  },
  {
    email: 'tech@skillizee.io',
    name: 'Tech Team',
    teacherName: 'Tech Team',
    role: 'admin',
    isVerified: true,
    allowedTools: [
      'lesson-forge', 'assessment-studio', 'rubric-builder', 'academic-content',
      'lesson-hook', 'worksheet-generator', 'text-proofreader', 'presentation-generator',
      'unit-plan-generator', 'letter-of-recommendation', 'project-based-learning', 'presentation-pro'
    ],
    createdAt: 1720000000000
  },
  {
    email: 'pm@skillizee.io',
    name: 'Product Manager',
    teacherName: 'Product Manager',
    role: 'admin',
    isVerified: true,
    allowedTools: [
      'lesson-forge', 'assessment-studio', 'rubric-builder', 'academic-content',
      'lesson-hook', 'worksheet-generator', 'text-proofreader', 'presentation-generator',
      'unit-plan-generator', 'letter-of-recommendation', 'project-based-learning', 'presentation-pro'
    ],
    createdAt: 1720000000000
  },
  {
    email: 'mamta@skillizee.io',
    name: 'Mamta',
    teacherName: 'Mamta',
    role: 'coordinator',
    isVerified: true,
    allowedTools: [
      'lesson-forge', 'assessment-studio', 'rubric-builder', 'academic-content',
      'lesson-hook', 'worksheet-generator', 'text-proofreader', 'presentation-generator',
      'unit-plan-generator', 'letter-of-recommendation', 'project-based-learning'
    ],
    createdAt: 1720000000000
  },
  {
    email: 'teacher@cambridgecourtgroup.com',
    name: 'Sample Teacher',
    teacherName: 'Sample Teacher',
    role: 'teacher',
    defaultGrade: '8th Grade',
    isVerified: true,
    allowedTools: [
      'lesson-forge', 'assessment-studio', 'rubric-builder', 'academic-content',
      'lesson-hook', 'worksheet-generator', 'text-proofreader', 'presentation-generator',
      'unit-plan-generator', 'letter-of-recommendation', 'project-based-learning'
    ],
    createdAt: 1720000000000
  }
];

function readLocalBackup(): AdminUser[] {
  try {
    if (fs.existsSync(BACKUP_FILE)) {
      const content = fs.readFileSync(BACKUP_FILE, 'utf8');
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Failed to read admins backup file:', e);
  }
  return [];
}

function writeLocalBackup(admins: AdminUser[]) {
  try {
    const dir = path.dirname(BACKUP_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(BACKUP_FILE, JSON.stringify(admins, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to write admins backup file:', e);
  }
}

export async function getAdmins(): Promise<AdminUser[]> {
  const map = new Map<string, AdminUser>();

  // 1. Seed with default system admins
  for (const admin of DEFAULT_SYSTEM_ADMINS) {
    map.set(admin.email.toLowerCase(), { ...admin });
  }

  // 2. Load from local backup file
  const localAdmins = readLocalBackup();
  for (const admin of localAdmins) {
    if (admin?.email) {
      const key = admin.email.toLowerCase();
      map.set(key, {
        ...(map.get(key) || {}),
        ...admin,
        role: admin.role === 'superadmin' ? 'admin' : admin.role,
        isVerified: admin.isVerified !== false // Default to verified for admin-added accounts
      });
    }
  }

  // 3. Try to merge from Firestore if available
  try {
    const doc = await db.collection(COLLECTION).doc('admins').get();
    if (doc.exists) {
      const data = doc.data();
      if (data?.admins && Array.isArray(data.admins)) {
        for (const admin of data.admins) {
          if (admin?.email) {
            const key = admin.email.toLowerCase();
            map.set(key, {
              ...(map.get(key) || {}),
              ...admin,
              role: admin.role === 'superadmin' ? 'admin' : admin.role,
              isVerified: admin.isVerified !== false
            });
          }
        }
      }
    }
  } catch (e) {
    console.warn('Firestore get admins warning (using local/fallback store):', e);
  }

  const result = Array.from(map.values());
  return result;
}

export async function saveAdmins(admins: AdminUser[]) {
  // Always update local backup first for guaranteed durability
  writeLocalBackup(admins);

  try {
    await db.collection(COLLECTION).doc('admins').set({ admins });
  } catch (e) {
    console.error('Firestore set admins error (local backup updated):', e);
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
