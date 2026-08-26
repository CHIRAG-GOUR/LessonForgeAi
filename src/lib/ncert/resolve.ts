import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import { NCERT_BOOKS } from '@/config/ncert/curriculum';
import type {
  NcertBook,
  NcertChapter,
  NcertClass,
  NcertSubject,
  ResolvedChapter
} from '@/config/ncert/types';

/**
 * Finds the NCERT chapter a teacher is asking about.
 *
 * The requirement is that a document comes out NCERT-relevant even when the teacher types
 * "photosynthesis" and nothing else — no chapter, no upload. So the chapter has to be inferred,
 * and inferring it by asking the model to recall one is precisely what produces confident wrong
 * answers. Every path here resolves against the real chapter list instead: three cheap
 * deterministic passes, then a model call whose only job is to pick an index out of a list it has
 * been handed.
 */

/** Words too common to distinguish one chapter from another. */
const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'this', 'that', 'from', 'into', 'a', 'an', 'of', 'on', 'in', 'to',
  'chapter', 'lesson', 'unit', 'topic', 'class', 'grade', 'ncert', 'cbse', 'introduction', 'its',
  'are', 'is', 'how', 'what', 'why', 'their', 'our', 'be', 'or'
]);

function normalise(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function tokens(text: string): string[] {
  return normalise(text).split(' ').filter(w => w.length > 2 && !STOP_WORDS.has(w));
}

/** Fraction of the topic's distinctive words that appear in `candidate`. */
function overlap(topicTokens: string[], candidate: string): number {
  if (topicTokens.length === 0) return 0;
  const pool = new Set(tokens(candidate));
  const hits = topicTokens.filter(t => pool.has(t)).length;
  return hits / topicTokens.length;
}

/** Parses "8th Grade", "Class 8", "VIII" and similar into a class number. */
export function parseClass(raw: unknown): NcertClass | null {
  const text = String(raw ?? '').toLowerCase();

  // Longest numeral first, or "xii" matches the "x" rule and comes back as Class 10.
  const roman: [string, NcertClass][] = [
    ['xii', 12], ['xi', 11], ['viii', 8], ['vii', 7], ['vi', 6], ['ix', 9], ['x', 10]
  ];
  for (const [numeral, value] of roman) {
    if (new RegExp(`\\b${numeral}\\b`).test(text)) return value;
  }

  // The ordinal suffix must be part of the pattern. `\b7\b` does NOT match "7th Grade" —
  // the gap between "7" and "t" is not a word boundary — and every grade value in this app is
  // written that way, so without this the lookup silently found nothing at all.
  const digits = text.match(/\b(12|11|10|9|8|7|6)(?:st|nd|rd|th)?\b/);
  if (!digits) return null;
  return Number(digits[1]) as NcertClass;
}

/** Books for a class, optionally narrowed to a subject. */
function booksFor(cls: NcertClass, subject?: NcertSubject | null): NcertBook[] {
  return NCERT_BOOKS.filter(b => b.class === cls && (!subject || b.subject === subject));
}

interface Candidate {
  book: NcertBook;
  chapter: NcertChapter;
  score: number;
  method: ResolvedChapter['method'];
}

/** Scores every chapter in scope against the topic, best first. */
function rankChapters(topic: string, books: NcertBook[]): Candidate[] {
  const topicTokens = tokens(topic);
  const candidates: Candidate[] = [];

  for (const book of books) {
    for (const chapter of book.chapters) {
      const titleScore = overlap(topicTokens, chapter.title);
      const sectionScore = Math.max(
        0,
        ...(chapter.sections || []).map(section => overlap(topicTokens, section))
      );
      const termScore = overlap(topicTokens, (chapter.keyTerms || []).join(' '));

      // A title match is the strongest signal; a key-term match is the weakest but still real —
      // "stomata" appears in no chapter title yet points squarely at one chapter.
      const score = Math.max(titleScore, sectionScore * 0.85, termScore * 0.7);
      if (score <= 0) continue;

      candidates.push({
        book,
        chapter,
        score,
        method: score === titleScore ? 'title' : score === sectionScore * 0.85 ? 'section' : 'keyword'
      });
    }
  }

  return candidates.sort((a, b) => b.score - a.score);
}

/**
 * Asks the model to choose from the chapter list it is given.
 *
 * The list is supplied in the prompt and the answer is an index into it, so the model cannot
 * invent a chapter number or a title — the worst it can do is pick the wrong real chapter.
 */
async function pickWithModel(topic: string, books: NcertBook[]): Promise<Candidate | null> {
  const flat: { book: NcertBook; chapter: NcertChapter }[] = [];
  for (const book of books) {
    for (const chapter of book.chapters) flat.push({ book, chapter });
  }
  if (flat.length === 0) return null;

  const listing = flat
    .map((entry, i) =>
      `${i}. [${entry.book.subject}] Chapter ${entry.chapter.number}: ${entry.chapter.title}`)
    .join('\n');

  try {
    const response = await gemini.models.generateContent({
      model: MODELS.fast,
      contents: [{
        role: 'user',
        parts: [{
          text:
            `A teacher wants to teach: "${topic}"\n\n` +
            `These are the only chapters available:\n${listing}\n\n` +
            `Reply with the index of the single chapter that best covers this topic. ` +
            `If none of them genuinely covers it, reply with -1.`
        }]
      }],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            index: { type: 'INTEGER' },
            confidence: { type: 'NUMBER', description: '0 to 1' }
          },
          required: ['index', 'confidence']
        } as never,
        temperature: 0,
        maxOutputTokens: 256,
        thinkingConfig: { thinkingBudget: 0 }
      }
    });

    const parsed = JSON.parse(response.text || '{}') as { index?: number; confidence?: number };
    const index = Number(parsed.index);
    if (!Number.isInteger(index) || index < 0 || index >= flat.length) return null;

    return {
      book: flat[index].book,
      chapter: flat[index].chapter,
      score: Math.min(1, Math.max(0, Number(parsed.confidence) || 0.5)),
      method: 'model'
    };
  } catch (error) {
    console.warn('NCERT chapter lookup failed; continuing without a chapter anchor:', error);
    return null;
  }
}

