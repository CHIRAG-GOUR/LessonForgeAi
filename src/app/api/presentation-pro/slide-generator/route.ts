import { NextRequest } from 'next/server';
import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { errorMessage } from '@/lib/errors';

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

    const systemPrompt = `You are the 'Content Agent' of an elite Multi-Agent Presentation Engine.
    Your task is to generate the rich content for a SINGLE slide based on its intended layout and blueprint intent.
    
    PRESENTATION CONTEXT:
    Title: ${presentationContext.presentationTitle}
    Target Audience: ${presentationContext.targetAudience}
    Tone: ${presentationContext.tone}

    SLIDE BLUEPRINT:
    Title: ${slide.title}
    Intent: ${slide.intent}
    Layout Type: ${slide.suggestedLayout}

    RULES:
    1. Output strictly valid JSON.
    2. Write engaging, concise text. Do NOT write walls of text. Presentations are visual.
    3. If the layout requires a list of items (Timeline, Metrics, Cards, Process, Comparison), fill the 'items' array. Each item should have a 'heading' and 'text', and optionally a 'value' (for metrics).
    4. Speaker notes should be detailed, conversational, and help the presenter deliver the slide perfectly.
    5. 'requiresImage' should be true if the slide would benefit from an illustration or photo (especially Hero, Section, or visual slides).
    6. 'imagePrompt' should be a concise, highly descriptive prompt for an AI image generator (e.g. "Minimalist 3D rendering of a glowing brain, blue and purple neon, hyper-detailed"). Only include if requiresImage is true.
    `;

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
          description: "Data for dynamic layouts. Keep to 3-5 items max."
        },
        requiresImage: { type: "BOOLEAN" as const },
        imagePrompt: { type: "STRING" as const },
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
