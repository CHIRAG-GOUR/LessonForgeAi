import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { getPersonalizedToolOrder, getUserPreferences } from '@/lib/firebase/preferences';
import { toolsConfig } from '@/config/tools';

export async function GET(req: NextRequest) {
  const authedUser = await getRequestUser(req);
  if (!authedUser) return unauthorized();

  try {
    const toolIds = toolsConfig.filter((t) => !t.hidden).map((t) => t.id);
    const [recommendations, profile] = await Promise.all([
      getPersonalizedToolOrder(authedUser.uid, toolIds),
      getUserPreferences(authedUser.uid),
    ]);
    const personalized = profile.totalLikes + profile.totalDislikes > 0;
    return NextResponse.json({ recommendations, personalized });
  } catch (e) {
    console.error('getPersonalizedToolOrder error', e);
    return NextResponse.json({ error: 'Failed to load recommendations' }, { status: 500 });
  }
}
