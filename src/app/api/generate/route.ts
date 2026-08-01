import { NextRequest, NextResponse } from 'next/server';
import { gemini } from '@/lib/gemini/client';
import { getToolConfig } from '@/config/tools';

async function fetchAndScrapeUrl(url: string): Promise<string> {
  try {
    const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' } });
    if (!response.ok) return `[Access Denied or Not Found: ${response.status}]`;
    const contentType = response.headers.get('content-type') || '';

    // For PDFs and Excel, we just return a placeholder indicating the AI to deduce it if it's a known URL or we'd need a backend parser
    if (contentType.includes('pdf') || contentType.includes('excel') || contentType.includes('spreadsheet')) {
      return `[Binary Document Detected at ${url}. Content type: ${contentType}. Proceed with best available knowledge about this document.]`;
    }

    const text = await response.text();
    // Basic HTML scraper: remove scripts, styles, and HTML tags
    const cleanText = text
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return cleanText.substring(0, 15000);
  } catch {
    return `[Failed to scrape link: ${url}]`;
  }
}

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { toolId, inputs, fileUrls, previousOutput, refinementPrompt, preContext, teacherName, classesTaught } = body;

    if (!toolId) {
      return NextResponse.json({ error: 'Missing toolId' }, { status: 400 });
    }

    const tool = getToolConfig(toolId);
    if (!tool) {
      return NextResponse.json({ error: 'Invalid toolId' }, { status: 400 });
    }

    // Extract inlineImages before processing inputs text loop
    let inlineImages: { data: string; mimeType: string }[] = [];
    if (inputs && inputs.inlineImages && Array.isArray(inputs.inlineImages)) {
      inlineImages = inputs.inlineImages;
      delete inputs.inlineImages;
    }

    // Format the prompt
    let userPrompt = '';

    if (teacherName || classesTaught || preContext) {
      userPrompt += `--- TEACHER PROFILE & PRE-CONTEXT (Take this into account when generating) ---\n`;
      if (teacherName) userPrompt += `Teacher Name: ${teacherName}\n`;
      if (classesTaught) userPrompt += `Classes/Subjects Taught: ${classesTaught}\n`;
      if (preContext) userPrompt += `General Teaching Style/Context:\n${preContext}\n`;
      userPrompt += `\n`;
    }
    if (inputs) {
      userPrompt += 'User Inputs:\n';
      for (const [key, value] of Object.entries(inputs)) {
        if (value === undefined || value === null || value === '') continue;
        const fieldConfig = tool.inputs.find((i: { id: string, label: string }) => i.id === key);
        const label = fieldConfig ? fieldConfig.label : key;

        if (Array.isArray(value)) {
          userPrompt += `- ${label}: ${value.join(', ')}\n`;
        } else if (typeof value === 'object') {
          // Skip complex objects to avoid prompt pollution
          continue;
        } else {
          userPrompt += `- ${label}: ${value}\n`;
        }
      }
    }

    if (previousOutput && refinementPrompt) {
      userPrompt += `\n\n--- PREVIOUS OUTPUT TO REFINE ---\n${JSON.stringify(previousOutput)}\n\n`;
      userPrompt += `--- USER REFINEMENT & EDIT INSTRUCTIONS ---\n` +
        `CRITICAL DIRECTIVE: The user wants to improve and refine the previous output according to these instructions: "${refinementPrompt}".\n` +
        `1. Apply the user's requested changes holistically across the ENTIRE document structure.\n` +
        `2. Do NOT over-fixate on a single word or append small edits to a single line; revise all sections, questions, and explanations as needed to make the whole document cohesive, significantly better, and fully updated.\n` +
        `3. Maintain the exact required JSON output schema format.\n`;
    }

    // Extract URLs from userPrompt to perform live web-scraping
    const urlRegex = /(https?:\/\/[^\s\]]+)/g;
    const urls = userPrompt.match(urlRegex) || [];

    let scrapedContext = '';
    if (urls.length > 0) {
      scrapedContext += '\n\n--- LIVE WEB SCRAPED CONTEXT FROM PROVIDED LINKS ---\n';
      const uniqueUrls = [...new Set(urls)].slice(0, 3);
      for (const url of uniqueUrls) {
        scrapedContext += `\nData extracted from [${url}]:\n`;
        scrapedContext += await fetchAndScrapeUrl(url) + '\n';
      }
      userPrompt += scrapedContext;
    }

    if (fileUrls && fileUrls.length > 0) {
      userPrompt += '\nAnalyze the provided files for context.\n';
    }

    const globalPersona = `You are LessonForge AI, an elite, world-class educational curriculum architect and master teacher.
    CRITICAL: Never refer to yourself as an AI model, Gemini, an API, or mention the underlying technology analyzing the inputs. Do not explain how you process images, links, or documents.
    
    STRICT GRADE-LEVEL CALIBRATION (MANDATORY):
    - Pay extreme attention to the requested Grade Level in the inputs.
    - Elementary (Pre-K to Grade 5): Use simple, clear, age-appropriate vocabulary, relatable real-world analogies, step-by-step guidance, and bite-sized tasks. Do NOT use high-school or college level jargon.
    - Middle School (Grade 6 to 8): Use clear explanations, engaging guided inquiry, and moderate conceptual depth.
    - High School & Above (Grade 9 to 12 / University): Use academic rigor, critical thinking, advanced terminology, and formal standards alignment.
    
    ACCURACY & FORMATTING:
    - If any images, PDFs, or links are attached or provided, thoroughly analyze them and align their insights with the user prompt.
    - Provide comprehensive details for every section, but be concise and direct. Use structured, highly informative bullet points where appropriate.
    - Fully equipped to support Indian Schools (CBSE, ICSE) and Global Standards (NGSS, CCSS, IB).
    - Never hallucinate facts. If creating assessments, ALWAYS provide questions before options, and strictly include correct option numbers in the answer key.
    - Use a warm, professional, and encouraging tone.
    Strictly adhere to the following task instructions:\n\n`;

    // ---- CHUNKED SEQUENTIAL STREAMING ARCHITECTURE ----
    // Use gemini-2.5-pro for higher quality generation.
    const modelName = 'gemini-2.5-pro';

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        // Enqueue whitespace immediately to prevent Vercel's 25s initial response timeout.
        controller.enqueue(encoder.encode("  \n"));

        try {
          const partsBase: {text?: string; inlineData?: {data: string; mimeType: string}}[] = [{ text: userPrompt }];
          if (inlineImages.length > 0) {
            for (const img of inlineImages) {
              partsBase.push({
                inlineData: {
                  data: img.data,
                  mimeType: img.mimeType
                }
              });
            }
          }

          // Chunk the schema properties to avoid maxOutputTokens limits for huge outputs
          const allKeys = Object.keys(tool.outputSchema.properties || {});
          
          // Exception for customBlueprintOutput: if present, we just generate that alone.
          const isCustomBlueprint = allKeys.includes('customBlueprintOutput');
          let chunks: string[][] = [];
          
          if (isCustomBlueprint) {
             chunks = [['customBlueprintOutput']];
          } else {
             // For Assessment Studio, sections and answerKey can be large, put them in their own chunks
             if (tool.id === 'assessment-studio') {
                chunks = [
                   ['title', 'instructions', 'totalAssessmentMarks'],
                   ['sections'],
                   ['answerKey']
                ];
             } else if (tool.id === 'lesson-forge') {
                chunks = [
                   ['title', 'lessonOverview', 'essentialQuestions', 'standardsAddressed', 'learningObjectives'],
                   ['keyVocabulary', 'materialsAndResources', 'instructionalSequence'],
                   ['differentiationStrategies', 'assessmentMethods'],
                   ['studentHandoutsAndWorksheets']
                ];
             } else {
                 // Generic chunking: 3 properties per chunk
                 const chunkSize = 3;
                 for (let i = 0; i < allKeys.length; i += chunkSize) {
                     chunks.push(allKeys.slice(i, i + chunkSize));
                 }
             }
          }

          let accumulatedJson: Record<string, unknown> = {};

          for (let i = 0; i < chunks.length; i++) {
             const chunkKeys = chunks[i];
             
             // Build sub-schema for this chunk
             const chunkSchema = {
                type: tool.outputSchema.type,
                properties: {} as Record<string, unknown>,
                required: [] as string[]
             };
             
             for (const key of chunkKeys) {
                 if (tool.outputSchema.properties[key]) {
                     chunkSchema.properties[key] = tool.outputSchema.properties[key];
                 }
                 if (tool.outputSchema.required?.includes(key)) {
                     chunkSchema.required.push(key);
                 }
             }

             const parts = [...partsBase];
             if (Object.keys(accumulatedJson).length > 0) {
                parts.push({
                   text: `\n\n--- PREVIOUSLY GENERATED SECTIONS ---\nYou have already generated the following sections. Do NOT generate them again. Continue logically from here:\n${JSON.stringify(accumulatedJson, null, 2)}`
                });
             }
             
             parts.push({
                 text: `\n\n--- CURRENT TASK ---\nNow, generate ONLY the following sections matching the exact schema: ${chunkKeys.join(', ')}.`
             });

             const stream = await gemini.models.generateContentStream({
                model: modelName,
                contents: [
                  { role: 'user', parts }
                ],
                config: {
                  systemInstruction: globalPersona + tool.systemPrompt,
                  responseMimeType: 'application/json',
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  responseSchema: chunkSchema as any,
                  temperature: 0.2,
                  topP: 0.8,
                  maxOutputTokens: 8192, // Max allowed for flash
                }
             });

             let chunkJsonString = "";
             for await (const chunk of stream) {
                if (chunk.text) {
                  chunkJsonString += chunk.text;
                }
             }
             
             try {
                const parsedChunk = JSON.parse(chunkJsonString);
                accumulatedJson = { ...accumulatedJson, ...parsedChunk };
                // Send the merged JSON so far to the client, separated by NDJSON newline separator
                controller.enqueue(encoder.encode(JSON.stringify(accumulatedJson) + "\n"));
             } catch (err) {
                console.error("Chunk parsing error:", err, "Raw:", chunkJsonString);
                // If it fails, try to just enqueue the raw chunk if we can't parse it, though we rely on NDJSON
             }
          }
          
          controller.close();
        } catch (error: unknown) {
          console.error("Streaming error:", error);
          const errorMessage = error instanceof Error ? error.message : 'Unknown streaming error';
          const errorJson = JSON.stringify({ error: errorMessage });
          controller.enqueue(encoder.encode(`\n\n${errorJson}`));
          controller.close();
        }
      }
    });

    return new Response(readable, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Content-Type-Options': 'nosniff',
      }
    });

  } catch (error: unknown) {
    console.error('Generation Error:', error);

    const errorMessage = error instanceof Error ? error.message : 'Unknown generation error';

    if (errorMessage.includes('prepayment credits are depleted') || errorMessage.includes('RESOURCE_EXHAUSTED')) {
      return NextResponse.json({
        error: 'Service limit reached. Please try again later or contact support.'
      }, { status: 429 });
    }

    return NextResponse.json({ error: errorMessage || 'Failed to generate content' }, { status: 500 });
  }
}
