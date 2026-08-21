"use client";

import { auth } from '@/lib/firebase/config';

/**
 * `fetch` for this app's own API routes, with the caller's Firebase ID token attached.
 *
 * The generation endpoints spend paid model quota, so they reject anonymous callers. Every
 * client call to those routes should go through here rather than bare `fetch`.
 */
export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  let token = '';
  try {
    const currentUser = auth?.currentUser;
    if (currentUser) {
      token = await currentUser.getIdToken();
    } else if (typeof window !== 'undefined' && localStorage.getItem('mock_active_user')) {
      // The hardcoded-admin sign-in path has no Firebase session to draw a token from.
      token = 'mock-admin-token-bypass';
    }
  } catch {
    // Fall through unauthenticated; the route will answer with 401.
  }

  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);

  return fetch(input, { ...init, headers });
}
