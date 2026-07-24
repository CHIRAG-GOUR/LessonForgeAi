import { NextResponse } from 'next/server';
import { getAdmins, saveAdmins, getAllUserUsage } from '@/data/authStore';
import { authAdmin, db as adminDb } from '@/lib/firebase/admin';

async function getAuthorizedAdmin(req: Request) {
  const token = req.headers.get('Authorization')?.split('Bearer ')[1];
  if (!token) return null;
  try {
    const decodedToken = await authAdmin.verifyIdToken(token);
    const admins = await getAdmins();
    const adminUser = admins.find(a => a.email.toLowerCase() === decodedToken.email?.toLowerCase());
    if (adminUser && (adminUser.role === 'superadmin' || adminUser.role === 'admin')) {
      return adminUser;
    }
    return null;
  } catch (e) {
    console.error('Error verifying token in getSuperAdminFromRequest:', e);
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
    
    if (callerAdmin.role === 'admin' && role !== 'teacher') {
      role = 'teacher';
    }
    if (!password || password.length < 6) return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });

    const admins = await getAdmins();
    if (admins.find(a => a.email.toLowerCase() === email.toLowerCase())) {
      return NextResponse.json({ error: 'User already exists in authorized list' }, { status: 400 });
    }

    let uid = '';
    // Automatically provision user in Firebase Auth
    try {
      try {
        const user = await authAdmin.getUserByEmail(email);
        uid = user.uid;
        // User exists, update password to the new one
        await authAdmin.updateUser(user.uid, { password: password });
      } catch (authErr: any) {
        if (authErr.code === 'auth/user-not-found') {
          const newUser = await authAdmin.createUser({
            email: email,
            password: password,
            displayName: role || 'Teacher'
          });
          uid = newUser.uid;
        } else {
          throw authErr;
        }
      }
    } catch (firebaseErr: any) {
      console.error('Firebase provisioning error:', firebaseErr);
      return NextResponse.json({ error: 'Failed to create user in Firebase Auth: ' + firebaseErr.message }, { status: 500 });
    }

    if (uid) {
      await adminDb.collection('users').doc(uid).set({
        preContext: preContext || '',
        defaultGrade: defaultGrade || '',
        teacherName: name || '',
      }, { merge: true });
    }

    admins.push({ 
      email: email.toLowerCase(), 
      role: role || 'teacher',
      allowedTools: allowedTools || [],
      teacherId: teacherId || undefined,
      name: name || undefined,
      preContext: preContext || undefined,
      defaultGrade: defaultGrade || undefined
    });
    await saveAdmins(admins);

    return NextResponse.json({ admins });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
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

    if (admin.role === 'superadmin') {
      return NextResponse.json({ error: 'Cannot delete superadmin' }, { status: 403 });
    }

    if (callerAdmin.role === 'admin' && admin.role !== 'teacher') {
      return NextResponse.json({ error: 'Admins can only delete teachers' }, { status: 403 });
    }

    admins = admins.filter(a => a.email.toLowerCase() !== email.toLowerCase());
    await saveAdmins(admins);

    return NextResponse.json({ admins });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const callerAdmin = await getAuthorizedAdmin(req);
    if (!callerAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    
    let { email, role, approvedUntil, allowedTools, preContext, defaultGrade } = await req.json();
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });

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
        ...(preContext !== undefined && { preContext }),
        ...(defaultGrade !== undefined && { defaultGrade })
      }, { merge: true });
    } catch (e) {
      console.error("Failed to update user context in Firestore:", e);
    }

    return NextResponse.json({ admins });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
