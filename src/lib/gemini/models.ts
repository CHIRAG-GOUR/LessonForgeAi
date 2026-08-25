/**
 * Central registry of the Gemini models this app runs on.
 *
 * Model ids were previously repeated across nine call sites, so an upgrade meant hunting them
 * down one by one and the slow default silently spread to new code. Naming them by *role* keeps
 * the choice deliberate: a six-second reasoning model is the right answer for a grounded fact
 * check and the wrong one for a background metadata lookup.
 *
 * Every entry can be overridden per-environment without a redeploy of the code.
 */
export const MODELS = {
  /**
   * Long structured documents streamed to the browser.
   *
   * Stays on 2.5-flash deliberately. `gemini-3.7-flash` benchmarks faster in isolation
   * (~38% lower wall clock, though largely because it writes ~39% less), but with
   * `thinkingBudget: 0` it degenerates into a repetition loop on the full LessonForge prompt —
   * observed emitting 83k characters of one repeated sentence inside a single worksheet field.
   * Re-evaluate with a non-zero thinking budget before changing this; `GEMINI_MODEL` overrides
   * it for an A/B without a code change.
   */
  document: process.env.GEMINI_MODEL || 'gemini-2.5-flash',

  /**
   * Short, latency-sensitive helper calls: support chat, vault taxonomy, health checks.
   * Measured against this key, `gemini-3.1-flash-lite` answers a taxonomy lookup in ~1.3s
   * where `gemini-2.5-flash` needs ~6s for the same JSON.
   */
  fast: process.env.GEMINI_FAST_MODEL || 'gemini-3.1-flash-lite',

  /** Grounded reasoning where accuracy outranks latency — the fact checker. */
  reasoning: process.env.GEMINI_REASONING_MODEL || 'gemini-2.5-pro',

  /** Educational diagrams and slide art. */
  image: process.env.GEMINI_IMAGE_MODEL || 'gemini-3.1-flash-lite-image',
} as const;
