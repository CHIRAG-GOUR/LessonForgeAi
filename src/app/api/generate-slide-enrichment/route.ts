import { NextRequest, NextResponse } from 'next/server';
import { gemini } from '@/lib/gemini/client';

export const maxDuration = 60; // 60s is maximum for Hobby

export async function POST(req: NextRequest) {
  try {
    const { topic, slideTitle, summaryContent } = await req.json();

    if (!topic || !slideTitle) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    const prompt = `You are an elite academic presenter. Write detailed content and speaker notes for a presentation slide.
    
    Topic: ${topic}
    Slide Title: ${slideTitle}
    Summary: ${summaryContent || ''}
    
    Return a JSON object:
    {
      "detailedContent": "A detailed, in-depth paragraph (80-150 words) suitable for an academic or research presentation. Include facts, context, or examples.",
      "speakerNotes": "Comprehensive notes for the presenter (min 50 words) providing additional context, anecdotes, or transitions."
    }`;

    const outputSchema = {
      type: "OBJECT" as const,
      properties: {
        detailedContent: { type: "STRING" as const },
        speakerNotes: { type: "STRING" as const },
      },
      required: ["detailedContent", "speakerNotes"]
    };

    const response = await gemini.models.generateContent({
      model: 'gemini-2.5-flash',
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
    
  } catch (error: any) {
    console.error('Enrichment Error:', error);
    return NextResponse.json({ error: error.message || 'Failed' }, { status: 500 });
  }
}
