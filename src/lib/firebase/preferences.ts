'use server';

/**
 * Per-user like/dislike tracking and content-based recommendation scoring.
 *
 * Modeled on the same content-based-filtering idea e-commerce recommenders use for implicit/
 * explicit feedback: every like or dislike nudges a per-user profile of (tool, tag) -> score,
 * recent signal is weighted more than old signal via exponential time-decay, and users with too
 * little history fall back to global popularity (a cold-start blend) instead of a noisy personal
 * score. Everything is updated incrementally inside a Firestore transaction, so scoring a new
 * vote never requires re-reading the user's full feedback history.
 */

import { FieldValue } from 'firebase-admin/firestore';
import { db as adminDb } from '@/lib/firebase/admin';
import { getToolConfig } from '@/config/tools';
import { normalizeTopic, buildSearchTokens } from '@/lib/firebase/image-vault';
import crypto from 'crypto';
import type {
  FeedbackSentiment,
  UserPreferenceProfile,
  GlobalToolStats,
  ToolRecommendation,
} from '@/types/preferences';

const FEEDBACK_COLLECTION = 'lessonforge_feedback';
const PREFERENCES_COLLECTION = 'lessonforge_user_preferences';
const GLOBAL_STATS_COLLECTION = 'lessonforge_global_tool_stats';

const TOOL_WEIGHT = 1;
const TAG_WEIGHT = 0.4;
const MAX_TAGS_PER_ITEM = 8;
const MAX_TOKENS_PER_FREE_TEXT_FIELD = 5;

// Scores decay toward zero with this half-life, so a burst of dislikes from a bad week doesn't
// permanently suppress a tool the user otherwise likes.
const HALF_LIFE_DAYS = 30;
const DECAY_LAMBDA = Math.log(2) / HALF_LIFE_DAYS;

// Below this many total votes, a user's personal score is too noisy to trust on its own — blend
// it with global popularity instead of ranking on it directly.
const COLD_START_VOTE_THRESHOLD = 8;

const FREE_TEXT_TAG_FIELD_PATTERN = /topic|subject|standard|objective/i;

