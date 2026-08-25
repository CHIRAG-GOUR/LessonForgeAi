import { NextRequest } from 'next/server';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';

export const runtime = 'nodejs';
export const maxDuration = 60;

/** Word refuses very large inline images; anything past this is left as a link. */
const MAX_BYTES_PER_IMAGE = 4 * 1024 * 1024;
const MAX_IMAGES = 40;
const FETCH_TIMEOUT_MS = 12000;

/**
 * Only the app's own asset host is fetched. Without this the route would fetch any URL a
 * caller supplies, turning the export helper into a server-side request proxy.
 */
const ALLOWED_HOSTS = new Set([
  'storage.googleapis.com',
  'firebasestorage.googleapis.com',
]);

function isAllowedAssetUrl(raw: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  return ALLOWED_HOSTS.has(parsed.hostname.toLowerCase());
}

async function toDataUri(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!response.ok) return null;

    const contentType = (response.headers.get('content-type') || '').split(';')[0].trim();
    if (!contentType.startsWith('image/')) return null;

    const declaredLength = Number(response.headers.get('content-length') || 0);
    if (declaredLength && declaredLength > MAX_BYTES_PER_IMAGE) return null;

    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.byteLength > MAX_BYTES_PER_IMAGE) return null;

    return `data:${contentType};base64,${bytes.toString('base64')}`;
  } catch {
    return null;
  }
}

/**
 * Turns the document's remote diagram URLs into inline `data:` URIs for export.
 *
 * Word will not reach out to the network for a picture in a document it has just been handed,
 * and a browser printing to PDF races the image loads against the print dialog. Both problems
 * disappear once the bytes are inside the file, and doing the conversion here rather than in the
 * browser avoids needing CORS headers on the asset bucket.
 *
 * Answers with a `{ [url]: dataUri }` map; a URL that could not be inlined is simply absent, and
 * the caller keeps the original link for it.
 */
export async function POST(req: NextRequest) {
  const authedUser = await getRequestUser(req);
  if (!authedUser) return unauthorized();

  let urls: unknown;
  try {
    ({ urls } = await req.json());
  } catch {
    return Response.json({ error: 'Malformed request body' }, { status: 400 });
  }

  if (!Array.isArray(urls)) {
    return Response.json({ error: 'Expected an array of image URLs' }, { status: 400 });
  }

  const unique = Array.from(
    new Set(urls.filter((u): u is string => typeof u === 'string' && isAllowedAssetUrl(u)))
  ).slice(0, MAX_IMAGES);

  const entries = await Promise.all(
    unique.map(async url => [url, await toDataUri(url)] as const)
  );

  const assets: Record<string, string> = {};
  for (const [url, dataUri] of entries) {
    if (dataUri) assets[url] = dataUri;
  }

  return Response.json({ assets });
}
