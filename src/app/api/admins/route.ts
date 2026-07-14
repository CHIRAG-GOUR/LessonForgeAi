import { NextResponse } from 'next/server';
import { getAdmins, saveAdmins, getAllUserUsage } from '@/data/authStore';
import { authAdmin } from '@/lib/firebase/admin';

async function getSuperAdminFromRequest(req: Request) {
  const token = req.headers.get('Authorization')?.split('Bearer ')[1];
  if (!token) return null;
  try {
    const decodedToken = await authAdmin.verifyIdToken(token);
    const admins = await getAdmins();
    const adminUser = admins.find(a => a.email.toLowerCase() === decodedToken.email?.toLowerCase());
    if (adminUser && adminUser.role === 'superadmin') {
      return adminUser;
    }
    return null;
  } catch (e) {
    console.error('Error verifying token in getSuperAdminFromRequest:', e);
    return null;
  }
}

export async function GET(req: Request) {
  const superAdmin = await getSuperAdminFromRequest(req);
  if (!superAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  const admins = await getAdmins();
  const usageStats = await getAllUserUsage();
  return NextResponse.json({ admins, usageStats });
}

export async function POST(req: Request) {
  try {
    const superAdmin = await getSuperAdminFromRequest(req);
    if (!superAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    
    const { email, role, allowedTools, password } = await req.json();
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });
    if (!password || password.length < 6) return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 });

    const admins = await getAdmins();
    if (admins.find(a => a.email.toLowerCase() === email.toLowerCase())) {
      return NextResponse.json({ error: 'User already exists in authorized list' }, { status: 400 });
    }

    // Automatically provision user in Firebase Auth
    try {
      try {
        const user = await authAdmin.getUserByEmail(email);
        // User exists, update password to the new one
        await authAdmin.updateUser(user.uid, { password: password });
      } catch (authErr: any) {
        if (authErr.code === 'auth/user-not-found') {
          await authAdmin.createUser({
            email: email,
            password: password,
            displayName: role || 'Teacher'
          });
        } else {
          throw authErr;
        }
      }
    } catch (firebaseErr: any) {
      console.error('Firebase provisioning error:', firebaseErr);
      return NextResponse.json({ error: 'Failed to create user in Firebase Auth: ' + firebaseErr.message }, { status: 500 });
    }

    admins.push({ 
      email: email.toLowerCase(), 
      role: role || 'teacher',
      allowedTools: allowedTools || []
    });
    await saveAdmins(admins);

    return NextResponse.json({ admins });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const superAdmin = await getSuperAdminFromRequest(req);
    if (!superAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    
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

    admins = admins.filter(a => a.email.toLowerCase() !== email.toLowerCase());
    await saveAdmins(admins);

    return NextResponse.json({ admins });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const superAdmin = await getSuperAdminFromRequest(req);
    if (!superAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    
    const { email, role, approvedUntil, allowedTools } = await req.json();
    if (!email) return NextResponse.json({ error: 'Email required' }, { status: 400 });

    let admins = await getAdmins();
    const adminIndex = admins.findIndex(a => a.email.toLowerCase() === email.toLowerCase());

    if (adminIndex === -1) {
      return NextResponse.json({ error: 'User not found in authorized list' }, { status: 404 });
    }

    if (role) {
       admins[adminIndex].role = role;
    }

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

    return NextResponse.json({ admins });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
