import { NextRequest } from 'next/server';
import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { errorMessage } from '@/lib/errors';
import { resolveCurriculum } from '@/lib/curriculum/resolve';
import { buildCompanionPrompt, buildCompanionSchema, type CompanionKind } from '@/lib/presentation-pro/companion';

export const maxDuration = 60;

const VALID_KINDS = new Set<CompanionKind>(['exit-ticket', 'homework', 'knowledge-check']);
const VALID_LEVELS = new Set(['support', 'core', 'stretch']);

/**
 * Writes practice material from the deck the teacher just taught.
 *
 * Takes a digest of the deck rather than a topic. Generating from the topic alone is what the
 * separate worksheet tool already does; the point of this one is that every question is answerable
 * from the slides the class actually saw.
 */
export async function POST(req: NextRequest) {
  try {
    const authedUser = await getRequestUser(req);
    if (!authedUser) return unauthorized();

    const body = await req.json();
    const { kind, digest, presentationTitle, audience, level, glossaryLanguage, board, gradeLevel, subject } = body;

    if (!VALID_KINDS.has(kind)) {
      return new Response(JSON.stringify({ error: 'Unknown material type' }), { status: 400 });
    }
    if (typeof digest !== 'string' || digest.trim().length < 40) {
      // Too little of the deck to write from, and questions invented to fill the gap are exactly
      // what this endpoint exists to avoid.
      return new Response(
        JSON.stringify({ error: 'The deck has too little finished content to write questions from yet.' }),
        { status: 400 }
      );
    }

    let curriculumContext = '';
    try {
      const anchor = await resolveCurriculum({
        board: board ?? null,
        topic: presentationTitle || '',
        grade: gradeLevel ?? audience,
        subject: subject ?? null,
      });
      curriculumContext = anchor?.promptContext || '';
    } catch (err) {
      console.warn('Curriculum lookup skipped for companion material:', err);
    }

    const systemPrompt = buildCompanionPrompt({
      kind,
      // Bounded: a very long deck would otherwise crowd out the instructions themselves.
      digest: digest.slice(0, 12000),
      presentationTitle: presentationTitle || 'this lesson',
      audience: audience || null,
      level: VALID_LEVELS.has(level) ? level : 'core',
      glossaryLanguage: glossaryLanguage || null,
      curriculumContext,
    });

    const response = await gemini.models.generateContent({
      model: MODELS.document,
      contents: [{ role: 'user', parts: [{ text: 'Write the material now.' }] }],
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: buildCompanionSchema(),
        temperature: 0.6,
        maxOutputTokens: 4096,
      },
    });

    const material = JSON.parse(response.text || '{}');

    if (!Array.isArray(material.questions) || material.questions.length === 0) {
      return new Response(JSON.stringify({ error: 'No questions came back. Try again.' }), { status: 502 });
    }

    return new Response(JSON.stringify(material), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('Companion Material Error:', error);
    return new Response(JSON.stringify({ error: errorMessage(error) || 'Failed to write the material' }), { status: 500 });
  }
}
