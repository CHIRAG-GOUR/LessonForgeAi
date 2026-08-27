'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '@/lib/api-client';
import type { PresentationV2 } from '@/types/presentation-v2';

/**
 * Keeps the working deck saved against its generation.
 *
 * A generated deck used to live only in component state. Every slide's written content, its three
 * pitches, the pictures a teacher had positioned by hand and every edit they had run were thrown
 * away by a refresh, and reopening from history returned only the outline — so the whole thing
 * had to be generated again, at real cost in both minutes and spend.
 *
 * Saves are debounced, because the deck changes on every keystroke in a contentEditable and after
 * every slide finishes generating; writing each of those would be a write per character. Callers
 * also get `saveNow` for the moments worth not losing — a deck finishing, an edit being applied.
 *
 * There is deliberately no `pagehide` flush. Authenticating a request needs an ID token that only
 * arrives from a promise, and a closing page does not wait for one, so such a save would answer
 * 401 while looking like a safety net. A short debounce plus checkpoints is honest about what it
 * protects: at worst a couple of seconds of typing, never the deck.
 */

/** Long enough to collect a burst of edits, short enough that little is ever in flight. */
const DEBOUNCE_MS = 2000;

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export function useDeckAutosave(
  presentation: PresentationV2,
  generationId: string | null | undefined,
  /** Suppressed while slides are still arriving, so generation is not competing with saves. */
  enabled: boolean
) {
  const [state, setState] = useState<SaveState>('idle');
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** What was last written, so an unchanged deck is not saved again on every render. */
  const lastSaved = useRef<string>('');
  const inFlight = useRef(false);
  /** Read by `saveNow`, which must not close over a stale deck. Written in an effect rather than
   *  during render: a ref assigned while rendering is not a value React can reason about. */
  const latest = useRef(presentation);
  useEffect(() => { latest.current = presentation; }, [presentation]);

  const write = useCallback(async (deck: PresentationV2, id: string) => {
    const payload = JSON.stringify(deck);
    if (payload === lastSaved.current || inFlight.current) return;

    inFlight.current = true;
    setState('saving');
    try {
      const res = await apiFetch('/api/presentation-pro/deck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ generationId: id, deck }),
      });
      if (!res.ok) throw new Error('save rejected');
      lastSaved.current = payload;
      setState('saved');
      setSavedAt(new Date().toISOString());
    } catch {
      // Quiet by design. A failed autosave belongs in the status line, not in an alert over a
      // teacher's slide, and the next edit retries anyway.
      setState('error');
    } finally {
      inFlight.current = false;
    }
  }, []);

  useEffect(() => {
    if (!enabled || !generationId) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => write(presentation, generationId), DEBOUNCE_MS);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [presentation, generationId, enabled, write]);

  /** Saves at once, for the moments worth not losing. */
  const saveNow = useCallback(() => {
    if (!generationId) return;
    if (timer.current) clearTimeout(timer.current);
    void write(latest.current, generationId);
  }, [generationId, write]);

  return { state, savedAt, saveNow };
}
