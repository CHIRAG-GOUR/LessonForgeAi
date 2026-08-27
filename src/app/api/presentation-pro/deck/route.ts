import { NextRequest } from 'next/server';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { errorMessage } from '@/lib/errors';
import { getGeneration, updateGeneration } from '@/lib/firebase/firestore';

export const maxDuration = 30;

/**
 * Saves the working deck against its generation.
 *
 * Goes through a route with an ownership check rather than calling `updateGeneration` from the
 * browser directly. That Server Action writes to any document id it is given, so calling it from
 * the client would let anyone overwrite anyone's deck — a hole worth not widening for the sake of
 * an autosave.
 */
export async function POST(req: NextRequest) {
  try {
    const authedUser = await getRequestUser(req);
    if (!authedUser) return unauthorized();

    const { generationId, deck } = await req.json();

    if (typeof generationId !== 'string' || !generationId) {
      return new Response(JSON.stringify({ error: 'Missing generation id' }), { status: 400 });
    }
    if (!deck || typeof deck !== 'object') {
      return new Response(JSON.stringify({ error: 'Missing deck' }), { status: 400 });
    }

    const existing = await getGeneration(generationId);
    if (!existing) {
      return new Response(JSON.stringify({ error: 'No such generation' }), { status: 404 });
    }

    // Matched on both, because a document written before userEmail was recorded has only the uid,
    // and one written by the mock admin session has only the email.
    const ownsIt =
      (existing.userId && existing.userId === authedUser.uid) ||
      (existing.userEmail && authedUser.email &&
        existing.userEmail.toLowerCase() === authedUser.email.toLowerCase());

    if (!ownsIt) {
      // Deliberately the same answer as a missing document: telling a caller that a deck exists
      // but is not theirs is itself a disclosure.
      return new Response(JSON.stringify({ error: 'No such generation' }), { status: 404 });
    }

    await updateGeneration(generationId, { deck });

    return new Response(JSON.stringify({ saved: true, at: new Date().toISOString() }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('Deck save error:', error);
    return new Response(JSON.stringify({ error: errorMessage(error) || 'Could not save the deck' }), { status: 500 });
  }
}