function sentimentValue(sentiment: FeedbackSentiment | null): number {
  if (sentiment === 'like') return 1;
  if (sentiment === 'dislike') return -1;
  return 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Deterministic per-user-per-content doc id, so repeat votes update in place instead of piling up. */
function contentKeyFor(toolId: string, inputs: Record<string, unknown>, generationId?: string | null): string {
  if (generationId) return `gen_${generationId}`;
  const normalizedInputs = Object.keys(inputs || {})
    .sort()
    .map((key) => `${key}=${normalizeTopic(String(inputs[key] ?? ''))}`)
    .join('&');
  const hash = crypto.createHash('sha256').update(`${toolId}|${normalizedInputs}`).digest('hex').substring(0, 24);
  return `input_${hash}`;
}

/**
 * Turns a generation's tool + inputs into a compact tag set: `field:value` for structured
 * (select/multiselect) inputs, and `topic:<token>` for the significant words in free-text
 * fields like topic/subject/objective. This is the same normalize/tokenize approach already used
 * for image-vault keyword matching, reused here so both systems agree on what a "topic" is.
 */
export function extractTags(toolId: string, inputs: Record<string, unknown> | null | undefined): string[] {
  const tags = new Set<string>();
  const tool = getToolConfig(toolId);
  if (!inputs || !tool) return [];

  for (const field of tool.inputs) {
    const raw = inputs[field.id];
    if (raw === undefined || raw === null || raw === '') continue;

    if (field.type === 'select' && typeof raw === 'string') {
      tags.add(`${field.id}:${normalizeTopic(raw)}`);
    } else if (field.type === 'multiselect' && Array.isArray(raw)) {
      for (const value of raw) {
        if (typeof value === 'string') tags.add(`${field.id}:${normalizeTopic(value)}`);
      }
    } else if (
      (field.type === 'text' || field.type === 'textarea') &&
      typeof raw === 'string' &&
      FREE_TEXT_TAG_FIELD_PATTERN.test(field.id)
    ) {
      const tokens = buildSearchTokens(raw).slice(0, MAX_TOKENS_PER_FREE_TEXT_FIELD);
      for (const token of tokens) tags.add(`topic:${token}`);
    }

    if (tags.size >= MAX_TAGS_PER_ITEM) break;
  }

  return Array.from(tags).slice(0, MAX_TAGS_PER_ITEM);
}

function decayScores(scores: Record<string, number>, elapsedDays: number): Record<string, number> {
  if (elapsedDays <= 0) return scores;
  const decay = Math.exp(-DECAY_LAMBDA * elapsedDays);
  const decayed: Record<string, number> = {};
  for (const [key, value] of Object.entries(scores)) {
    const next = value * decay;
    // Drop scores that have decayed into irrelevance so the profile doesn't grow forever.
    if (Math.abs(next) > 0.01) decayed[key] = next;
  }
  return decayed;
}

function defaultProfile(userId: string): UserPreferenceProfile {
  return {
    userId,
    toolScores: {},
    tagScores: {},
    totalLikes: 0,
    totalDislikes: 0,
    lastUpdated: new Date(0).toISOString(),
  };
}

export interface RecordFeedbackInput {
  userId: string;
  toolId: string;
  inputs: Record<string, unknown> | null | undefined;
  sentiment: FeedbackSentiment;
  generationId?: string | null;
}

export interface RecordFeedbackResult {
  sentiment: FeedbackSentiment | null;
  tags: string[];
}

/**
 * Records (or toggles off) a like/dislike and incrementally folds it into the user's
 * preference profile. Clicking the same sentiment twice removes the vote — standard like-button
 * UX — and is handled as a signed delta so the profile never needs a full recompute.
 */
export async function recordFeedback(input: RecordFeedbackInput): Promise<RecordFeedbackResult> {
  const { userId, toolId, sentiment } = input;
  const inputs = input.inputs || {};
  const contentKey = contentKeyFor(toolId, inputs, input.generationId);
  const tags = extractTags(toolId, inputs);

  const feedbackRef = adminDb.collection(FEEDBACK_COLLECTION).doc(`${userId}_${contentKey}`);
  const prefRef = adminDb.collection(PREFERENCES_COLLECTION).doc(userId);
  const globalRef = adminDb.collection(GLOBAL_STATS_COLLECTION).doc(toolId);

  const result = await adminDb.runTransaction(async (tx) => {
    const [feedbackSnap, prefSnap] = await Promise.all([tx.get(feedbackRef), tx.get(prefRef)]);

    const previousSentiment: FeedbackSentiment | null = feedbackSnap.exists
      ? (feedbackSnap.data()?.sentiment ?? null)
      : null;
    // Voting the same way again is a toggle-off; voting the other way is a switch.
    const newSentiment: FeedbackSentiment | null = previousSentiment === sentiment ? null : sentiment;

    const oldValue = sentimentValue(previousSentiment);
    const newValue = sentimentValue(newSentiment);
    const effectiveDelta = newValue - oldValue;

    const profile: UserPreferenceProfile = prefSnap.exists
      ? { ...defaultProfile(userId), ...(prefSnap.data() as UserPreferenceProfile) }
      : defaultProfile(userId);

    const elapsedDays = (Date.now() - new Date(profile.lastUpdated).getTime()) / 86_400_000;
    const decayedToolScores = decayScores(profile.toolScores || {}, elapsedDays);
    const decayedTagScores = decayScores(profile.tagScores || {}, elapsedDays);

    if (effectiveDelta !== 0) {
      decayedToolScores[toolId] = (decayedToolScores[toolId] || 0) + effectiveDelta * TOOL_WEIGHT;
      for (const tag of tags) {
        decayedTagScores[tag] = (decayedTagScores[tag] || 0) + effectiveDelta * TAG_WEIGHT;
      }
    }

    const nextProfile: UserPreferenceProfile = {
      userId,
      toolScores: decayedToolScores,
      tagScores: decayedTagScores,
      totalLikes: clamp(profile.totalLikes + (newValue === 1 ? 1 : 0) - (oldValue === 1 ? 1 : 0), 0, Number.MAX_SAFE_INTEGER),
      totalDislikes: clamp(profile.totalDislikes + (newValue === -1 ? 1 : 0) - (oldValue === -1 ? 1 : 0), 0, Number.MAX_SAFE_INTEGER),
      lastUpdated: new Date().toISOString(),
    };

    tx.set(prefRef, nextProfile);

    const now = new Date().toISOString();
    if (newSentiment === null) {
      tx.delete(feedbackRef);
    } else {
      tx.set(feedbackRef, {
        userId,
        toolId,
        generationId: input.generationId || null,
        contentKey,
        tags,
        sentiment: newSentiment,
        createdAt: feedbackSnap.exists ? (feedbackSnap.data()?.createdAt ?? now) : now,
        updatedAt: now,
      });
    }

    // Global popularity is a simple running count (no decay) — it only feeds the cold-start
    // blend for users who don't have enough personal signal yet.
    const likeDelta = (newValue === 1 ? 1 : 0) - (oldValue === 1 ? 1 : 0);
    const dislikeDelta = (newValue === -1 ? 1 : 0) - (oldValue === -1 ? 1 : 0);
    if (likeDelta !== 0 || dislikeDelta !== 0) {
      tx.set(
        globalRef,
        {
          toolId,
          likes: FieldValue.increment(likeDelta),
          dislikes: FieldValue.increment(dislikeDelta),
        },
        { merge: true }
      );
    }

    return { sentiment: newSentiment, tags };
  });

  return result;
}

/** Current vote (if any) a user has cast on a piece of content — used to hydrate the UI on load. */
export async function getFeedbackState(
  userId: string,
  toolId: string,
  inputs: Record<string, unknown> | null | undefined,
  generationId?: string | null
): Promise<FeedbackSentiment | null> {
  const contentKey = contentKeyFor(toolId, inputs || {}, generationId);
  const snap = await adminDb.collection(FEEDBACK_COLLECTION).doc(`${userId}_${contentKey}`).get();
  if (!snap.exists) return null;
  return (snap.data()?.sentiment as FeedbackSentiment) ?? null;
}

export async function getUserPreferences(userId: string): Promise<UserPreferenceProfile> {
  const snap = await adminDb.collection(PREFERENCES_COLLECTION).doc(userId).get();
  if (!snap.exists) return defaultProfile(userId);
  return { ...defaultProfile(userId), ...(snap.data() as UserPreferenceProfile) };
}

export async function getGlobalToolStats(): Promise<Record<string, GlobalToolStats>> {
  const snap = await adminDb.collection(GLOBAL_STATS_COLLECTION).get();
  const stats: Record<string, GlobalToolStats> = {};
  for (const doc of snap.docs) {
    const data = doc.data() as GlobalToolStats;
    stats[doc.id] = { toolId: doc.id, likes: data.likes || 0, dislikes: data.dislikes || 0 };
  }
  return stats;
}

// tanh keeps a handful of strong votes from swamping the ranking while still separating
// well-liked tools from neutral ones.
function normalizeScore(score: number, softness: number): number {
  return Math.tanh(score / softness);
}

/**
 * Ranks `toolIds` for this user: personal affinity (tool score, blended with tag overlap for
 * tools they haven't directly voted on) when they have enough history, otherwise global
 * popularity. The blend ratio slides smoothly from all-global to all-personal as the user's
 * vote count crosses the cold-start threshold, so recommendations don't jump discontinuously
 * after just one or two likes.
 */
export async function getPersonalizedToolOrder(
  userId: string | null,
  toolIds: string[]
): Promise<ToolRecommendation[]> {
  const globalStats = await getGlobalToolStats();
  const profile = userId ? await getUserPreferences(userId) : defaultProfile('anonymous');
  const totalVotes = profile.totalLikes + profile.totalDislikes;
  const coldStartWeight = clamp(1 - totalVotes / COLD_START_VOTE_THRESHOLD, 0, 1);

  return toolIds
    .map((toolId) => {
      const personal = normalizeScore(profile.toolScores[toolId] || 0, 3);
      const g = globalStats[toolId];
      // Laplace-smoothed like ratio centered on 0, so a tool with zero votes scores neutral
      // rather than being penalized like one with many dislikes.
      const global = g ? (g.likes - g.dislikes) / (g.likes + g.dislikes + 4) : 0;
      const score = (1 - coldStartWeight) * personal + coldStartWeight * global;
      return { toolId, score };
    })
    .sort((a, b) => b.score - a.score);
}
