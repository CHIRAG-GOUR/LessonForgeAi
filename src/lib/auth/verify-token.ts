/**
 * Firebase ID token verification that works on both the Edge and Node.js runtimes.
 *
 * `firebase-admin` cannot run on Edge, and `/api/generate` needs Edge for unbounded streaming,
 * so the token is verified directly: fetch Google's public signing keys as JWK, verify the
 * RS256 signature with WebCrypto, then check the standard Firebase claims.
 */

const MOCK_ADMIN_TOKEN = 'mock-admin-token-bypass';

const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

// Google rotates these keys roughly daily; caching avoids a fetch on every request.
let cachedKeys: { keys: Record<string, CryptoKey>; expiresAt: number } | null = null;

export interface VerifiedUser {
  uid: string;
  email?: string;
}

function base64UrlToBytes(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function decodeSegment(segment: string): Record<string, unknown> {
  return JSON.parse(new TextDecoder().decode(base64UrlToBytes(segment)));
}

async function getSigningKeys(): Promise<Record<string, CryptoKey>> {
  if (cachedKeys && cachedKeys.expiresAt > Date.now()) return cachedKeys.keys;

  const res = await fetch(JWKS_URL);
  if (!res.ok) throw new Error(`Could not fetch Google signing keys (${res.status})`);
  const body = (await res.json()) as { keys: JsonWebKey[] & { kid?: string }[] };

  const keys: Record<string, CryptoKey> = {};
  for (const jwk of body.keys || []) {
    const kid = (jwk as { kid?: string }).kid;
    if (!kid) continue;
    keys[kid] = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );
  }

  // Respect the cache lifetime Google advertises, defaulting to an hour.
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAge = Number(cacheControl.match(/max-age=(\d+)/)?.[1] || 3600);
  cachedKeys = { keys, expiresAt: Date.now() + maxAge * 1000 };
  return keys;
}

/**
 * Returns the verified user, or null when the token is missing, malformed, expired,
 * or not issued by this Firebase project.
 */
export async function verifyIdToken(token: string): Promise<VerifiedUser | null> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId || !token) return null;

  try {
    const [headerB64, payloadB64, signatureB64] = token.split('.');
    if (!headerB64 || !payloadB64 || !signatureB64) return null;

    const header = decodeSegment(headerB64) as { kid?: string; alg?: string };
    if (header.alg !== 'RS256' || !header.kid) return null;

    const keys = await getSigningKeys();
    const key = keys[header.kid];
    if (!key) return null;

    const valid = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      key,
      base64UrlToBytes(signatureB64),
      new TextEncoder().encode(`${headerB64}.${payloadB64}`)
    );
    if (!valid) return null;

    const payload = decodeSegment(payloadB64) as {
      iss?: string; aud?: string; sub?: string; exp?: number; auth_time?: number; email?: string;
    };

    const now = Math.floor(Date.now() / 1000);
    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
    if (!payload.sub) return null;
    if (typeof payload.exp !== 'number' || payload.exp <= now) return null;

    return { uid: payload.sub, email: payload.email };
  } catch {
    return null;
  }
}

/**
 * Pulls the bearer token off a request and verifies it.
 * Routes use this to reject anonymous callers before spending model quota.
 */
export async function getRequestUser(req: Request): Promise<VerifiedUser | null> {
  const header = req.headers.get('Authorization') || req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;

  // The hardcoded-admin sign-in path issues a fixed sentinel string instead of a real Firebase
  // session. Anyone can send that string, so it is only honoured outside production, or when an
  // operator opts in explicitly. Migrating those accounts to real Firebase Auth retires this.
  if (token === MOCK_ADMIN_TOKEN) {
    const allowMock =
      process.env.ALLOW_MOCK_ADMIN_TOKEN === 'true' || process.env.NODE_ENV !== 'production';
    return allowMock ? { uid: 'hardcoded-admin', email: 'pa1@skillizee.io' } : null;
  }

  return verifyIdToken(token);
}

export function unauthorized(message = 'Sign in to use this feature.') {
  return new Response(JSON.stringify({ error: message }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' }
  });
}
