import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import { IB_GUIDES } from '@/config/curriculum/ib.generated';
import type { CurriculumAnchor, GradeLevel, IbSubjectGuide, IbUnit } from '@/config/curriculum/types';

/**
 * Finds the IB unit a teacher is working on.
 *
 * Same principle as the NCERT resolver — match against the real guide, and where the model is
 * needed, let it choose an index from a list it has been handed rather than recall one. What
 * differs is what gets injected afterwards: an IB teacher needs the key concept, the global
 * context, the ATL skills and the command terms, not a chapter number.
 */

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'this', 'that', 'from', 'into', 'a', 'an', 'of', 'on', 'in', 'to',
  'unit', 'topic', 'lesson', 'grade', 'year', 'myp', 'dp', 'ib', 'introduction', 'is', 'are',
  'how', 'what', 'why', 'their', 'our', 'be', 'or'
]);

function tokens(text: string): string[] {
  return text.toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 2 && !STOP_WORDS.has(word));
}

function overlap(topicTokens: string[], candidate: string): number {
  if (topicTokens.length === 0) return 0;
  const pool = new Set(tokens(candidate));
  return topicTokens.filter(t => pool.has(t)).length / topicTokens.length;
}

interface Candidate {
  guide: IbSubjectGuide;
  unit: IbUnit;
  score: number;
  method: CurriculumAnchor['method'];
}

/** Guides that cover a grade, optionally narrowed to a subject. */
function guidesFor(grade: GradeLevel, subject?: string | null): IbSubjectGuide[] {
  const wanted = (subject || '').toLowerCase().trim();
  return IB_GUIDES.filter(guide => {
    if (grade < guide.gradeFrom || grade > guide.gradeTo) return false;
    if (!wanted) return true;
    return guide.subject.toLowerCase().includes(wanted) || wanted.includes(guide.subject.toLowerCase());
  });
}

function rankUnits(topic: string, guides: IbSubjectGuide[]): Candidate[] {
  const topicTokens = tokens(topic);
  const candidates: Candidate[] = [];

  for (const guide of guides) {
    for (const unit of guide.units) {
      const titleScore = overlap(topicTokens, unit.title);
      const topicScore = Math.max(0, ...(unit.topics || []).map(t => overlap(topicTokens, t)));
      const conceptScore = overlap(
        topicTokens,
        [unit.keyConcept, ...(unit.relatedConcepts || [])].filter(Boolean).join(' ')
      );

      const score = Math.max(titleScore, topicScore * 0.85, conceptScore * 0.6);
      if (score <= 0) continue;

      candidates.push({
        guide,
        unit,
        score,
        method: score === titleScore ? 'title' : score === topicScore * 0.85 ? 'section' : 'keyword'
      });
    }
  }

  return candidates.sort((a, b) => b.score - a.score);
}

