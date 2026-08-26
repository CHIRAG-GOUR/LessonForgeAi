import { resolveNcertChapter, parseClass } from '@/lib/ncert/resolve';
import { resolveIbUnit } from './ib';
import type { Board, CurriculumAnchor, GradeLevel } from '@/config/curriculum/types';

/**
 * One entry point for curriculum anchoring, whichever board a school follows.
 *
 * The two boards need genuinely different things injected — a CBSE teacher wants the NCERT
 * chapter's sequence and vocabulary, an IB teacher wants the key concept, global context and
 * command terms — but the generation pipeline should not have to know that. Each board resolves
 * to a `CurriculumAnchor` carrying its own prompt block.
 */

export interface ResolveCurriculumInput {
  board?: Board | string | null;
  topic: string;
  grade?: unknown;
  subject?: string | null;
  /** DP only. */
  level?: 'SL' | 'HL' | null;
}

/** Normalises whatever the profile or form supplied. Anything unrecognised means "no board". */
export function parseBoard(raw: unknown): Board | null {
  const text = String(raw ?? '').toUpperCase();
  if (/\bIB\b|BACCALAUREATE|\bMYP\b|\bDP\b|\bPYP\b/.test(text)) return 'IB';
  if (/CBSE|NCERT|CENTRAL BOARD/.test(text)) return 'CBSE';
  return null;
}

/**
 * Resolves a teacher's topic to a position in their curriculum, or null when nothing fits.
 *
 * Null is a legitimate outcome and must stay one: a school's own project week, an inter-school
 * competition, a topic outside the syllabus — all should produce an ordinary document rather than
 * one wrongly labelled with a chapter or unit it has nothing to do with.
 */
export async function resolveCurriculum(
  input: ResolveCurriculumInput
): Promise<CurriculumAnchor | null> {
  const topic = String(input.topic || '').trim();
  if (!topic) return null;

  const grade = parseClass(input.grade);
  if (!grade) return null;

  // Default to CBSE: it is what the great majority of these schools follow, and NCERT framing is
  // closer to neutral than IB framing, which would read as wrong to a CBSE teacher.
  const board = parseBoard(input.board) ?? 'CBSE';

  if (board === 'IB') {
    return resolveIbUnit({
      topic,
      grade: grade as GradeLevel,
      subject: input.subject ?? null,
      level: input.level ?? null
    });
  }

  const chapter = await resolveNcertChapter({
    topic,
    grade: input.grade,
    subject: (input.subject as never) ?? null
  });
  if (!chapter) return null;

  return {
    board: 'CBSE',
    label:
      `NCERT Class ${chapter.class} ${chapter.subject}` +
      `${chapter.bookTitle ? ` (${chapter.bookTitle})` : ''}` +
      `, Chapter ${chapter.chapter.number}: ${chapter.chapter.title}`,
    promptContext: buildNcertPrompt(chapter),
    verified: chapter.verified,
    confidence: chapter.confidence,
    method: chapter.method
  };
}

type NcertResolved = Awaited<ReturnType<typeof resolveNcertChapter>> & object;

function buildNcertPrompt(resolved: NcertResolved): string {
  const { chapter, subject, bookTitle, verified } = resolved;
  const lines = [
    '--- NCERT CURRICULUM ANCHOR ---',
    `This topic belongs to NCERT Class ${resolved.class} ${subject}` +
      `${bookTitle ? ` (${bookTitle})` : ''}, Chapter ${chapter.number}: "${chapter.title}".`
  ];

  if (chapter.sections?.length) lines.push(`Sections: ${chapter.sections.join(' · ')}`);
  if (chapter.keyTerms?.length) lines.push(`Terminology the textbook uses: ${chapter.keyTerms.join(', ')}`);
  if (chapter.learningOutcomes?.length) lines.push(`Expected outcomes: ${chapter.learningOutcomes.join(' · ')}`);

  lines.push(
    "Use this chapter's scope, sequence and vocabulary. Do not introduce concepts the NCERT " +
    "syllabus places in a later class. Prefer the textbook's own terms over synonyms."
  );

  if (verified) {
    lines.push(`You may cite this as "NCERT Class ${resolved.class} ${subject}, Chapter ${chapter.number}".`);
  } else {
    lines.push(
      'Do NOT print the chapter number or cite the chapter explicitly — use it only to guide ' +
      'the scope and vocabulary of what you write.'
    );
  }

  return lines.join('\n') + '\n\n';
}
