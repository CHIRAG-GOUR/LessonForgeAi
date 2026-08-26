import type { DifferentiationLevel, PresentationV2 } from '@/types/presentation-v2';
import { applyLevel } from './apply-level';

/**
 * Practice material written from the deck that was actually taught.
 *
 * The tool can already generate a worksheet about photosynthesis. What it could not do is
 * generate one about *this* lesson on photosynthesis — the four stages this deck named, in the
 * order it named them, using the words it defined. A question about something the class did not
 * cover is worse than no question, because the teacher only finds out when the answers come back.
 *
 * So the deck's own content is the source: the questions are grounded in slides the students just
 * saw, and the pitch follows whichever version was on screen.
 */

export type CompanionKind = 'exit-ticket' | 'homework' | 'knowledge-check';

export const COMPANION_KINDS: ReadonlyArray<{
  value: CompanionKind;
  label: string;
  hint: string;
}> = [
  { value: 'exit-ticket', label: 'Exit ticket', hint: 'Three quick questions to answer before leaving.' },
  { value: 'homework', label: 'Homework', hint: 'Practice to do at home, with something to write.' },
  { value: 'knowledge-check', label: 'Knowledge check', hint: 'A short test across the whole lesson.' },
];

export interface CompanionQuestion {
  prompt: string;
  type: 'short' | 'mcq' | 'true-false' | 'extended';
  /** Present only for 'mcq'. */
  options?: string[];
  answer: string;
  /** What the teacher should accept, where more than one answer is right. */
  markingNote?: string;
  marks?: number;
  /** Which slide it came from, so the teacher can point at it when reteaching. */
  fromSlide?: number;
}

export interface CompanionMaterial {
  title: string;
  instructions: string;
  questions: CompanionQuestion[];
}

/**
 * Condenses the deck into what the question-writer needs.
 *
 * Slide numbers are kept so each question can name the slide it came from, which is what makes a
 * wrong answer useful: the teacher knows exactly which slide to go back to.
 */
export function buildDeckDigest(presentation: PresentationV2, level: DifferentiationLevel): string {
  return presentation.slides
    .filter(slide => slide.status === 'completed')
    .map(slide => {
      const content = applyLevel(slide.content, level);
      const parts: string[] = [`Slide ${slide.slideNumber}: ${content.title || 'Untitled'}`];
      if (content.bodyText) parts.push(`  ${content.bodyText}`);
      for (const item of content.items || []) {
        parts.push(`  - ${item.heading}${item.value ? ` (${item.value})` : ''}: ${item.text || ''}`);
      }
      const terms = (content.keyTerms || []).map(t => t.term).filter(Boolean);
      if (terms.length) parts.push(`  Key words: ${terms.join(', ')}`);
      return parts.join('\n');
    })
    .join('\n\n');
}

const KIND_BRIEF: Record<CompanionKind, string> = {
  'exit-ticket':
    'Three questions, answerable in five minutes at the end of the lesson while the class is still in the room. '
    + 'They check whether the main idea landed, not whether every detail was memorised. Keep them short to write.',
  homework:
    'Five to seven questions to do at home without the teacher present, so each must be answerable from the '
    + 'lesson alone with no further explanation. Build from recall towards one question that applies the idea to '
    + 'a situation the lesson did not cover.',
  'knowledge-check':
    'Eight to ten questions across the whole lesson, mixing recall, understanding and one that asks the student '
    + 'to apply the idea. Vary the question types. Mark it out of a round total.',
};

