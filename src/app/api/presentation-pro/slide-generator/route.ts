import { NextRequest } from 'next/server';
import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { errorMessage } from '@/lib/errors';
import { resolveCurriculum } from '@/lib/curriculum/resolve';
import { buildSlidePrompt, buildSlideSchema } from '@/lib/presentation-pro/slide-prompt';

export const maxDuration = 60; // Serverless function timeout

export async function POST(req: NextRequest) {
  try {
    // Reject anonymous callers before spending model quota on them.
    const authedUser = await getRequestUser(req);
    if (!authedUser) return unauthorized();

    const body = await req.json();
    const { slide, presentationContext } = body;

    if (!slide || !presentationContext) {
      return new Response(JSON.stringify({ error: 'Missing slide or presentation context' }), { status: 400 });
    }

    // Anchored per slide from the deck's own context, so every slide in a deck sits in the same
    // curriculum rather than only the first one the teacher happened to look at.
    let curriculumContext = '';
    try {
      const anchor = await resolveCurriculum({
        board: presentationContext.board ?? null,
        topic: [presentationContext.presentationTitle, slide.title, slide.intent]
          .filter(Boolean).join(' '),
        grade: presentationContext.gradeLevel ?? presentationContext.targetAudience,
        subject: presentationContext.subject ?? null
      });
      curriculumContext = anchor?.promptContext || '';
    } catch (err) {
      console.warn('Curriculum lookup skipped for slide:', err);
    }

    const systemPrompt = buildSlidePrompt(slide, presentationContext, curriculumContext);

    const outputSchema = buildSlideSchema(presentationContext.glossaryLanguage);

    const response = await gemini.models.generateContent({
      model: MODELS.document,
      contents: [{ role: 'user', parts: [{ text: "Generate the slide content now." }] }],
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: outputSchema,
        temperature: 0.7,
        // Three pitches and a glossary is about three times the output of a single slide, and the
        // default ceiling truncated the third one mid-sentence.
        maxOutputTokens: 8192,
      }
    });

    const jsonText = response.text || '{}';
    const content = JSON.parse(jsonText);

    // Only kept when the model actually returned something usable — an empty variant object
    // would make the level toggle look available and then show a blank slide.
    const usableVariant = (v: unknown) => {
      if (!v || typeof v !== 'object') return undefined;
      const variant = v as { bodyText?: string; items?: unknown[]; speakerNotes?: string };
      const hasBody = typeof variant.bodyText === 'string' && variant.bodyText.trim().length > 0;
      const hasItems = Array.isArray(variant.items) && variant.items.length > 0;
      return hasBody || hasItems ? variant : undefined;
    };

    const variants: Record<string, unknown> = {};
    const support = usableVariant(content.support);
    const stretch = usableVariant(content.stretch);
    if (support) variants.support = support;
    if (stretch) variants.stretch = stretch;

    const finalSlideData = {
      title: content.title,
      subtitle: content.subtitle,
      bodyText: content.bodyText,
      items: content.items,
      requiresImage: content.requiresImage,
      mediaCaption: content.imagePrompt,
      speakerNotes: content.speakerNotes,
      keyTerms: Array.isArray(content.keyTerms) ? content.keyTerms : undefined,
      variants: Object.keys(variants).length > 0 ? variants : undefined
    };

    return new Response(JSON.stringify(finalSlideData), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error: unknown) {
    console.error('Slide Generation Error:', error);
    return new Response(JSON.stringify({ error: errorMessage(error) || 'Failed to generate slide' }), { status: 500 });
  }
}
