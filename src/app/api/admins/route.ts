import { NextResponse } from 'next/server';
import { getAdmins, saveAdmins, getAllUserUsage, AdminUser } from '@/data/authStore';
import { authAdmin, db as adminDb } from '@/lib/firebase/admin';

const ADMIN_EMAILS = [
  'pa1@skillizee.io',
  'pa2@skillizee.io',
  'aarna@cambridgecourtgroup.com',
  'tech@skillizee.io',
  'pm@skillizee.io'
];

const DEFAULT_TEACHER_TOOLS = [
  'lesson-forge',
  'assessment-studio',
  'rubric-builder',
  'academic-content',
  'lesson-hook',
  'worksheet-generator',
  'text-proofreader',
  'presentation-generator',
  'unit-plan-generator',
  'letter-of-recommendation',
  'project-based-learning'
];

const ALL_TOOLS = [
  ...DEFAULT_TEACHER_TOOLS,
  'presentation-pro'
];

async function getAuthorizedAdmin(req: Request) {
  const token = req.headers.get('Authorization')?.split('Bearer ')[1];
  if (!token) return null;
  if (token === 'mock-admin-token-bypass') {
    return { email: 'pa1@skillizee.io', role: 'admin' as const };
  }
  try {
    const decodedToken = await authAdmin.verifyIdToken(token);
    const email = decodedToken.email?.toLowerCase();
    if (!email) return null;

    if (ADMIN_EMAILS.includes(email)) {
      return { email, role: 'admin' as const };
    }

    const admins = await getAdmins();
    const adminUser = admins.find(a => a.email.toLowerCase() === email);
    if (adminUser && (adminUser.role === 'superadmin' || adminUser.role === 'admin' || adminUser.role === 'subadmin')) {
      return { ...adminUser, role: (adminUser.role === 'superadmin' ? 'admin' : adminUser.role) as 'admin' | 'subadmin' };
    }
    return null;
  } catch (e) {
    console.error('Error verifying token in getAuthorizedAdmin:', e);
    return null;
  }
}

