import { NextRequest, NextResponse } from 'next/server';
import { gemini } from '@/lib/gemini/client';
import { findMatchingImage, saveImageToVault } from '@/lib/firebase/image-vault';

export const maxDuration = 60;

const IMAGE_MODEL = 'gemini-3.1-flash-lite-image';

/**
 * Pulls the first inline image out of a Gemini response.
 * The model may emit a leading text part (safety notes, refusals, captions) before the
 * image part, so every part must be scanned rather than assuming parts[0].
 */
function extractInlineImage(
  response: unknown
): { data: string; mimeType: string } | null {
  const candidates = (response as { candidates?: Array<{ content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> } }> })?.candidates;
  if (!candidates?.length) return null;
  for (const candidate of candidates) {
    for (const part of candidate?.content?.parts || []) {
      const data = part?.inlineData?.data;
      if (data) {
        return { data, mimeType: part.inlineData?.mimeType || 'image/png' };
      }
    }
  }
  return null;
}

function extractTextFallback(response: unknown): string {
  const candidates = (response as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }> })?.candidates;
  const parts = candidates?.[0]?.content?.parts || [];
  const text = parts.map(p => p?.text).filter(Boolean).join(' ').trim();
  const finish = candidates?.[0]?.finishReason;
  return text || (finish ? `finishReason=${finish}` : '');
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Generates an image, retrying transient failures (rate limits, empty candidates) with
 * exponential backoff. Large lesson plans fan out many image requests at once, so a single
 * 429 must not permanently blank out a diagram in the finished document.
 */
async function generateWithRetry(
  finalPrompt: string,
  attempts = 3
): Promise<{ data: string; mimeType: string }> {
  let lastError = 'Unknown image generation failure';
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const response = await gemini.models.generateContent({
        model: IMAGE_MODEL,
        contents: finalPrompt,
        config: { responseModalities: ['IMAGE'] }
      });
      const image = extractInlineImage(response);
      if (image) return image;
      lastError = `Image bytes are missing. Model returned: ${extractTextFallback(response) || 'no parts'}`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      // A hard content-policy block will not succeed on retry — fail fast.
      if (/SAFETY|PROHIBITED_CONTENT|INVALID_ARGUMENT/i.test(lastError)) break;
    }
    if (attempt < attempts - 1) await sleep(700 * Math.pow(2, attempt));
  }
  throw new Error(lastError);
}

export async function POST(req: NextRequest) {
  try {
    const { prompt, artStyle, userEmail, excludeUrls, forceNew } = await req.json();

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    const cleanPrompt = prompt.trim().slice(0, 2000);
    const cleanArtStyle = artStyle || 'modern professional presentation';
    const excludedList = Array.isArray(excludeUrls) ? excludeUrls : [];

    // 1. Check the shared educational asset vault (exact prompt + style hash match).
    //    `forceNew` is honoured only as an explicit regenerate signal from the UI — it must not
    //    be set merely because a document contains more than one image, or the vault never hits.
    if (!forceNew) {
      const cachedAsset = await findMatchingImage(cleanPrompt, cleanArtStyle, excludedList);
      if (cachedAsset?.storageUrl && !excludedList.includes(cachedAsset.storageUrl)) {
        return NextResponse.json({
          imageUrl: cachedAsset.storageUrl,
          cached: true,
          reuseCount: cachedAsset.reuseCount,
          primaryTopic: cachedAsset.primaryTopic,
          possibleTopics: cachedAsset.possibleTopics
        }, { status: 200 });
      }
    }

    // 2. Cache miss (or explicit regenerate): produce a fresh image.
    const stylePrefix = cleanArtStyle ? `[Art Style: ${cleanArtStyle}] ` : '';
    const finalPrompt = `${stylePrefix}${cleanPrompt}, educational visual, high quality, presentation slide ready, clean composition, accurate and correctly spelled labels, distinct unique details`;

    const image = await generateWithRetry(finalPrompt);

    // 3. Persist to Storage + index in Firestore. Regenerations are stored under a variant id so
    //    they never overwrite the blob an already-delivered document is pointing at.
    try {
      const storedAsset = await saveImageToVault(
        image.data,
        cleanPrompt,
        cleanArtStyle,
        userEmail,
        image.mimeType,
        forceNew ? Date.now().toString(36) : ''
      );
      return NextResponse.json({
        imageUrl: storedAsset.storageUrl,
        cached: false,
        reuseCount: storedAsset.reuseCount,
        primaryTopic: storedAsset.primaryTopic,
        possibleTopics: storedAsset.possibleTopics
      }, { status: 200 });
    } catch (saveErr) {
      console.error('Failed to save image to Firebase Storage vault:', saveErr);
      // Fall back to an inline data URI so the user still sees the diagram.
      return NextResponse.json({
        imageUrl: `data:${image.mimeType};base64,${image.data}`,
        cached: false,
        reuseCount: 1
      }, { status: 200 });
    }

  } catch (error: unknown) {
    console.error('Image Generation Error:', error);
    const message = error instanceof Error ? error.message : 'Failed to generate image';
    const status = /RESOURCE_EXHAUSTED|429|rate limit/i.test(message) ? 429 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
