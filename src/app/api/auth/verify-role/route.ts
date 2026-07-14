import { NextResponse } from 'next/server';
import { getAdmins } from '@/data/authStore';
import { authAdmin } from '@/lib/firebase/admin';

export async function POST(req: Request) {
  try {
    const token = req.headers.get('Authorization')?.split('Bearer ')[1];
    if (!token) return NextResponse.json({ error: 'Unauthorized', allowed: false }, { status: 403 });

    const decodedToken = await authAdmin.verifyIdToken(token);
    const email = decodedToken.email?.toLowerCase();
    
    if (!email) {
      return NextResponse.json({ error: 'No email found in token', allowed: false }, { status: 403 });
    }

    const admins = await getAdmins();
    const userRoleDoc = admins.find(a => a.email.toLowerCase() === email);

    if (!userRoleDoc) {
      return NextResponse.json({ error: 'User is not authorized by the administrator.', allowed: false }, { status: 403 });
    }

    // Check if access is expired
    if (userRoleDoc.approvedUntil && userRoleDoc.approvedUntil < Date.now()) {
      return NextResponse.json({ error: 'Your access has expired. Please contact the administrator.', allowed: false }, { status: 403 });
    }

    return NextResponse.json({ 
      allowed: true, 
      role: userRoleDoc.role,
      allowedTools: userRoleDoc.allowedTools || []
    });
  } catch (error: any) {
    console.error('Role Verification Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to verify role', allowed: false }, { status: 500 });
  }
}
