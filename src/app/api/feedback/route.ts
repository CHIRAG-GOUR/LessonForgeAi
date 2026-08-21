import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { recordFeedback, getFeedbackState } from '@/lib/firebase/preferences';

export async function POST(req: NextRequest) {
  const authedUser = await getRequestUser(req);
  if (!authedUser) return unauthorized();

  const body = await req.json();
  const { toolId, inputs, sentiment, generationId } = body || {};

  if (!toolId || (sentiment !== 'like' && sentiment !== 'dislike')) {
    return NextResponse.json({ error: 'toolId and a valid sentiment (like/dislike) are required' }, { status: 400 });
  }

  try {
    const result = await recordFeedback({
      userId: authedUser.uid,
      toolId,
      inputs: inputs || {},
      sentiment,
      generationId: generationId || null,
    });
    return NextResponse.json(result);
  } catch (e) {
    console.error('recordFeedback error', e);
    return NextResponse.json({ error: 'Failed to record feedback' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const authedUser = await getRequestUser(req);
  if (!authedUser) return unauthorized();

  const { searchParams } = new URL(req.url);
  const toolId = searchParams.get('toolId');
  const generationId = searchParams.get('generationId');
  const inputsParam = searchParams.get('inputs');

  if (!toolId) {
    return NextResponse.json({ error: 'toolId is required' }, { status: 400 });
  }

  let inputs: Record<string, unknown> = {};
  if (inputsParam) {
    try {
      inputs = JSON.parse(inputsParam);
    } catch {
      // Malformed inputs just means we look up the generationId-only key, if any.
    }
  }

  try {
    const sentiment = await getFeedbackState(authedUser.uid, toolId, inputs, generationId);
    return NextResponse.json({ sentiment });
  } catch (e) {
    console.error('getFeedbackState error', e);
    return NextResponse.json({ error: 'Failed to load feedback state' }, { status: 500 });
  }
}