export function buildCompanionPrompt(options: {
  kind: CompanionKind;
  digest: string;
  presentationTitle: string;
  audience?: string | null;
  level: DifferentiationLevel;
  glossaryLanguage?: string | null;
  curriculumContext?: string;
}): string {
  const { kind, digest, presentationTitle, audience, level, glossaryLanguage, curriculumContext = '' } = options;

  const pitch =
    level === 'support'
      ? 'This class worked from the Support version, so ask in plain language and keep each question to one step.'
      : level === 'stretch'
        ? 'This class worked from the Stretch version, so the questions may assume the core is secure and ask why rather than what.'
        : 'This class worked from the Core version. Pitch the questions at the year group as taught.';

  const glossary = glossaryLanguage
    ? `\nWhere a question turns on a key word, you may give that word in ${glossaryLanguage} in brackets after the English, exactly as the lesson did. Everything else stays in English.`
    : '';

  return `${curriculumContext}You write practice material for a teacher, based on the lesson they have just taught.

LESSON: ${presentationTitle}
CLASS: ${audience || 'the year group taught'}

WHAT WAS ACTUALLY TAUGHT
${digest}

YOUR TASK
Write a ${COMPANION_KINDS.find(k => k.value === kind)?.label.toLowerCase()}.
${KIND_BRIEF[kind]}
${pitch}${glossary}

RULES
- Every question must be answerable from the lesson above. This is the whole point: a question
  about something the class did not cover only surfaces when the answers come back, by which time
  the lesson is over. Do not draw on the wider topic, only on what is written above.
- Use the lesson's own words and its own examples. If it named four stages, ask about those four.
- Set 'fromSlide' to the slide number the question comes from, so a wrong answer tells the teacher
  which slide to go back to.
- Give the answer in 'answer', written as the teacher would accept it, not as a full paragraph.
  Where more than one answer is reasonable, say so in 'markingNote'.
- For 'mcq', give exactly four options and make the wrong ones plausible — an option nobody would
  pick tests nothing. Put the correct option's full text in 'answer'.
- Ask one thing per question. Do not stack two questions behind one number.
- Do not number the questions yourself; they are numbered when printed.

Return strictly valid JSON.`;
}

export function buildCompanionSchema() {
  return {
    type: 'OBJECT' as const,
    properties: {
      title: { type: 'STRING' as const, description: 'A plain title, e.g. "Exit Ticket: The Water Cycle".' },
      instructions: { type: 'STRING' as const, description: 'One line telling the student what to do.' },
      questions: {
        type: 'ARRAY' as const,
        items: {
          type: 'OBJECT' as const,
          properties: {
            prompt: { type: 'STRING' as const },
            type: { type: 'STRING' as const, description: "One of: short, mcq, true-false, extended" },
            options: { type: 'ARRAY' as const, items: { type: 'STRING' as const }, description: 'Exactly four, for mcq only.' },
            answer: { type: 'STRING' as const },
            markingNote: { type: 'STRING' as const },
            marks: { type: 'INTEGER' as const },
            fromSlide: { type: 'INTEGER' as const },
          },
          required: ['prompt', 'type', 'answer', 'fromSlide'],
        },
      },
    },
    required: ['title', 'instructions', 'questions'],
  };
}

const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Ruled space to write in, sized to what the question asks for. */
const WRITING_LINES: Record<CompanionQuestion['type'], number> = {
  'true-false': 0,
  mcq: 0,
  short: 2,
  extended: 5,
};

/**
 * Renders the material for printing.
 *
 * `includeAnswers` is the entire difference between the student's copy and the teacher's, and it
 * defaults to false. Answers have leaked into student-facing output in this codebase before, by
 * sitting in a nested field nobody thought to strip, so here they are only ever emitted inside
 * this one branch rather than rendered and hidden with styling.
 */
