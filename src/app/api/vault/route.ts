import { NextRequest, NextResponse } from 'next/server';
import { db, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { buildSearchTokens, type SharedAssetRecord } from '@/lib/firebase/image-vault';

export const runtime = 'nodejs';

const PAGE_SIZE = 48;

/**
 * Lists the shared diagram vault.
 *
 * Every diagram the school has ever generated is already stored and indexed, with a running
 * `reuseCount` — but nothing surfaced it, so the only way to find an existing diagram was to
 * write a prompt close enough for the automatic matcher to hit. Browsing it directly turns the
 * vault into a library, and every reuse is a render nobody pays for twice.
 */
export async function GET(req: NextRequest) {
  const authedUser = await getRequestUser(req);
  if (!authedUser) return unauthorized();

  // Answer in JSON even when the Admin SDK is unavailable, so the page can say what is wrong
  // instead of parsing an HTML error document.
  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: 'The shared vault is not configured in this environment.', assets: [] },
      { status: 503 }
    );
  }

  const query = (req.nextUrl.searchParams.get('q') || '').trim();

  try {
    const collection = db.collection('lessonforge_shared_assets');
    let snapshot;

    if (query) {
      // The same tokens the automatic matcher uses, so what a teacher finds here is exactly
      // what a generation would have reused.
      const tokens = buildSearchTokens(query).slice(0, 10);
      if (tokens.length === 0) return NextResponse.json({ assets: [], total: 0 });
      snapshot = await collection
        .where('keywords', 'array-contains-any', tokens)
        .limit(PAGE_SIZE)
        .get();
    } else {
      snapshot = await collection.orderBy('lastUsedAt', 'desc').limit(PAGE_SIZE).get();
    }

    const assets = snapshot.docs
      .map(doc => doc.data() as SharedAssetRecord)
      .filter(record => !!record.storageUrl)
      .map(record => ({
        id: record.id,
        storageUrl: record.storageUrl,
        prompt: record.prompt,
        primaryTopic: record.primaryTopic,
        educationalDomain: record.educationalDomain,
        reuseCount: record.reuseCount || 1,
        createdAt: record.createdAt,
        lastUsedAt: record.lastUsedAt
      }))
      // A keyword query cannot also be ordered by `lastUsedAt` without a composite index, so the
      // most-reused results are surfaced here instead.
      .sort((a, b) => (b.reuseCount - a.reuseCount) || (b.lastUsedAt - a.lastUsedAt));

    return NextResponse.json({ assets, total: assets.length });
  } catch (error: unknown) {
    console.error('Vault listing failed:', error);
    return NextResponse.json(
      { error: 'Could not reach the shared vault.', assets: [] },
      { status: 500 }
    );
  }
}