export interface ResolveInput {
  topic: string;
  grade?: unknown;
  subject?: NcertSubject | string | null;
}

/** Confidence below which a match is not trustworthy enough to name a chapter to a teacher. */
const MIN_CONFIDENCE = 0.34;

/**
 * Resolves a teacher's topic to an NCERT chapter, or to null when nothing fits.
 *
 * Returning null is a valid and important outcome: a topic outside NCERT — a school's own project
 * week, a competition, an ICSE-only subject — should produce a normal document, not one wrongly
 * labelled with a chapter it has nothing to do with.
 */
export async function resolveNcertChapter(input: ResolveInput): Promise<ResolvedChapter | null> {
  const topic = String(input.topic || '').trim();
  if (!topic) return null;

  const cls = parseClass(input.grade);
  if (!cls) return null;

  const subject = (input.subject || null) as NcertSubject | null;
  const books = booksFor(cls, subject);
  if (books.length === 0) return null;

  const ranked = rankChapters(topic, books);
  const best = ranked[0];

  // A clear textual match is cheaper and more reliable than asking the model.
  if (best && best.score >= 0.5) return toResolved(best);

  // Otherwise let the model choose from the same closed list.
  const picked = await pickWithModel(topic, books);
  if (picked && picked.score >= MIN_CONFIDENCE) return toResolved(picked);

  // Fall back to a weak textual match rather than nothing, but only if it is not noise.
  if (best && best.score >= MIN_CONFIDENCE) return toResolved(best);

  return null;
}

function toResolved(candidate: Candidate): ResolvedChapter {
  return {
    class: candidate.book.class,
    subject: candidate.book.subject,
    bookTitle: candidate.book.bookTitle,
    chapter: candidate.chapter,
    verified: candidate.book.verified,
    confidence: Number(candidate.score.toFixed(2)),
    method: candidate.method
  };
}

/**
 * Renders a resolved chapter as prompt context.
 *
 * An unverified entry is still given to the model — it steers the vocabulary and scope usefully —
 * but the model is told not to print the chapter number, so an unchecked number never reaches a
 * teacher's page as though it were fact.
 */
export function buildNcertContext(resolved: ResolvedChapter | null): string {
  if (!resolved) return '';

  const { chapter, subject, bookTitle, verified } = resolved;
  const lines = [
    '--- NCERT CURRICULUM ANCHOR ---',
    `This topic belongs to NCERT Class ${resolved.class} ${subject}` +
      `${bookTitle ? ` (${bookTitle})` : ''}, Chapter ${chapter.number}: "${chapter.title}".`
  ];

  if (chapter.sections?.length) {
    lines.push(`Sections in this chapter: ${chapter.sections.join(' · ')}`);
  }
  if (chapter.keyTerms?.length) {
    lines.push(`Terminology the textbook uses: ${chapter.keyTerms.join(', ')}`);
  }
  if (chapter.learningOutcomes?.length) {
    lines.push(`Expected outcomes: ${chapter.learningOutcomes.join(' · ')}`);
  }

  lines.push(
    'Use this chapter\'s scope, sequence and vocabulary. Do not introduce concepts the NCERT ' +
    'syllabus places in a later class. Prefer the textbook\'s own terms over synonyms.'
  );

  if (verified) {
    lines.push(`You may cite this as "NCERT Class ${resolved.class} ${subject}, Chapter ${chapter.number}".`);
  } else {
    // The chapter number has not been checked against the printed book, so it steers the writing
    // but must not be printed as a citation.
    lines.push(
      'Do NOT print the chapter number or cite the chapter explicitly — use it only to guide ' +
      'the scope and vocabulary of what you write.'
    );
  }

  return lines.join('\n') + '\n\n';
}