export function buildCompanionHtml(
  material: CompanionMaterial,
  options: { includeAnswers?: boolean; lessonTitle?: string } = {}
): string {
  const { includeAnswers = false, lessonTitle } = options;
  const questions = Array.isArray(material.questions) ? material.questions : [];
  const totalMarks = questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);

  const questionsHtml = questions.map((q, i) => {
    const optionsHtml = q.type === 'mcq' && Array.isArray(q.options) && q.options.length
      ? `<ol class="options" type="A">${q.options.map(o => `<li>${escapeHtml(o)}</li>`).join('')}</ol>`
      : '';

    const trueFalseHtml = q.type === 'true-false'
      ? '<p class="tf">True&nbsp;&nbsp;/&nbsp;&nbsp;False</p>'
      : '';

    const lines = WRITING_LINES[q.type] ?? 2;
    const linesHtml = includeAnswers || lines === 0
      ? ''
      : `<div class="lines">${'<span></span>'.repeat(lines)}</div>`;

    const answerHtml = includeAnswers
      ? `<p class="answer"><strong>Answer:</strong> ${escapeHtml(q.answer)}`
        + (q.markingNote ? `<br><em>Accept: ${escapeHtml(q.markingNote)}</em>` : '')
        + (q.fromSlide ? `<br><span class="src">Slide ${escapeHtml(q.fromSlide)}</span>` : '')
        + '</p>'
      : '';

    return `
      <li class="q">
        <p class="prompt">${escapeHtml(q.prompt)}${q.marks ? ` <span class="marks">[${escapeHtml(q.marks)}]</span>` : ''}</p>
        ${optionsHtml}
        ${trueFalseHtml}
        ${linesHtml}
        ${answerHtml}
      </li>`;
  }).join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(material.title)}${includeAnswers ? ' — Answers' : ''}</title>
<style>
  @page { size: A4; margin: 14mm 14mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: Georgia, 'Times New Roman', serif; color: #000; background: #fff; font-size: 11pt; line-height: 1.45; margin: 0; }
  header { border-bottom: 1.5pt solid #000; padding-bottom: 6pt; margin-bottom: 10pt; }
  header h1 { font-size: 14pt; margin: 0 0 2pt; }
  header .meta { font-size: 9pt; text-transform: uppercase; letter-spacing: 0.04em; }
  .namebar { margin-top: 8pt; font-size: 10pt; display: flex; gap: 18pt; }
  .namebar span { flex: 1; border-bottom: 0.75pt solid #000; padding-bottom: 1pt; }
  .instructions { font-style: italic; margin: 0 0 10pt; }
  ol.questions { padding-left: 16pt; margin: 0; }
  .q { break-inside: avoid; page-break-inside: avoid; margin-bottom: 10pt; }
  .prompt { margin: 0 0 4pt; }
  .marks { font-size: 9.5pt; }
  .options { margin: 3pt 0 0 0; padding-left: 16pt; }
  .options li { margin-bottom: 2pt; }
  .tf { margin: 3pt 0 0; letter-spacing: 0.05em; }
  .lines { margin-top: 5pt; }
  .lines span { display: block; border-bottom: 0.5pt solid #666; height: 16pt; }
  .answer { margin: 4pt 0 0; font-size: 10pt; border-left: 2pt solid #000; padding-left: 6pt; }
  .src { font-size: 9pt; }
  footer { margin-top: 12pt; font-size: 9.5pt; border-top: 0.5pt solid #999; padding-top: 4pt; }
</style>
</head>
<body>
  <header>
    <h1>${escapeHtml(material.title)}</h1>
    <div class="meta">${escapeHtml(lessonTitle || '')}${includeAnswers ? ' &middot; Teacher copy with answers' : ''}</div>
    ${includeAnswers ? '' : '<div class="namebar"><span>Name</span><span>Class</span><span>Date</span></div>'}
  </header>
  <p class="instructions">${escapeHtml(material.instructions)}</p>
  <ol class="questions">${questionsHtml}</ol>
  ${totalMarks > 0 ? `<footer>Total: ${totalMarks} marks</footer>` : ''}
</body>
</html>`;
}

/** Opens the material in a new window and asks the browser to print it. */
export function printCompanion(
  material: CompanionMaterial,
  options: { includeAnswers?: boolean; lessonTitle?: string } = {}
): boolean {
  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.write(buildCompanionHtml(material, options));
  win.document.close();
  win.addEventListener('load', () => win.print(), { once: true });
  return true;
}
