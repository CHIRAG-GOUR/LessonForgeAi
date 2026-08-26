import { NextRequest, NextResponse } from 'next/server';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { generateEducationalImage } from '@/lib/images/generate';
import { parseImageSource } from '@/lib/images/source';

export const maxDuration = 60;

/**
 * Single-image endpoint, used by the presentation renderers and the manual
 * "AI Diagram / Visual" action. Whole-document illustration goes through
 * /api/generate-document-images instead.
 */
export async function POST(req: NextRequest) {
  try {
    const authedUser = await getRequestUser(req);
    if (!authedUser) return unauthorized();

    const { prompt, artStyle, excludeUrls, forceNew, source } = await req.json();

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    const result = await generateEducationalImage({
      prompt,
      artStyle,
      excludeUrls: Array.isArray(excludeUrls) ? excludeUrls : [],
      userEmail: authedUser.email,
      forceNew: !!forceNew,
      source: parseImageSource(source)
    });

    return NextResponse.json(result, { status: 200 });
  } catch (error: unknown) {
    console.error('Image Generation Error:', error);
    const message = error instanceof Error ? error.message : 'Failed to generate image';
    const status = /RESOURCE_EXHAUSTED|429|rate limit/i.test(message) ? 429 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
