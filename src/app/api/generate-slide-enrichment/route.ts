import { NextRequest, NextResponse } from 'next/server';
import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { errorMessage } from '@/lib/errors';



export async function POST(req: NextRequest) {
  try {
    // Reject anonymous callers before spending model quota on them.
    const authedUser = await getRequestUser(req);
    if (!authedUser) return unauthorized();

    const { topic, slideTitle, summaryContent } = await req.json();

    const safeTopic = topic || 'General Presentation';
    const safeSlideTitle = slideTitle || 'Presentation Slide';

    const prompt = `You are an elite academic presenter. Write detailed content and speaker notes for a presentation slide.
    
    Topic: ${safeTopic}
    Slide Title: ${safeSlideTitle}
    Summary: ${summaryContent || ''}
    
    Return a JSON object:
    {
      "expandedSummary": "A concise but informative summary paragraph for the slide body (30-45 words). This will be displayed on the slide itself.",
      "expandedBullets": ["Bullet point 1 (10-15 words)", "Bullet point 2", "Bullet point 3"],
      "detailedContent": "A detailed, in-depth paragraph (80-150 words) suitable for an academic or research presentation. Include facts, context, or examples.",
      "speakerNotes": "Comprehensive notes for the presenter (min 50 words) providing additional context, anecdotes, or transitions."
    }`;

    const outputSchema = {
      type: "OBJECT" as const,
      properties: {
        expandedSummary: { type: "STRING" as const },
        expandedBullets: { type: "ARRAY" as const, items: { type: "STRING" as const } },
        detailedContent: { type: "STRING" as const },
        speakerNotes: { type: "STRING" as const },
      },
      required: ["expandedSummary", "expandedBullets", "detailedContent", "speakerNotes"]
    };

    const response = await gemini.models.generateContent({
      model: MODELS.reasoning,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: 'application/json',
        responseSchema: outputSchema,
        temperature: 0.7,
      }
    });

    if (!response.text) throw new Error('No response');

    const output = JSON.parse(response.text);
    return NextResponse.json({ output }, { status: 200 });

  } catch (error: unknown) {
    console.error('Enrichment Error:', error);
    return NextResponse.json({ error: errorMessage(error) || 'Failed' }, { status: 500 });
  }
}
