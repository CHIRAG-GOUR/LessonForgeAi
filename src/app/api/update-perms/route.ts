import { NextResponse } from 'next/server';
import { getAdmins, saveAdmins } from '@/data/authStore';
import { toolsConfig } from '@/config/tools';

export async function GET(req: Request) {
  try {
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

    for (let admin of admins) {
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
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
