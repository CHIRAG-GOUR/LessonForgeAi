import { db, storage } from '@/lib/firebase/admin';
import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import crypto from 'crypto';

export interface SharedAssetRecord {
  id: string;
  storageUrl: string;
  prompt: string;
  artStyle?: string;
  primaryTopic: string;
  possibleTopics: string[];
  keywords: string[];
  gradeLevels?: string[];
  educationalDomain?: string;
  reuseCount: number;
  generatedBy?: string;
  createdAt: number;
  lastUsedAt: number;
}

/**
 * Normalizes text to create consistent search tokens
 */
export function normalizeTopic(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Generate a deterministic hash for a prompt + style
 */
export function createPromptHash(prompt: string, artStyle: string = ''): string {
  const normalized = `${normalizeTopic(prompt)}|${normalizeTopic(artStyle)}`;
  return crypto.createHash('sha256').update(normalized).digest('hex').substring(0, 24);
}


// Words that appear in nearly every generated image prompt and would otherwise create
// meaningless matches between unrelated diagrams.
const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'this', 'that', 'from', 'into', 'a', 'an', 'of', 'on', 'in',
  'diagram', 'illustration', 'image', 'visual', 'educational', 'clean', 'background', 'white',
  'labeled', 'clear', 'high', 'quality', 'style', 'textbook', 'infographic', 'showing', 'simple'
]);

/**
 * Reduces a prompt to the distinctive terms used to look up reusable art in the vault.
 */
export function buildSearchTokens(prompt: string): string[] {
  return Array.from(
    new Set(
      normalizeTopic(prompt)
        .split(' ')
        .filter(word => word.length > 3 && !STOP_WORDS.has(word))
    )
  );
}

/**
 * Finds a reusable educational image already exists in the Firestore asset vault
 */
export async function findMatchingImage(
  topicOrPrompt: string,
  artStyle: string = '',
  excludeUrls: string[] = []
): Promise<SharedAssetRecord | null> {
  try {
    const hash = createPromptHash(topicOrPrompt, artStyle);
    const collectionRef = db.collection('lessonforge_shared_assets');

    // 1. Exact match on the prompt + style hash.
    const exactDoc = await collectionRef.doc(hash).get();
    if (exactDoc.exists) {
      const data = exactDoc.data() as SharedAssetRecord;
      // Do not reuse if already used in this same document output
      if (!data.storageUrl || !excludeUrls.includes(data.storageUrl)) {
        await collectionRef.doc(hash).update({
          reuseCount: (data.reuseCount || 0) + 1,
          lastUsedAt: Date.now()
        });
        return { ...data, reuseCount: (data.reuseCount || 0) + 1 };
      }
    }

    // 2. Semantic match on the curriculum taxonomy recorded at save time.
    //    Two teachers rarely phrase the same diagram identically ("water cycle diagram" vs
    //    "the cycle of evaporation and condensation"), so an exact-hash-only vault almost never
    //    hits across users. Matching on indexed keywords makes the shared vault actually shared.
    const searchTokens = buildSearchTokens(topicOrPrompt);
    if (searchTokens.length === 0) return null;

    // Firestore allows at most 10 values in an array-contains-any filter.
    const snapshot = await collectionRef
      .where('keywords', 'array-contains-any', searchTokens.slice(0, 10))
      .limit(25)
      .get();

    if (snapshot.empty) return null;

    const normalizedStyle = normalizeTopic(artStyle);
    let best: { record: SharedAssetRecord; score: number } | null = null;

    for (const doc of snapshot.docs) {
      const data = doc.data() as SharedAssetRecord;
      if (!data.storageUrl || excludeUrls.includes(data.storageUrl)) continue;

      // Style must match — this used to be a soft +1.5 bonus, which meant a topic-overlap hit
      // in a *different* style still won (e.g. picking a new "Visual Style" for the same prompt
      // kept returning the previous style's cached image instead of generating a new one).
      if (normalizeTopic(data.artStyle || '') !== normalizedStyle) continue;

      const candidateTokens = new Set([...(data.keywords || []), ...(data.possibleTopics || [])]);
      const overlap = searchTokens.filter(token => candidateTokens.has(token)).length;
      // Require real overlap, not a single incidental word.
      if (overlap < 2) continue;

      if (!best || overlap > best.score) best = { record: data, score: overlap };
    }

    if (!best) return null;

    await collectionRef.doc(best.record.id).update({
      reuseCount: (best.record.reuseCount || 0) + 1,
      lastUsedAt: Date.now()
    });
    return { ...best.record, reuseCount: (best.record.reuseCount || 0) + 1 };
  } catch (error) {
    console.error('Error finding matching image in asset vault:', error);
    return null;
  }
}

