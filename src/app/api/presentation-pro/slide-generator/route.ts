import { NextRequest } from 'next/server';
import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { errorMessage } from '@/lib/errors';
import { resolveCurriculum } from '@/lib/curriculum/resolve';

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

    const outlineList = Array.isArray(presentationContext.deckOutline)
      ? presentationContext.deckOutline.join(String.fromCharCode(10))
      : '(not provided)';

    const systemPrompt = curriculumContext + `You are the content designer for a presentation studio whose decks are
expected to stand next to work made by hand.

DECK
Title: ${presentationContext.presentationTitle}
Audience: ${presentationContext.targetAudience}
Tone: ${presentationContext.tone}
Running order:
${outlineList}

THIS SLIDE
Position: ${presentationContext.slidePosition || '?'} of ${presentationContext.slideCount || '?'}
Title: ${slide.title}
Intent: ${slide.intent}
Layout: ${slide.suggestedLayout}

HOW TO WRITE IT
- Be specific to this topic. Name real mechanisms, figures, dates, people, examples. A sentence
  that would fit on any deck about any subject is a wasted sentence.
- Say one thing per slide and say it concretely. No throat-clearing, no "in today's fast-paced
  world", no restating the title as a sentence.
- Respect the running order: build on the slides before this one and do not cover ground that a
  later slide owns.
- 'bodyText' is the single idea of the slide in one or two sentences, written to be read aloud.
- Layouts that show blocks — Cards, Comparison, Process, Timeline, Metrics — need the 'items'
  array filled with 3 to 5 entries. Give every item a short concrete 'heading' (2-5 words) and a
  'text' of one or two sentences that adds information the heading does not already give.
  Metrics and Charts also need 'value' as a real figure with its unit.
- Speaker notes carry what the slide deliberately leaves off: the explanation, the example, the
  transition into the next slide. Write them as speech, not as bullet points.

THE IMAGE
- Set 'requiresImage' true when a picture would carry meaning — a subject, a place, a process, a
  scene. Set it false for slides that are mostly numbers or text blocks, where an image is just
  decoration.
- 'imagePrompt' describes the SUBJECT ONLY: what is in the frame and how it is arranged. The
  deck's visual style is applied separately and will override anything you say about it, so
  naming a style here only fights it. Write "a cross-section of a volcanic vent with magma rising
  through the conduit", not "a photorealistic 3D render in blue neon".
- Never ask for words, labels, captions or numbers inside the image. Text belongs on the slide.

Return strictly valid JSON.`;

    const outputSchema = {
      type: "OBJECT" as const,
      properties: {
        title: { type: "STRING" as const, description: "Refined slide title" },
        subtitle: { type: "STRING" as const, description: "Optional engaging subtitle" },
        bodyText: { type: "STRING" as const, description: "1-2 short sentences summarizing the core point. Not for bullet points." },
        items: {
          type: "ARRAY" as const,
          items: {
            type: "OBJECT" as const,
            properties: {
              heading: { type: "STRING" as const },
              text: { type: "STRING" as const },
              value: { type: "STRING" as const, description: "Only for Metrics or Charts (e.g., '85%', '$2M')" }
            },
            required: ["heading", "text"]
          },
          description: "Content blocks for Cards, Comparison, Process, Timeline and Metrics layouts. 3-5 entries, each adding information the heading alone does not."
        },
        requiresImage: { type: "BOOLEAN" as const },
        imagePrompt: { type: "STRING" as const, description: "The subject of the picture only — never its visual style, and never text inside the image." },
        speakerNotes: { type: "STRING" as const, description: "Detailed script for the presenter." }
      },
      required: ["title", "bodyText", "requiresImage", "speakerNotes"]
    };

    const response = await gemini.models.generateContent({
      model: MODELS.document,
      contents: [{ role: 'user', parts: [{ text: "Generate the slide content now." }] }],
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: outputSchema,
        temperature: 0.7,
      }
    });

    const jsonText = response.text || '{}';
    const content = JSON.parse(jsonText);

    const finalSlideData = {
      title: content.title,
      subtitle: content.subtitle,
      bodyText: content.bodyText,
      items: content.items,
      requiresImage: content.requiresImage,
      mediaCaption: content.imagePrompt,
      speakerNotes: content.speakerNotes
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
