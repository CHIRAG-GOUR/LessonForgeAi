import { db, storage } from '@/lib/firebase/admin';
import { gemini } from '@/lib/gemini/client';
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

/**
 * Check if a matching educational image already exists in the Firestore asset vault
 */
export async function findMatchingImage(
  topicOrPrompt: string,
  artStyle: string = ''
): Promise<SharedAssetRecord | null> {
  try {
    const normalizedInput = normalizeTopic(topicOrPrompt);
    const hash = createPromptHash(topicOrPrompt, artStyle);
    const collectionRef = db.collection('lessonforge_shared_assets');

    // 1. Direct hash match (Exact match)
    const exactDoc = await collectionRef.doc(hash).get();
    if (exactDoc.exists) {
      const data = exactDoc.data() as SharedAssetRecord;
      await collectionRef.doc(hash).update({
        reuseCount: (data.reuseCount || 0) + 1,
        lastUsedAt: Date.now()
      });
      return { ...data, reuseCount: (data.reuseCount || 0) + 1 };
    }

    // 2. Search by possibleTopics match (array contains normalized topic)
    if (normalizedInput.length > 3) {
      const topicMatches = await collectionRef
        .where('possibleTopics', 'array-contains', normalizedInput)
        .limit(1)
        .get();

      if (!topicMatches.empty) {
        const doc = topicMatches.docs[0];
        const data = doc.data() as SharedAssetRecord;
        await doc.ref.update({
          reuseCount: (data.reuseCount || 0) + 1,
          lastUsedAt: Date.now()
        });
        return { ...data, reuseCount: (data.reuseCount || 0) + 1 };
      }
    }

    // 3. Keyword token matching across vault
    const tokens = normalizedInput.split(' ').filter(t => t.length > 3);
    if (tokens.length > 0) {
      const primaryToken = tokens[0];
      const keywordMatches = await collectionRef
        .where('keywords', 'array-contains', primaryToken)
        .limit(5)
        .get();

      for (const doc of keywordMatches.docs) {
        const data = doc.data() as SharedAssetRecord;
        // Check overlap with remaining tokens or possible topics
        const hasTopicOverlap = data.possibleTopics?.some(pt => 
          tokens.some(t => pt.includes(t))
        );
        if (hasTopicOverlap) {
          await doc.ref.update({
            reuseCount: (data.reuseCount || 0) + 1,
            lastUsedAt: Date.now()
          });
          return { ...data, reuseCount: (data.reuseCount || 0) + 1 };
        }
      }
    }

    return null;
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
Given the following image prompt and art style, identify ALL educational topics, subject concepts, synonyms, and search keywords where this image diagram or illustration can be reused across different school grades (K-12 and College).

Image Prompt: "${prompt}"
Art Style: "${artStyle}"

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
      model: 'gemini-2.5-flash',
      contents: analysisPrompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = response.text || '';
    const parsed = JSON.parse(text);
    return {
      primaryTopic: parsed.primaryTopic || prompt.substring(0, 60),
      possibleTopics: Array.isArray(parsed.possibleTopics) ? parsed.possibleTopics.map(normalizeTopic) : [normalizeTopic(prompt)],
      keywords: Array.isArray(parsed.keywords) ? parsed.keywords.map(normalizeTopic) : [normalizeTopic(prompt)],
      educationalDomain: parsed.educationalDomain || 'General Education'
    };
  } catch (error) {
    console.warn('Failed to expand topic taxonomy with Gemini, using fallback:', error);
    const norm = normalizeTopic(prompt);
    const words = norm.split(' ').filter(w => w.length > 2);
    return {
      primaryTopic: prompt.substring(0, 60),
      possibleTopics: [norm, ...words],
      keywords: words,
      educationalDomain: 'General Education'
    };
  }
}

/**
 * Saves a newly generated image buffer to Firebase Storage and indexes it in Firestore
 */
export async function saveImageToVault(
  base64Data: string,
  prompt: string,
  artStyle: string = '',
  userEmail?: string
): Promise<SharedAssetRecord> {
  const hash = createPromptHash(prompt, artStyle);
  const buffer = Buffer.from(base64Data, 'base64');
  const filename = `shared-assets/images/${hash}_${Date.now()}.jpg`;

  // 1. Upload to Firebase Storage
  const bucket = storage.bucket();
  const file = bucket.file(filename);
  await file.save(buffer, {
    metadata: {
      contentType: 'image/jpeg',
      cacheControl: 'public, max-age=31536000',
    }
  });

  await file.makePublic();
  const storageUrl = `https://storage.googleapis.com/${bucket.name}/${file.name}`;

  // 2. Expand topics & curriculum metadata
  const taxonomy = await expandTopicTaxonomy(prompt, artStyle);

  const record: SharedAssetRecord = {
    id: hash,
    storageUrl,
    prompt,
    artStyle,
    primaryTopic: taxonomy.primaryTopic,
    possibleTopics: taxonomy.possibleTopics,
    keywords: taxonomy.keywords,
    educationalDomain: taxonomy.educationalDomain,
    reuseCount: 1,
    generatedBy: userEmail || 'system',
    createdAt: Date.now(),
    lastUsedAt: Date.now()
  };

  // 3. Save to Firestore shared assets collection
  await db.collection('lessonforge_shared_assets').doc(hash).set(record);

  return record;
}