/**
 * Uses Gemini to extract all possible educational topics, concepts, and grades where this image can be reused
 */
export async function expandTopicTaxonomy(
  prompt: string,
  artStyle: string = ''
): Promise<{
  primaryTopic: string;
  possibleTopics: string[];
  keywords: string[];
  educationalDomain: string;
}> {
  try {
    const analysisPrompt = `
You are an expert curriculum and educational media taxonomist.
Given the following image prompt, identify ALL educational topics, subject concepts, synonyms, and search keywords where this image diagram or illustration can be reused across different school grades (K-12 and College).

Image Prompt: "${prompt}"

Describe only WHAT IS DEPICTED, never how it is drawn. Words like vibrant, colorful, detailed,
infographic, illustration, diagram, poster, labeled, clean, minimal, realistic or titled describe
the artwork rather than the subject, and every image in a deck shares them — a keyword that fits
every picture cannot tell two pictures apart, and two unrelated slides then match each other and
are handed the same image.

Respond ONLY with valid JSON in this exact structure:
{
  "primaryTopic": "short clean topic title",
  "possibleTopics": ["lowercase topic 1", "lowercase topic 2", "lowercase synonym 3", "lowercase related concept 4", "lowercase curriculum unit 5"],
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5", "keyword6"],
  "educationalDomain": "Science / Biology / History / Math / etc"
}
Ensure all items in "possibleTopics" and "keywords" are lowercase, trimmed, and free of punctuation.
`;

    const response = await gemini.models.generateContent({
      model: MODELS.fast,
      contents: analysisPrompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text || '';
    const parsed = JSON.parse(text);

    // Every slide in a deck is rendered in one art style, so any word from that style string is
    // shared by every image in the deck and cannot distinguish them. Asking the model not to use
    // them is not enough on its own — a stored record whose only distinctive keywords were
    // 'vibrant' and 'titled' was enough for two unrelated slides to match each other.
    const styleWords = new Set(normalizeTopic(artStyle || '').split(' ').filter(Boolean));
    const subjectOnly = (list: unknown): string[] =>
      Array.isArray(list)
        ? list.map(normalizeTopic).filter(term => term && !styleWords.has(term))
        : [];

    const keywords = subjectOnly(parsed.keywords);
    const possibleTopics = subjectOnly(parsed.possibleTopics);

    return {
      primaryTopic: parsed.primaryTopic || prompt.substring(0, 60),
      possibleTopics: possibleTopics.length ? possibleTopics : [normalizeTopic(prompt)],
      keywords: keywords.length ? keywords : [normalizeTopic(prompt)],
      educationalDomain: parsed.educationalDomain || 'General Education'
    };
  } catch (error) {
    console.warn('Failed to expand topic taxonomy with Gemini, using fallback:', error);
    const norm = normalizeTopic(prompt);
    // The same tokeniser the lookup uses. Splitting on spaces instead kept 'the', 'with', 'and'
    // and 'showing' as stored keywords, and two prompts sharing any two of those cleared the
    // reuse threshold — a leaf cross-section and a satellite view of the Indian Ocean matched on
    // 'with' and 'showing'. Both sides of a comparison have to filter the same way.
    const words = buildSearchTokens(prompt);
    return {
      primaryTopic: prompt.substring(0, 60),
      possibleTopics: [norm, ...words],
      keywords: words.length ? words : [norm],
      educationalDomain: 'General Education'
    };
  }
}

/**
 * Saves a newly generated image to Storage and records it in the vault.
 *
 * The Gemini taxonomy expansion used to run *before* this returned, so every diagram carried a
 * blocking metadata call — measured at a ~6s median — on top of its own ~4s render, and the
 * teacher waited on both before the picture appeared. The taxonomy only affects how well a
 * *future* document can reuse this art, so it no longer gates the URL: the record is written
 * immediately with keywords derived locally, and `indexImageTaxonomy` enriches it afterwards.
 *
 * The returned `indexing` promise lets the caller keep the request alive until the enrichment
 * lands, without making the reader wait for it.
 */
export async function saveImageToVault(
  base64Data: string,
  prompt: string,
  artStyle: string = '',
  userEmail?: string,
  mimeType: string = 'image/png',
  variantKey: string = ''
): Promise<SharedAssetRecord & { indexing: Promise<void> }> {
  const hash = createPromptHash(prompt, artStyle);
  // Variants (deliberate regenerations of the same prompt) get their own doc id so a
  // regeneration never overwrites — and orphans — the blob an earlier document still references.
  const docId = variantKey ? `${hash}_${variantKey}` : hash;
  const buffer = Buffer.from(base64Data, 'base64');
  const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
  // Deterministic path keyed on the doc id: re-saving the same asset overwrites its own blob
  // in place instead of leaving an unreferenced file behind on every regeneration.
  const filename = `shared-assets/images/${docId}.${ext}`;

  const bucket = storage.bucket();
  const file = bucket.file(filename);

  // The upload and the "what has this doc got already" read do not depend on each other.
  const [, existing] = await Promise.all([
    file.save(buffer, {
      metadata: {
        contentType: mimeType,
        cacheControl: 'public, max-age=31536000, immutable',
      }
    }),
    db.collection('lessonforge_shared_assets').doc(docId).get()
  ]);

  // Buckets with uniform bucket-level access reject per-object ACLs; the objects are already
  // publicly readable there, so a failure here must not fail the whole save.
  try {
    await file.makePublic();
  } catch (aclErr) {
    console.warn('makePublic skipped (likely uniform bucket-level access):', aclErr);
  }
  const storageUrl = `https://storage.googleapis.com/${bucket.name}/${file.name}`;

  const priorReuse = existing.exists ? ((existing.data() as SharedAssetRecord).reuseCount || 0) : 0;
  const priorCreatedAt = existing.exists ? ((existing.data() as SharedAssetRecord).createdAt || Date.now()) : Date.now();

  // Locally-derived tokens make the record searchable straight away. They are the same tokens
  // `findMatchingImage` searches with, so an exact-prompt reuse works without the model call.
  const localKeywords = buildSearchTokens(prompt);

  const record: SharedAssetRecord = {
    id: docId,
    storageUrl,
    prompt,
    artStyle,
    primaryTopic: prompt.substring(0, 60),
    possibleTopics: [normalizeTopic(prompt)],
    keywords: localKeywords.length ? localKeywords : [normalizeTopic(prompt)],
    educationalDomain: 'General Education',
    reuseCount: priorReuse + 1,
    generatedBy: userEmail || 'system',
    createdAt: priorCreatedAt,
    lastUsedAt: Date.now()
  };

  const docRef = db.collection('lessonforge_shared_assets').doc(docId);
  await docRef.set(record);

  return { ...record, indexing: indexImageTaxonomy(docId, prompt, artStyle) };
}

/**
 * Enriches a stored asset with the model's curriculum taxonomy so other teachers' documents can
 * find it. Runs after the image has already been handed to the reader; a failure here costs
 * future reuse quality, never the current document.
 */
export async function indexImageTaxonomy(
  docId: string,
  prompt: string,
  artStyle: string
): Promise<void> {
  try {
    const taxonomy = await expandTopicTaxonomy(prompt, artStyle);
    // Keep the locally-derived tokens alongside the model's, so a prompt-exact lookup keeps
    // working even if the model returns an unhelpfully abstract keyword set.
    const keywords = Array.from(new Set([...buildSearchTokens(prompt), ...taxonomy.keywords]));
    await db.collection('lessonforge_shared_assets').doc(docId).update({
      primaryTopic: taxonomy.primaryTopic,
      possibleTopics: taxonomy.possibleTopics,
      keywords,
      educationalDomain: taxonomy.educationalDomain
    });
  } catch (error) {
    console.warn('Vault taxonomy indexing failed (asset is still stored and reusable):', error);
  }
}
