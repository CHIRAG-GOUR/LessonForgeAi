import { NextRequest, NextResponse } from 'next/server';
import { Type, type Schema } from '@google/genai';
import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';

export const maxDuration = 120;

/**
 * Flattens a generated document into plain prose so the verifier sees the teachable claims
 * rather than JSON scaffolding. Image prompts, URLs and rubric boilerplate carry no factual
 * assertions worth spending grounded-search budget on.
 */
const SKIP_KEYS = new Set([
  'imagePrompt', 'imageUrl', 'isGenerating', 'isCached', 'artStyle',
  'analyticRubric', 'rubricCriteria', 'pointScaleHeaders', 'feedbackBank'
]);

function flattenDocument(node: unknown, depth = 0): string {
  if (node === null || node === undefined || depth > 8) return '';
  if (typeof node === 'string') return node.length > 4 ? node : '';
  if (typeof node === 'number' || typeof node === 'boolean') return String(node);
  if (Array.isArray(node)) {
    return node.map(item => flattenDocument(item, depth + 1)).filter(Boolean).join('\n');
  }
  if (typeof node === 'object') {
    return Object.entries(node as Record<string, unknown>)
      .filter(([key]) => !SKIP_KEYS.has(key))
      .map(([key, value]) => {
        const text = flattenDocument(value, depth + 1);
        return text ? `${key}: ${text}` : '';
      })
      .filter(Boolean)
      .join('\n');
  }
  return '';
}

const REPORT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    overallVerdict: {
      type: Type.STRING,
      description: "One of: 'accurate', 'minor_issues', 'significant_issues'"
    },
    summary: {
      type: Type.STRING,
      description: 'Two-sentence plain-English summary of the factual health of this document for the teacher.'
    },
    findings: {
      type: Type.ARRAY,
      description: 'One entry per claim that is wrong, misleading, outdated, or unverifiable. Return an empty array if everything checks out.',
      items: {
        type: Type.OBJECT,
        properties: {
          claim: { type: Type.STRING, description: 'The claim exactly as it appears in the document.' },
          section: { type: Type.STRING, description: 'Which section of the document the claim sits in.' },
          verdict: { type: Type.STRING, description: "One of: 'incorrect', 'misleading', 'outdated', 'unverifiable'" },
          severity: { type: Type.STRING, description: "One of: 'high', 'medium', 'low'. High means a student would learn something false." },
          correction: { type: Type.STRING, description: 'The accurate statement that should replace the claim.' },
          explanation: { type: Type.STRING, description: 'Why the original is wrong, in one or two sentences a teacher can act on.' }
        },
        required: ['claim', 'verdict', 'severity', 'correction', 'explanation']
      }
    }
  },
  required: ['overallVerdict', 'summary', 'findings']
};

export async function POST(req: NextRequest) {
  try {
    // Reject anonymous callers before spending model quota on them.
    const authedUser = await getRequestUser(req);
    if (!authedUser) return unauthorized();

    const { document, gradeLevel, subject } = await req.json();

    if (!document || typeof document !== 'object') {
      return NextResponse.json({ error: 'Missing document to verify' }, { status: 400 });
    }

    const documentText = flattenDocument(document).slice(0, 60000);
    if (documentText.trim().length < 40) {
      return NextResponse.json({ error: 'Document has no verifiable text content' }, { status: 400 });
    }

    const contextLine = [
      gradeLevel ? `Grade level: ${gradeLevel}` : '',
      subject ? `Subject: ${subject}` : ''
    ].filter(Boolean).join(' | ');

    // ---- Pass 1: grounded verification ----
    // Google Search grounding and responseSchema cannot be combined in a single call, so this
    // pass runs ungrounded-by-schema and produces prose, which pass 2 then structures.
    const verificationPrompt = `You are a meticulous subject-matter fact checker reviewing teaching material before it reaches students.

${contextLine ? contextLine + '\n' : ''}
Review the material below. Use search to verify every substantive factual claim: dates, names, numbers, definitions, scientific mechanisms, historical events, formulas, units, and attributions.

Report ONLY genuine problems. For each one state: the claim verbatim, the section it appears in, whether it is incorrect / misleading / outdated / unverifiable, how severe it is for a student, the correct statement, and a one-sentence explanation.

Judge claims against what is true, not against writing style. Do NOT flag:
- Pedagogical choices, simplifications that are appropriate for the stated grade level, or opinions.
- Instructions to the teacher, activity descriptions, or learning objectives.
- Deliberate hypotheticals and fictional scenarios used as teaching devices.

If every factual claim checks out, say so explicitly.

--- MATERIAL TO VERIFY ---
${documentText}`;

    const grounded = await gemini.models.generateContent({
      model: MODELS.reasoning,
      contents: verificationPrompt,
      config: {
        tools: [{ googleSearch: {} }],
        temperature: 0.1
      }
    });

    const analysis = grounded.text || '';

    // Collect the web sources the grounded pass actually consulted, so the teacher can audit it.
    const chunks = grounded.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sourceMap = new Map<string, string>();
    for (const chunk of chunks) {
      const uri = chunk?.web?.uri;
      if (uri && !sourceMap.has(uri)) {
        sourceMap.set(uri, chunk.web?.title || uri);
      }
    }
    const sources = Array.from(sourceMap, ([uri, title]) => ({ uri, title })).slice(0, 20);

    if (!analysis.trim()) {
      return NextResponse.json({ error: 'Fact check returned no analysis' }, { status: 502 });
    }

    // ---- Pass 2: structure the findings ----
    const structured = await gemini.models.generateContent({
      model: MODELS.fast,
      contents: `Convert this fact-check analysis into the required JSON structure. Do not invent findings that are not in the analysis; if the analysis says the material is accurate, return an empty findings array.\n\n${analysis}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: REPORT_SCHEMA,
        temperature: 0
      }
    });

    let report;
    try {
      report = JSON.parse(structured.text || '{}');
    } catch {
      // The structuring pass failed but the analysis itself is still useful to the teacher.
      return NextResponse.json({
        overallVerdict: 'minor_issues',
        summary: 'Structured parsing failed; showing the raw verification notes.',
        findings: [],
        rawAnalysis: analysis,
        sources
      }, { status: 200 });
    }

    return NextResponse.json({ ...report, sources }, { status: 200 });

  } catch (error: unknown) {
    console.error('Fact Check Error:', error);
    const message = error instanceof Error ? error.message : 'Fact check failed';
    const status = /RESOURCE_EXHAUSTED|429/i.test(message) ? 429 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
