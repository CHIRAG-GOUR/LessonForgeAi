import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import { findMatchingImage, saveImageToVault } from '@/lib/firebase/image-vault';
import { DEFAULT_IMAGE_SOURCE, type ImageSource } from './source';

const IMAGE_MODEL = MODELS.image;

// 1K is the largest size that still reads crisply at A4 print width and on a classroom
// projector. Leaving the size unset let the model pick, which measured ~1s slower per diagram
// for no visible gain on the page.
const IMAGE_SIZE = '1K';

export interface GenerateImageOptions {
  prompt: string;
  artStyle?: string;
  excludeUrls?: string[];
  userEmail?: string;
  /** Explicit regenerate signal from the UI — bypasses the vault and stores a new variant. */
  forceNew?: boolean;
  /** Where pictures may come from. Defaults to generating one. */
  source?: ImageSource;
}

export interface GeneratedImage {
  /** Empty when the chosen source had nothing to offer — see `skipped`. */
  imageUrl: string;
  cached: boolean;
  reuseCount: number;
  primaryTopic?: string;
  possibleTopics?: string[];
  /**
   * Set when no image was produced *by choice* rather than by failure — the deck asked for vault
   * pictures only and none matched, or asked for no pictures at all. Callers show the slide
   * without art instead of reporting an error the teacher did not cause.
   */
  skipped?: 'no-vault-match' | 'images-disabled';
  /**
   * Resolves when the vault has finished indexing this asset for future reuse. The image is
   * already usable before this settles — callers keep it only so a serverless request can stay
   * alive long enough for the write to land.
   */
  indexing?: Promise<void>;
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
  let rateLimited = false;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const response = await gemini.models.generateContent({
        model: IMAGE_MODEL,
        contents: finalPrompt,
        config: {
          responseModalities: ['IMAGE'],
          imageConfig: { imageSize: IMAGE_SIZE }
        }
      });
      const image = extractInlineImage(response);
      if (image) return image;
      lastError = `Image bytes are missing. Model returned: ${extractTextFallback(response) || 'no parts'}`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
      // A hard content-policy block will not succeed on retry — fail fast.
      if (/SAFETY|PROHIBITED_CONTENT|INVALID_ARGUMENT/i.test(lastError)) break;
      rateLimited = /RESOURCE_EXHAUSTED|429|rate limit|quota/i.test(lastError);
    }
    if (attempt < attempts - 1) {
      // Being told to slow down needs a real pause, not the sub-second retry that suits a
      // transient blip — retrying a rate limit too quickly just spends another unit of quota on
      // the same refusal. Jitter keeps a batch that was limited together from retrying in lockstep.
      const base = rateLimited ? 4000 : 700;
      const jitter = Math.random() * 500;
      await sleep(base * Math.pow(2, attempt) + jitter);
    }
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
  const source = options.source || DEFAULT_IMAGE_SOURCE;

  // Nothing to do, and nothing to spend. Checked before the vault lookup so a text-only deck
  // costs no reads either.
  if (source === 'none') {
    return { imageUrl: '', cached: false, reuseCount: 0, skipped: 'images-disabled' };
  }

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

  // Vault-only decks stop here. Returning empty rather than falling through to generation is the
  // whole point of the setting: a teacher who chose reuse should never be billed for a render
  // because the vault happened to miss.
  if (source === 'vault') {
    return { imageUrl: '', cached: false, reuseCount: 0, skipped: 'no-vault-match' };
  }

  // Label legibility is the single most common defect in generated classroom diagrams, and the
  // negative clause is what suppresses the decorative pseudo-text these models otherwise add.
  const finalPrompt =
    `[Art Style: ${artStyle}] ${prompt}. ` +
    `Educational reference diagram suitable for a printed worksheet and a classroom projector: ` +
    `high resolution, sharp edges, generous margins, strong figure-to-ground contrast, ` +
    `every label spelled correctly in a plain sans-serif face large enough to read when the ` +
    `image is printed at half width, labels connected to what they name with thin leader lines, ` +
    `no overlapping text, no watermark, no signature, no lorem-ipsum or invented lettering, ` +
    `no cropped subject matter.`;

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
      possibleTopics: stored.possibleTopics,
      indexing: stored.indexing
    };
  } catch (saveErr) {
    console.error('Failed to save image to Firebase Storage vault:', saveErr);
    // Fall back to an inline data URI so the teacher still sees the diagram.
    return { imageUrl: `data:${image.mimeType};base64,${image.data}`, cached: false, reuseCount: 1 };
  }
}
