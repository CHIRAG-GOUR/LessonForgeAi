import { NextResponse } from 'next/server';
import { incrementUserUsage } from '@/data/authStore';
import { authAdmin } from '@/lib/firebase/admin';
import { errorMessage } from '@/lib/errors';

export async function POST(req: Request) {
  try {
    const token = req.headers.get('Authorization')?.split('Bearer ')[1];
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });

    const decodedToken = await authAdmin.verifyIdToken(token);
    const email = decodedToken.email?.toLowerCase();
    
    if (!email) {
      return NextResponse.json({ error: 'No email found in token' }, { status: 403 });
    }

    const { toolId } = await req.json();
    if (!toolId) return NextResponse.json({ error: 'Tool ID required' }, { status: 400 });

    await incrementUserUsage(email, toolId);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error('Usage Tracking Error:', error);
    return NextResponse.json({ error: errorMessage(error) || 'Failed to track usage' }, { status: 500 });
  }
}