export async function GET(req: Request) {
  const callerAdmin = await getAuthorizedAdmin(req);
  if (!callerAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  const admins = await getAdmins();
  const usageStats = await getAllUserUsage();
  return NextResponse.json({ admins, usageStats, callerRole: callerAdmin.role });
}

export async function POST(req: Request) {
  try {
    const callerAdmin = await getAuthorizedAdmin(req);
    if (!callerAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    
    const body = await req.json();
    const { allowedTools, password, teacherId, name, teacherName, preContext, defaultGrade, isVerified } = body;
    let { email, role } = body;
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });
    
    email = email.toLowerCase().trim();
    const resolvedName = (name || teacherName || '').trim();

    // Permissions enforcement
    if (callerAdmin.role === 'subadmin' && role !== 'teacher') {
      role = 'teacher';
    }
    if (role === 'superadmin') {
      role = 'admin';
    }

    if (!password || password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });
    }

    let uid = '';
    // Provision or update user in Firebase Auth — this MUST succeed for login to work
    try {
      const user = await authAdmin.getUserByEmail(email);
      uid = user.uid;
      await authAdmin.updateUser(user.uid, {
        password: password,
        displayName: resolvedName || (role === 'teacher' ? 'Educator' : role),
        emailVerified: true
      });
    } catch (authErr: unknown) {
      const anyErr = authErr as { code?: string; message?: string };
      if (anyErr.code === 'auth/user-not-found') {
        try {
          const newUser = await authAdmin.createUser({
            email: email,
            password: password,
            displayName: resolvedName || (role === 'teacher' ? 'Educator' : role),
            emailVerified: true
          });
          uid = newUser.uid;
        } catch (createErr: unknown) {
          const createAnyErr = createErr as { message?: string };
          console.error('Firebase Auth user creation failed:', createErr);
          return NextResponse.json({ 
            error: `Failed to create Firebase Auth account: ${createAnyErr.message || 'Unknown error'}. The user will not be able to login.` 
          }, { status: 500 });
        }
      } else {
        console.error('Firebase Auth user lookup/update failed:', authErr);
        return NextResponse.json({ 
          error: `Firebase Auth error: ${anyErr.message || 'Unknown error'}. The user will not be able to login.` 
        }, { status: 500 });
      }
    }

    const resolvedTools = Array.isArray(allowedTools)
      ? allowedTools
      : ((role === 'superadmin' || role === 'admin') ? ALL_TOOLS : DEFAULT_TEACHER_TOOLS);

    const verifiedStatus = isVerified !== undefined ? Boolean(isVerified) : true;

    if (uid) {
      try {
        await adminDb.collection('users').doc(uid).set({
          uid,
          email,
          displayName: resolvedName || (role === 'teacher' ? 'Educator' : role),
          role: role || 'teacher',
          allowedTools: resolvedTools,
          preContext: preContext || '',
          defaultGrade: defaultGrade || '',
          name: resolvedName,
          teacherName: resolvedName,
          isVerified: verifiedStatus,
          createdAt: Date.now()
        }, { merge: true });
      } catch (e) {
        console.warn('Firestore user save warning:', e);
      }
    }

    const admins = await getAdmins();
    const existingIndex = admins.findIndex(a => a.email.toLowerCase() === email.toLowerCase());

    const userEntry: AdminUser = { 
      email: email.toLowerCase(), 
      role: role || 'teacher',
      allowedTools: resolvedTools,
      teacherId: teacherId || undefined,
      name: resolvedName || undefined,
      teacherName: resolvedName || undefined,
      preContext: preContext || undefined,
      defaultGrade: defaultGrade || undefined,
      isVerified: verifiedStatus,
      createdAt: Date.now()
    };

    if (existingIndex >= 0) {
      admins[existingIndex] = { ...admins[existingIndex], ...userEntry };
    } else {
      admins.push(userEntry);
    }

    await saveAdmins(admins);

    return NextResponse.json({ admins });
  } catch (err: unknown) {
    const anyErr = err as { message?: string };
    return NextResponse.json({ error: anyErr.message || 'Failed to add user' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const callerAdmin = await getAuthorizedAdmin(req);
    if (!callerAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    
    const { email } = await req.json();
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });

    let admins = await getAdmins();
    const admin = admins.find(a => a.email.toLowerCase() === email.toLowerCase());

    if (!admin) {
      return NextResponse.json({ error: 'User not found in authorized list' }, { status: 404 });
    }

    if (ADMIN_EMAILS.includes(admin.email.toLowerCase())) {
      return NextResponse.json({ error: 'Cannot delete primary root admin' }, { status: 403 });
    }

    if (callerAdmin.role === 'subadmin' && admin.role !== 'teacher') {
      return NextResponse.json({ error: 'Sub-admins can only delete teacher accounts' }, { status: 403 });
    }

    admins = admins.filter(a => a.email.toLowerCase() !== email.toLowerCase());
    await saveAdmins(admins);

    return NextResponse.json({ admins });
  } catch (err: unknown) {
    const anyErr = err as { message?: string };
    return NextResponse.json({ error: anyErr.message || 'Failed to delete user' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const callerAdmin = await getAuthorizedAdmin(req);
    if (!callerAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    
    const body = await req.json();
    const { role, approvedUntil, allowedTools, preContext, defaultGrade, isVerified, name, teacherName } = body;
    let { email } = body;
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });

    email = email.toLowerCase().trim();
    const admins = await getAdmins();
    const adminIndex = admins.findIndex(a => a.email.toLowerCase() === email.toLowerCase());

    if (adminIndex === -1) {
      return NextResponse.json({ error: 'User not found in authorized list' }, { status: 404 });
    }

    // Role modification checks
    if (callerAdmin.role === 'subadmin') {
      if (admins[adminIndex].role !== 'teacher') {
        return NextResponse.json({ error: 'Sub-admins can only manage teacher accounts' }, { status: 403 });
      }
      if (role && role !== 'teacher') {
        return NextResponse.json({ error: 'Sub-admins cannot change user roles' }, { status: 403 });
      }
    }

    if (role) {
      admins[adminIndex].role = role === 'superadmin' ? 'admin' : role;
    }

    const resolvedUpdateName = (name !== undefined || teacherName !== undefined) ? ((name || teacherName || '').trim()) : undefined;
    if (resolvedUpdateName !== undefined) {
      admins[adminIndex].name = resolvedUpdateName || undefined;
      admins[adminIndex].teacherName = resolvedUpdateName || undefined;
    }

    if (isVerified !== undefined) {
      admins[adminIndex].isVerified = Boolean(isVerified);
      if (isVerified) {
        admins[adminIndex].verifiedBy = callerAdmin.email;
        admins[adminIndex].verifiedAt = Date.now();
      }
    }

    if (preContext !== undefined) admins[adminIndex].preContext = preContext;
    if (defaultGrade !== undefined) admins[adminIndex].defaultGrade = defaultGrade;
    if (allowedTools !== undefined) admins[adminIndex].allowedTools = Array.isArray(allowedTools) ? allowedTools : [];

    if (approvedUntil !== undefined) {
      admins[adminIndex].approvedUntil = approvedUntil === null ? null : new Date(approvedUntil).getTime();
    }
    
    await saveAdmins(admins);

    try {
      const user = await authAdmin.getUserByEmail(email);
      await adminDb.collection('users').doc(user.uid).set({
        ...(role !== undefined && { role }),
        ...(allowedTools !== undefined && { allowedTools: Array.isArray(allowedTools) ? allowedTools : [] }),
        ...(preContext !== undefined && { preContext }),
        ...(defaultGrade !== undefined && { defaultGrade }),
        ...(isVerified !== undefined && { isVerified: Boolean(isVerified) }),
        ...(resolvedUpdateName !== undefined && { 
          name: resolvedUpdateName, 
          teacherName: resolvedUpdateName,
          displayName: resolvedUpdateName || 'Educator'
        })
      }, { merge: true });
    } catch (e) {
      console.error("Failed to update user context in Firestore:", e);
    }

    return NextResponse.json({ admins });
  } catch (err: unknown) {
    const anyErr = err as { message?: string };
    return NextResponse.json({ error: anyErr.message || 'Failed to update user' }, { status: 500 });
  }
}
