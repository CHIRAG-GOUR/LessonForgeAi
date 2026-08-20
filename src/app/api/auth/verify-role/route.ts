import { NextResponse } from 'next/server';
import { getAdmins } from '@/data/authStore';
import { authAdmin } from '@/lib/firebase/admin';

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

export async function POST(req: Request) {
  try {
    const token = req.headers.get('Authorization')?.split('Bearer ')[1];
    if (!token) return NextResponse.json({ error: 'Unauthorized', allowed: false }, { status: 403 });

    const decodedToken = await authAdmin.verifyIdToken(token);
    const email = decodedToken.email?.toLowerCase().trim();
    
    if (!email) {
      return NextResponse.json({ error: 'No email found in token', allowed: false }, { status: 403 });
    }

    // Direct Superadmin Bypass
    if (SUPERADMIN_EMAILS.includes(email)) {
      return NextResponse.json({
        allowed: true,
        role: 'superadmin',
        allowedTools: ALL_TOOLS
      });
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

    const resolvedTools = (userRoleDoc.allowedTools && userRoleDoc.allowedTools.length > 0)
      ? userRoleDoc.allowedTools
      : (userRoleDoc.role === 'superadmin' ? ALL_TOOLS : DEFAULT_TEACHER_TOOLS);

    return NextResponse.json({ 
      allowed: true, 
      role: userRoleDoc.role || 'teacher',
      allowedTools: resolvedTools
    });
  } catch (error: unknown) {
    const anyErr = error as { message?: string };
    console.error('Role Verification Error:', error);
    return NextResponse.json({ error: anyErr.message || 'Failed to verify role', allowed: false }, { status: 500 });
  }
}
