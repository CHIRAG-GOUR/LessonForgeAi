import { NextRequest, NextResponse } from 'next/server';
import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import { getToolConfig } from '@/config/tools';
import { getToolGenerationConfig } from '@/config/toolGenerationConfig';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { resolveCurriculum } from '@/lib/curriculum/resolve';

export const runtime = 'edge';

/**
 * Rewrites one section of an existing document.
 *
 * A refinement used to go through `/api/generate` with the entire previous document in the
 * prompt, and the model rewrote all of it — every section re-billed, every section at risk of
 * being silently reworded even though the teacher only asked about one. Sending just the section
 * and asking for just the section back is both far cheaper and far safer: nothing else *can*
 * change, because nothing else is in the response.
 */
export async function POST(req: NextRequest) {
  try {
    const authedUser = await getRequestUser(req);
    if (!authedUser) return unauthorized();

    const { toolId, sectionKey, sectionValue, instruction, documentTitle, board, inputs } =
      await req.json();

    if (!toolId || !sectionKey || !instruction?.trim()) {
      return NextResponse.json(
        { error: 'toolId, sectionKey and instruction are all required' },
        { status: 400 }
      );
    }

    const tool = getToolConfig(toolId);
    if (!tool) return NextResponse.json({ error: 'Invalid toolId' }, { status: 400 });

    // The sub-schema is the authority on this section's shape, so the rewrite comes back in
    // exactly the structure the renderer already knows how to draw.
    const properties = (tool.outputSchema as { properties?: Record<string, unknown> }).properties;
    const sectionSchema = properties?.[sectionKey];
    if (!sectionSchema) {
      return NextResponse.json(
        { error: `"${sectionKey}" is not a section of this tool` },
        { status: 400 }
      );
    }

    const genConfig = getToolGenerationConfig(toolId);

    // A rewritten section has to stay in the same curriculum as the document around it.
    // Without this, refining one section of a CBSE lesson produced a section written to no
    // syllabus at all — and the drift is invisible until a teacher reads it closely.
    let curriculumContext = '';
    try {
      const anchor = await resolveCurriculum({
        board: board ?? null,
        topic: [inputs?.topic, documentTitle, sectionKey].filter(Boolean).join(' '),
        grade: inputs?.grade ?? inputs?.gradeLevel,
        subject: (inputs?.subject as string) || null
      });
      curriculumContext = anchor?.promptContext || '';
    } catch (err) {
      console.warn('Curriculum lookup skipped for section refine:', err);
    }

    const systemInstruction =
      `You are LessonForge AI, an elite educational curriculum architect.\n` +
      `You are editing ONE section of an existing document titled "${documentTitle || 'Untitled'}".\n\n` +
      `RULES:\n` +
      `- Return ONLY the "${sectionKey}" field, matching the required schema exactly.\n` +
      `- Apply the teacher's instruction fully and visibly.\n` +
      `- Preserve the section's existing structure, depth and tone unless the instruction asks ` +
      `you to change them.\n` +
      `- Keep anything the instruction does not touch exactly as it was.\n` +
      `- Never mention that you are an AI model or describe how you work.`;

    const userPrompt =
      curriculumContext +
      `CURRENT CONTENT OF "${sectionKey}":\n` +
      `${JSON.stringify(sectionValue ?? null, null, 2)}\n\n` +
      `TEACHER'S INSTRUCTION:\n${instruction}`;

    const response = await gemini.models.generateContent({
      model: MODELS.document,
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: { [sectionKey]: sectionSchema },
          required: [sectionKey]
        // The registry's Schema type is structural; this shape is built from it at runtime.
        } as never,
        temperature: genConfig.temperature,
        topP: genConfig.topP,
        maxOutputTokens: 16384,
        thinkingConfig: { thinkingBudget: 0 }
      }
    });

    const text = response.text || '';
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(text);
    } catch {
      return NextResponse.json(
        { error: 'The model returned an unreadable section. Please try again.' },
        { status: 502 }
      );
    }

    if (!(sectionKey in parsed)) {
      return NextResponse.json(
        { error: 'The model did not return the requested section.' },
        { status: 502 }
      );
    }

    return NextResponse.json({ sectionKey, value: parsed[sectionKey] }, { status: 200 });
  } catch (error: unknown) {
    console.error('Section refinement error:', error);
    const message = error instanceof Error ? error.message : 'Failed to refine section';
    const status = /RESOURCE_EXHAUSTED|429|rate limit/i.test(message) ? 429 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
