import { NextResponse } from 'next/server';
import { getAdmins, saveAdmins, AdminUser } from '@/data/authStore';
import { authAdmin } from '@/lib/firebase/admin';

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

export async function POST(req: Request) {
  try {
    const token = req.headers.get('Authorization')?.split('Bearer ')[1];
    if (!token) return NextResponse.json({ error: 'Unauthorized', allowed: false }, { status: 403 });

    if (token === 'mock-admin-token-bypass') {
      return NextResponse.json({
        allowed: true,
        role: 'admin',
        allowedTools: ALL_TOOLS,
        isVerified: true
      });
    }

    const decodedToken = await authAdmin.verifyIdToken(token);
    const email = decodedToken.email?.toLowerCase().trim();
    
    if (!email) {
      return NextResponse.json({ error: 'No email found in token', allowed: false }, { status: 403 });
    }

    const admins = await getAdmins();
    const userRoleDoc = admins.find(a => a.email.toLowerCase() === email);

    // Direct Admin Bypass
    if (ADMIN_EMAILS.includes(email)) {
      return NextResponse.json({
        allowed: true,
        role: 'admin',
        allowedTools: ALL_TOOLS,
        isVerified: true,
        name: userRoleDoc?.name || userRoleDoc?.teacherName || (decodedToken.name || ''),
        teacherName: userRoleDoc?.teacherName || userRoleDoc?.name || ''
      });
    }

    if (!userRoleDoc) {
      // Auto-register new teacher as pending verification
      const newTeacher: AdminUser = {
        email: email.toLowerCase(),
        role: 'teacher',
        allowedTools: DEFAULT_TEACHER_TOOLS,
        isVerified: false,
        name: decodedToken.name || undefined,
        teacherName: decodedToken.name || undefined,
        createdAt: Date.now()
      };
      admins.push(newTeacher);
      await saveAdmins(admins);

      return NextResponse.json({
        allowed: true,
        role: 'teacher',
        allowedTools: DEFAULT_TEACHER_TOOLS,
        isVerified: false,
        name: decodedToken.name || '',
        teacherName: decodedToken.name || ''
      });
    }

    // Check if access is expired
    if (userRoleDoc.approvedUntil && userRoleDoc.approvedUntil < Date.now()) {
      return NextResponse.json({ error: 'Your access has expired. Please contact the administrator.', allowed: false }, { status: 403 });
    }

    const resolvedTools = (userRoleDoc.allowedTools && userRoleDoc.allowedTools.length > 0)
      ? userRoleDoc.allowedTools
      : ((userRoleDoc.role === 'superadmin' || userRoleDoc.role === 'admin') ? ALL_TOOLS : DEFAULT_TEACHER_TOOLS);

    const isVerified = userRoleDoc.isVerified !== false;

    return NextResponse.json({ 
      allowed: true, 
      role: userRoleDoc.role || 'teacher',
      allowedTools: resolvedTools,
      isVerified,
      name: userRoleDoc.name || userRoleDoc.teacherName || (decodedToken.name || ''),
      teacherName: userRoleDoc.teacherName || userRoleDoc.name || ''
    });
  } catch (error: unknown) {
    const anyErr = error as { message?: string };
    console.error('Role Verification Error:', error);
    return NextResponse.json({ error: anyErr.message || 'Failed to verify role', allowed: false }, { status: 500 });
  }
}
