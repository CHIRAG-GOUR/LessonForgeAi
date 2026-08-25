import { NextResponse } from 'next/server';
import { getAdmins, saveAdmins } from '@/data/authStore';
import { toolsConfig } from '@/config/tools';
import { getRequestUser } from '@/lib/auth/verify-token';
import { errorMessage } from '@/lib/errors';

// This endpoint rewrites every teacher's tool permissions, so it is restricted to the same
// admin accounts that govern the admin panel.
const ADMIN_EMAILS = [
  'pa1@skillizee.io',
  'pa2@skillizee.io',
  'aarna@cambridgecourtgroup.com',
  'tech@skillizee.io',
  'pm@skillizee.io'
];

export async function POST(req: Request) {
  try {
    const authedUser = await getRequestUser(req);
    const email = authedUser?.email?.toLowerCase();
    if (!email || !ADMIN_EMAILS.includes(email)) {
      return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 });
    }
    const admins = await getAdmins();
    const allTools = toolsConfig.map(t => t.id);
    
    // Identify the PPT Pro tool. The user says "PPT Pro", so maybe its ID has 'ppt' or 'presentation'
    // Let's just find the tool that matches PPT or presentation
    const pptTool = toolsConfig.find(t => 
      t.id.toLowerCase().includes('ppt') || 
      t.id.toLowerCase().includes('presentation') ||
      t.name.toLowerCase().includes('ppt') ||
      t.name.toLowerCase().includes('presentation')
    );
    
    const pptToolId = pptTool?.id;

    for (const admin of admins) {
      if (admin.role === 'teacher') {
        let toolsToAllow = [...allTools];
        
        // Remove PPT tool if not PA1
        if (pptToolId && admin.teacherId !== 'PA1') {
          toolsToAllow = toolsToAllow.filter(id => id !== pptToolId);
        }
        
        admin.allowedTools = toolsToAllow;
      }
    }

    await saveAdmins(admins);

    return NextResponse.json({ 
      success: true, 
      pptToolId,
      updatedAdmins: admins 
    });
  } catch (err: unknown) {
    return NextResponse.json({ error: errorMessage(err) }, { status: 500 });
  }
}