/** Lets the model choose from the units it is given — it cannot invent one that is not listed. */
async function pickWithModel(topic: string, guides: IbSubjectGuide[]): Promise<Candidate | null> {
  const flat: { guide: IbSubjectGuide; unit: IbUnit }[] = [];
  for (const guide of guides) for (const unit of guide.units) flat.push({ guide, unit });
  if (flat.length === 0) return null;

  const listing = flat
    .map((entry, i) =>
      `${i}. [${entry.guide.subject}${entry.guide.level ? ' ' + entry.guide.level : ''}] ${entry.unit.title}`)
    .join('\n');

  try {
    const response = await gemini.models.generateContent({
      model: MODELS.fast,
      contents: [{
        role: 'user',
        parts: [{
          text:
            `An IB teacher wants to teach: "${topic}"\n\n` +
            `These are the only units available:\n${listing}\n\n` +
            `Reply with the index of the single unit that best covers this topic, ` +
            `or -1 if none genuinely does.`
        }]
      }],
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: { index: { type: 'INTEGER' }, confidence: { type: 'NUMBER' } },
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
      guide: flat[index].guide,
      unit: flat[index].unit,
      score: Math.min(1, Math.max(0, Number(parsed.confidence) || 0.5)),
      method: 'model'
    };
  } catch (error) {
    console.warn('IB unit lookup failed; continuing without an anchor:', error);
    return null;
  }
}

const MIN_CONFIDENCE = 0.34;

export interface IbResolveInput {
  topic: string;
  grade: GradeLevel;
  subject?: string | null;
  level?: 'SL' | 'HL' | null;
}

export async function resolveIbUnit(input: IbResolveInput): Promise<CurriculumAnchor | null> {
  const topic = String(input.topic || '').trim();
  if (!topic) return null;

  let guides = guidesFor(input.grade, input.subject);
  // A DP teacher who named a level should not be offered the other one.
  if (input.level) {
    const levelled = guides.filter(g => !g.level || g.level === input.level);
    if (levelled.length > 0) guides = levelled;
  }
  if (guides.length === 0) return null;

  const ranked = rankUnits(topic, guides);
  const best = ranked[0];

  if (best && best.score >= 0.5) return toAnchor(best);

  const picked = await pickWithModel(topic, guides);
  if (picked && picked.score >= MIN_CONFIDENCE) return toAnchor(picked);

  if (best && best.score >= MIN_CONFIDENCE) return toAnchor(best);
  return null;
}

function toAnchor(candidate: Candidate): CurriculumAnchor {
  const { guide, unit } = candidate;
  const level = guide.level ? ` ${guide.level}` : '';
  const label = `IB ${guide.programme} ${guide.subject}${level} — ${unit.title}`;

  const lines = [
    '--- IB CURRICULUM ANCHOR ---',
    `This belongs to the IB ${guide.programme} ${guide.subject}${level} guide (${guide.group}), ` +
    `unit: "${unit.title}".`
  ];

  if (guide.programme === 'MYP') {
    if (unit.keyConcept) lines.push(`Key concept: ${unit.keyConcept}`);
    if (unit.relatedConcepts?.length) lines.push(`Related concepts: ${unit.relatedConcepts.join(', ')}`);
    if (unit.globalContext) lines.push(`Global context: ${unit.globalContext}`);
    lines.push(
      'Write this as MYP material: open with a statement of inquiry that ties the key concept ' +
      'to the global context, frame the work as inquiry questions (factual, conceptual, ' +
      'debatable), and assess against the named criteria with their strands and level ' +
      'descriptors — not with marks out of a total.'
    );
  } else {
    if (unit.topics?.length) lines.push(`Syllabus topics: ${unit.topics.join(' · ')}`);
    lines.push(
      'Write this as DP material: align tasks to the assessment objectives, keep the level ' +
      'distinction in mind, and where relevant connect to Theory of Knowledge and the ' +
      'international-mindedness strands the guide expects.'
    );
  }

  if (unit.atlSkills?.length) lines.push(`ATL skills to develop: ${unit.atlSkills.join(', ')}`);
  if (unit.assessmentCriteria?.length) {
    lines.push(`Assessment criteria: ${unit.assessmentCriteria.join(' · ')}`);
  }
  if (unit.commandTerms?.length) {
    lines.push(
      `Use IB command terms precisely in every task instruction: ${unit.commandTerms.join(', ')}. ` +
      `A task that says "write about" where the guide says "evaluate" is not assessable.`
    );
  }

  lines.push('Do not use CBSE or NCERT framing, chapter numbers, or marks-based totals.');

  if (!guide.verified) {
    lines.push(
      'Do NOT cite the unit or guide explicitly — use it only to guide scope and vocabulary.'
    );
  }

  return {
    board: 'IB',
    label,
    promptContext: lines.join('\n') + '\n\n',
    verified: guide.verified,
    confidence: Number(candidate.score.toFixed(2)),
    method: candidate.method
  };
}
