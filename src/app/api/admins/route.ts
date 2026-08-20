import { NextResponse } from 'next/server';
import { getAdmins, saveAdmins, getAllUserUsage } from '@/data/authStore';
import { authAdmin, db as adminDb } from '@/lib/firebase/admin';

const SUPERADMIN_EMAILS = [
  'pa1@skillizee.io',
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
  try {
    const decodedToken = await authAdmin.verifyIdToken(token);
    const email = decodedToken.email?.toLowerCase();
    if (!email) return null;

    if (SUPERADMIN_EMAILS.includes(email)) {
      return { email, role: 'superadmin' as const };
    }

    const admins = await getAdmins();
    const adminUser = admins.find(a => a.email.toLowerCase() === email);
    if (adminUser && (adminUser.role === 'superadmin' || adminUser.role === 'admin')) {
      return adminUser;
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
  return NextResponse.json({ admins, usageStats });
}

export async function POST(req: Request) {
  try {
    const callerAdmin = await getAuthorizedAdmin(req);
    if (!callerAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    
    let { email, role, allowedTools, password, teacherId, name, preContext, defaultGrade } = await req.json();
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });
    
    email = email.toLowerCase().trim();
    if (callerAdmin.role === 'admin' && role !== 'teacher') {
      role = 'teacher';
    }
    if (!password || password.length < 6) return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });

    let uid = '';
    // Automatically provision or update user in Firebase Auth
    try {
      try {
        const user = await authAdmin.getUserByEmail(email);
        uid = user.uid;
        // User exists, update password and displayName
        await authAdmin.updateUser(user.uid, {
          password: password,
          displayName: name || role || 'Teacher',
          emailVerified: true
        });
      } catch (authErr: unknown) {
        const anyErr = authErr as { code?: string; message?: string };
        if (anyErr.code === 'auth/user-not-found') {
          const newUser = await authAdmin.createUser({
            email: email,
            password: password,
            displayName: name || role || 'Teacher',
            emailVerified: true
          });
          uid = newUser.uid;
        } else {
          throw authErr;
        }
      }
    } catch (firebaseErr: unknown) {
      const anyErr = firebaseErr as { message?: string };
      console.error('Firebase provisioning error:', firebaseErr);
      return NextResponse.json({ error: 'Failed to create user in Firebase Auth: ' + (anyErr.message || 'Unknown error') }, { status: 500 });
    }

    const resolvedTools = (allowedTools && allowedTools.length > 0)
      ? allowedTools
      : (role === 'superadmin' ? ALL_TOOLS : DEFAULT_TEACHER_TOOLS);

    if (uid) {
      await adminDb.collection('users').doc(uid).set({
        uid,
        email,
        displayName: name || role || 'Teacher',
        role: role || 'teacher',
        allowedTools: resolvedTools,
        preContext: preContext || '',
        defaultGrade: defaultGrade || '',
        teacherName: name || '',
        createdAt: Date.now()
      }, { merge: true });
    }

    const admins = await getAdmins();
    const existingIndex = admins.findIndex(a => a.email.toLowerCase() === email.toLowerCase());

    const userEntry = { 
      email: email.toLowerCase(), 
      role: role || 'teacher',
      allowedTools: resolvedTools,
      teacherId: teacherId || undefined,
      name: name || undefined,
      preContext: preContext || undefined,
      defaultGrade: defaultGrade || undefined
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

    if (admin.role === 'superadmin' || SUPERADMIN_EMAILS.includes(admin.email.toLowerCase())) {
      return NextResponse.json({ error: 'Cannot delete superadmin' }, { status: 403 });
    }

    if (callerAdmin.role === 'admin' && admin.role !== 'teacher') {
      return NextResponse.json({ error: 'Admins can only delete teachers' }, { status: 403 });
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
    
    let { email, role, approvedUntil, allowedTools, preContext, defaultGrade } = await req.json();
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });

    email = email.toLowerCase().trim();
    let admins = await getAdmins();
    const adminIndex = admins.findIndex(a => a.email.toLowerCase() === email.toLowerCase());

    if (adminIndex === -1) {
      return NextResponse.json({ error: 'User not found in authorized list' }, { status: 404 });
    }

    if (callerAdmin.role === 'admin') {
      if (admins[adminIndex].role !== 'teacher') {
         return NextResponse.json({ error: 'Admins can only manage teachers' }, { status: 403 });
      }
      if (role && role !== 'teacher') {
         return NextResponse.json({ error: 'Admins can only assign teacher role' }, { status: 403 });
      }
    }

    if (role) {
       admins[adminIndex].role = role;
    }

    if (preContext !== undefined) admins[adminIndex].preContext = preContext;
    if (defaultGrade !== undefined) admins[adminIndex].defaultGrade = defaultGrade;

    if (allowedTools !== undefined) {
      admins[adminIndex].allowedTools = allowedTools;
    }

    if (approvedUntil !== undefined) {
      if (approvedUntil === null) {
        admins[adminIndex].approvedUntil = null;
      } else {
        admins[adminIndex].approvedUntil = new Date(approvedUntil).getTime();
      }
    }
    await saveAdmins(admins);

    try {
      const user = await authAdmin.getUserByEmail(email);
      await adminDb.collection('users').doc(user.uid).set({
        ...(role !== undefined && { role }),
        ...(allowedTools !== undefined && { allowedTools }),
        ...(preContext !== undefined && { preContext }),
        ...(defaultGrade !== undefined && { defaultGrade })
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
