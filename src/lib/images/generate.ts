import { gemini } from '@/lib/gemini/client';
import { findMatchingImage, saveImageToVault } from '@/lib/firebase/image-vault';

const IMAGE_MODEL = 'gemini-3.1-flash-lite-image';

export interface GenerateImageOptions {
  prompt: string;
  artStyle?: string;
  excludeUrls?: string[];
  userEmail?: string;
  /** Explicit regenerate signal from the UI — bypasses the vault and stores a new variant. */
  forceNew?: boolean;
}

export interface GeneratedImage {
  imageUrl: string;
  cached: boolean;
  reuseCount: number;
  primaryTopic?: string;
  possibleTopics?: string[];
}

/**
 * Pulls the first inline image out of a Gemini response.
 * The model may emit a leading text part (safety notes, captions) before the image part, so
 * every part is scanned rather than assuming parts[0].
 */
function extractInlineImage(response: unknown): { data: string; mimeType: string } | null {
  const candidates = (response as {
    candidates?: Array<{ content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> } }>;
  })?.candidates;
  for (const candidate of candidates || []) {
    for (const part of candidate?.content?.parts || []) {
      const data = part?.inlineData?.data;
      if (data) return { data, mimeType: part.inlineData?.mimeType || 'image/png' };
    }
  }
  return null;
}

function extractTextFallback(response: unknown): string {
  const candidates = (response as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }>;
  })?.candidates;
  const text = (candidates?.[0]?.content?.parts || []).map(p => p?.text).filter(Boolean).join(' ').trim();
  return text || (candidates?.[0]?.finishReason ? `finishReason=${candidates[0].finishReason}` : '');
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Generates an image, retrying transient failures with exponential backoff. Large lesson plans
 * fan out many requests, so a single rate-limit response must not blank out a diagram for good.
 */
async function generateWithRetry(finalPrompt: string, attempts = 3): Promise<{ data: string; mimeType: string }> {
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

/**
 * Returns an educational image for a prompt, reusing one from the shared vault when a suitable
 * match exists and generating a fresh one otherwise.
 */
export async function generateEducationalImage(options: GenerateImageOptions): Promise<GeneratedImage> {
  const prompt = options.prompt.trim().slice(0, 2000);
  const artStyle = options.artStyle || 'modern professional presentation';
  const excludeUrls = options.excludeUrls || [];

  if (!options.forceNew) {
    const cached = await findMatchingImage(prompt, artStyle, excludeUrls);
    if (cached?.storageUrl && !excludeUrls.includes(cached.storageUrl)) {
      return {
        imageUrl: cached.storageUrl,
        cached: true,
        reuseCount: cached.reuseCount,
        primaryTopic: cached.primaryTopic,
        possibleTopics: cached.possibleTopics
      };
    }
  }

  const finalPrompt =
    `[Art Style: ${artStyle}] ${prompt}, educational visual, high quality, presentation slide ready, ` +
    `clean composition, accurate and correctly spelled labels, distinct unique details`;

  const image = await generateWithRetry(finalPrompt);

  try {
    const stored = await saveImageToVault(
      image.data,
      prompt,
      artStyle,
      options.userEmail,
      image.mimeType,
      options.forceNew ? Date.now().toString(36) : ''
    );
    return {
      imageUrl: stored.storageUrl,
      cached: false,
      reuseCount: stored.reuseCount,
      primaryTopic: stored.primaryTopic,
      possibleTopics: stored.possibleTopics
    };
  } catch (saveErr) {
    console.error('Failed to save image to Firebase Storage vault:', saveErr);
    // Fall back to an inline data URI so the teacher still sees the diagram.
    return { imageUrl: `data:${image.mimeType};base64,${image.data}`, cached: false, reuseCount: 1 };
  }
}
