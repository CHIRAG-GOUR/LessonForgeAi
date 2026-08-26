import { NextRequest } from 'next/server';
import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { errorMessage } from '@/lib/errors';
import { resolveCurriculum } from '@/lib/curriculum/resolve';
import { buildSlideCommandPrompt, buildSlideSchema } from '@/lib/presentation-pro/slide-prompt';

export const maxDuration = 60;

/** Long enough for a real instruction, short enough that nobody pastes a document into it. */
const MAX_COMMAND_LENGTH = 400;

/**
 * Rewrites one slide to a plain-English instruction.
 *
 * Returns the whole slide rather than a patch: the instructions teachers give change the shape of
 * the content, not one field of it, and the caller has to re-decide the layout from the result
 * anyway.
 */
export async function POST(req: NextRequest) {
  try {
    const authedUser = await getRequestUser(req);
    if (!authedUser) return unauthorized();

    const body = await req.json();
    const { command, current, presentationContext, hasPicture } = body;

    if (typeof command !== 'string' || !command.trim()) {
      return new Response(JSON.stringify({ error: 'Tell me what to change.' }), { status: 400 });
    }
    if (!current || typeof current !== 'object') {
      return new Response(JSON.stringify({ error: 'Missing the slide to edit' }), { status: 400 });
    }

    const context = presentationContext || {};

    let curriculumContext = '';
    try {
      const anchor = await resolveCurriculum({
        board: context.board ?? null,
        topic: [context.presentationTitle, current.title].filter(Boolean).join(' '),
        grade: context.gradeLevel ?? context.targetAudience,
        subject: context.subject ?? null,
      });
      curriculumContext = anchor?.promptContext || '';
    } catch (err) {
      console.warn('Curriculum lookup skipped for slide command:', err);
    }

    const systemPrompt = buildSlideCommandPrompt({
      command: command.trim().slice(0, MAX_COMMAND_LENGTH),
      current,
      presentationContext: context,
      curriculumContext,
      hasPicture: Boolean(hasPicture),
    });

    const response = await gemini.models.generateContent({
      model: MODELS.document,
      contents: [{ role: 'user', parts: [{ text: 'Rewrite the slide now.' }] }],
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: buildSlideSchema(context.glossaryLanguage),
        temperature: 0.6,
        maxOutputTokens: 8192,
      },
    });

    const content = JSON.parse(response.text || '{}');

    if (!content.title && !content.bodyText) {
      return new Response(JSON.stringify({ error: 'The edit came back empty. Try rewording it.' }), { status: 502 });
    }

    // Same shape the generator returns, so the caller merges an edit exactly as it merges a fresh
    // slide and there is only one path for content to arrive by.
    const variants: Record<string, unknown> = {};
    const usable = (v: unknown) => {
      if (!v || typeof v !== 'object') return undefined;
      const variant = v as { bodyText?: string; items?: unknown[] };
      const hasBody = typeof variant.bodyText === 'string' && variant.bodyText.trim().length > 0;
      const hasItems = Array.isArray(variant.items) && variant.items.length > 0;
      return hasBody || hasItems ? variant : undefined;
    };
    const support = usable(content.support);
    const stretch = usable(content.stretch);
    if (support) variants.support = support;
    if (stretch) variants.stretch = stretch;

    return new Response(JSON.stringify({
      title: content.title,
      subtitle: content.subtitle,
      bodyText: content.bodyText,
      items: content.items,
      requiresImage: content.requiresImage,
      mediaCaption: content.imagePrompt,
      speakerNotes: content.speakerNotes,
      keyTerms: Array.isArray(content.keyTerms) ? content.keyTerms : undefined,
      variants: Object.keys(variants).length > 0 ? variants : undefined,
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error: unknown) {
    console.error('Slide Command Error:', error);
    return new Response(JSON.stringify({ error: errorMessage(error) || 'Could not apply the edit' }), { status: 500 });
  }
}
