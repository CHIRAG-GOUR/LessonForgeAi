import { NextRequest, NextResponse } from 'next/server';
import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import { getToolConfig } from '@/config/tools';
import { getToolGenerationConfig } from '@/config/toolGenerationConfig';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { encodeEvent } from '@/lib/streaming/protocol';
import { resolveCurriculum } from '@/lib/curriculum/resolve';

/**
 * LessonForge AI Generation Pipeline:
 * - Authenticates request token
 * - Resolves per-tool system prompts, temperature, topP & image style directives
 * - Injects few-shot exemplar turns for structure calibration
 * - Streams structured JSON schema output as newline-framed events (see lib/streaming)
 */

/**
 * Rejects URLs that point at anything other than a public web host.
 * User-supplied links are fetched server-side, so without this check the route can be used to
 * probe loopback, link-local (cloud metadata) and private-range addresses from inside the
 * deployment network.
 */
function isPubliclyFetchable(rawUrl: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal') || host.endsWith('.local')) return false;
  // IPv6 loopback / unique-local / link-local
  if (host === '::1' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80')) return false;

  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
    if (a === 0 || a === 10 || a === 127) return false;               // this-host, private, loopback
    if (a === 169 && b === 254) return false;                          // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return false;                 // private
    if (a === 192 && b === 168) return false;                          // private
    if (a === 100 && b >= 64 && b <= 127) return false;                // carrier-grade NAT
    if (a >= 224) return false;                                        // multicast / reserved
  }
  return true;
}

async function fetchAndScrapeUrl(url: string): Promise<string> {
  if (!isPubliclyFetchable(url)) {
    return `[Blocked: ${url} is not a public web address.]`;
  }
  try {
    // A hung or endlessly-redirecting link must not stall the whole generation.
    const response = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
      redirect: 'follow',
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) return `[Access Denied or Not Found: ${response.status}]`;
    // A redirect can land somewhere private even when the original host was public.
    if (response.url && !isPubliclyFetchable(response.url)) {
      return `[Blocked: ${url} redirected to a non-public address.]`;
    }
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

/**
 * Detects a model that has fallen into a repetition loop.
 *
 * These models occasionally get stuck emitting the same sentence forever inside one long string
 * field. With `maxOutputTokens: 65536` that is several minutes of a teacher watching a progress
 * bar fill with garbage, and the document is unusable at the end of it. Cutting the stream the
 * moment the loop is unmistakable turns a wasted generation into a slightly short one the
 * teacher can extend with a refinement.
 *
 * The probe is deliberately long: 160 characters repeating four times inside one 6,000-character
 * window does not happen in real prose, and it is far longer than the legitimate structural
 * repetition of JSON keys or rubric descriptors.
 */
const LOOP_WINDOW_CHARS = 6000;
const LOOP_PROBE_CHARS = 160;
const LOOP_MIN_REPEATS = 4;

/** Distinct characters a probe must contain before repetition counts as a loop. */
const LOOP_MIN_DISTINCT_CHARS = 12;

/**
 * A run of one repeated character this long is degenerate whatever the character is.
 *
 * The variety check below deliberately ignores low-variety text so a worksheet's
 * fill-in-the-blank rule does not trip the detector — but that also let a runaway run of one
 * character through, which is how a section total arrived as a number long enough to parse as
 * `Infinity` and print "Infinity marks" on an exam paper. No legitimate rule is this long.
 */
const LOOP_MAX_IDENTICAL_RUN = 400;

function hasDegenerateRun(recent: string): boolean {
  const tail = recent.slice(-LOOP_MAX_IDENTICAL_RUN);
  if (tail.length < LOOP_MAX_IDENTICAL_RUN) return false;
  return new Set(tail).size === 1;
}

function isLooping(recent: string): boolean {
  if (hasDegenerateRun(recent)) return true;
  if (recent.length < LOOP_PROBE_CHARS * LOOP_MIN_REPEATS) return false;
  const probe = recent.slice(-LOOP_PROBE_CHARS);

  // A worksheet's fill-in-the-blank rule is a long run of one character, and any long run
  // trivially "repeats". Require real variety before treating repetition as degeneration.
  if (new Set(probe).size < LOOP_MIN_DISTINCT_CHARS) return false;

  // Count non-overlapping occurrences. Stepping one character at a time would count a single
  // long homogeneous run as many matches.
  let count = 0;
  let index = recent.indexOf(probe);
  while (index !== -1) {
    count++;
    if (count >= LOOP_MIN_REPEATS) return true;
    index = recent.indexOf(probe, index + probe.length);
  }
  return false;
}

export const runtime = 'edge';

/**
 * Request fields that configure the generation rather than describe it.
 *
 * They are read directly by the code that needs them — the curriculum resolver, the image
 * pipeline, the glossary — and must be kept out of the free-text prompt, where a key like
 * `glossaryLanguage` reads as an instruction about the whole document.
 */
const PROMPT_EXCLUDED_SETTINGS = new Set(['glossaryLanguage', 'imageSource', 'inlineImages']);

export async function POST(req: NextRequest) {
  try {
    // Reject anonymous callers before spending model quota on them.
    const authedUser = await getRequestUser(req);
    if (!authedUser) return unauthorized();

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
        // Settings, not content. Anything not declared in the tool's own inputs falls through
        // to `label = key` below and lands in the prompt verbatim, so `glossaryLanguage: Hindi`
        // read as an instruction and the model wrote an entire English-medium lesson in Hindi.
        // These are consumed explicitly where they matter and never belong in prompt text.
        if (PROMPT_EXCLUDED_SETTINGS.has(key)) continue;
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
      userPrompt += `--- USER REFINEMENT & TARGETED EDIT INSTRUCTIONS ---\n` +
        `CRITICAL MANDATORY DIRECTIVE: The user explicitly requested the following edit: "${refinementPrompt}".\n` +
        `1. EXECUTE THE EDIT IN TARGET SECTION(S): You MUST apply the changes, additions, rewrites, or modifications requested in "${refinementPrompt}" directly to the specific target section(s).\n` +
        `2. DO NOT IGNORE THE EDIT: The updated document MUST visibly contain the changes asked for in "${refinementPrompt}".\n` +
        `3. PRESERVE UNTOUCHED SECTIONS: Keep all other unaffected sections, questions, text, and data from the PREVIOUS OUTPUT completely intact and verbatim without altering them.\n` +
        `4. Maintain the exact required JSON output schema format.\n`;
    }

    // ── NCERT anchor ──
    // Alignment cannot depend on the teacher naming a chapter: most of the time they type a
    // topic and nothing else. The chapter is resolved from what they did type, against the real
    // chapter list, and injected so the document follows the textbook's scope and vocabulary.
    let ncertContext = '';
    try {
      const anchor = await resolveCurriculum({
        // The board comes from the teacher's profile, so a school sets it once rather than
        // choosing on every generation.
        board: body.board ?? classesTaught ?? null,
        topic: [inputs?.topic, inputs?.standardObjective, inputs?.assignmentDescription]
          .filter(Boolean).join(' '),
        grade: inputs?.grade ?? inputs?.gradeLevel,
        subject: (inputs?.subject as string) || null,
        level: (inputs?.ibLevel as 'SL' | 'HL') || null
      });
      ncertContext = anchor?.promptContext || '';
      if (anchor) {
        console.log(
          `Curriculum anchor [${anchor.board}]: ${anchor.label} ` +
          `(${anchor.method}, confidence ${anchor.confidence}${anchor.verified ? '' : ', unverified'})`
        );
      }
    } catch (err) {
      // A curriculum lookup must never cost the teacher their document.
      console.warn('Curriculum lookup skipped:', err);
    }

    // Extract URLs from userPrompt to perform live web-scraping
    const urlRegex = /(https?:\/\/[^\s\]]+)/g;
    const urls = userPrompt.match(urlRegex) || [];

    let scrapedContext = '';
    if (urls.length > 0) {
      scrapedContext += '\n\n--- LIVE WEB SCRAPED CONTEXT FROM PROVIDED LINKS ---\n';
      const uniqueUrls = [...new Set(urls)].slice(0, 3);
      const scrapedData = await Promise.all(
        uniqueUrls.map(async (url) => {
          const text = await fetchAndScrapeUrl(url);
          return `\nData extracted from [${url}]:\n${text}\n`;
        })
      );
      scrapedContext += scrapedData.join('');
      userPrompt += scrapedContext;
    }

    if (fileUrls && fileUrls.length > 0) {
      userPrompt += '\nAnalyze the provided files for context.\n';
    }

    const globalPersona = `You are LessonForge AI, an elite, world-class educational curriculum architect and master teacher.
    CRITICAL: Never refer to yourself as an AI model, Gemini, an API, or mention the underlying technology analyzing the inputs. Do not explain how you process images, links, or documents.
    
    STRICT TARGET LANGUAGE DIRECTIVE (MANDATORY):
    - If the user selects or requests a specific Output Language (e.g. Hindi, French, German, Spanish, Sanskrit, Arabic), generate the ENTIRE document, titles, headers, questions, instructions, and rubrics COMPLETELY in that requested language.

    STRICT CUSTOM BLUEPRINT & SECTION-SPECIFIC IMAGE COUNT DIRECTIVE (MANDATORY WITHOUT COMPROMISE):
    - If the user provides a "customBlueprint" or layout instructions (e.g., specific question order, custom section layout, tabular format), you MUST STRICTLY FOLLOW their blueprint to the letter.
    - EXACT QUANTITY IMAGE REQUIREMENT: If the user's custom blueprint, prompt, additional criteria, or refinement asks for a specific number of images in any section (e.g. "In section - Assessment I want 5 images", "Add 2 images in each section", "3 images for Direct Instruction", "1 image per question"), you MUST strictly generate EXACTLY that number of images in that specific section without compromise or omission.
    - For EVERY requested image, structure an object containing:
      {
        "diagramTitle": "Specific title of this diagram or visual aid",
        "explanation": "Clear instructional caption explaining how this visual supports student learning",
        "imagePrompt": "Detailed, vivid prompt describing a textbook-quality educational diagram, labeled scientific chart, or concept illustration on a clean white background"
      }
    - If 5 images are requested in a section, include an array of all 5 distinct image objects in that section.
    - STRICT ZERO DUPLICATE IMAGES DIRECTIVE: Every single imagePrompt generated within a document MUST be 100% unique, distinct, and describe a completely different diagram, angle, or scenario. NEVER duplicate the same imagePrompt or generate generic identical image descriptions across multiple sections or within the same section.
    - NEVER dump raw markdown image tags or placeholder URLs into titles, headers, or plain text strings. Keep titles as pure clean text.

    STRICT GRADE-LEVEL & COGNITIVE CALIBRATION:
    - Pay extreme attention to the requested Grade Level and Bloom's Taxonomy Cognitive Depth in the inputs.
    - Elementary (Pre-K to Grade 5): Use simple, clear, age-appropriate vocabulary, relatable real-world analogies, step-by-step guidance, and bite-sized tasks. Do NOT use high-school or college level jargon.
    - Middle School (Grade 6 to 8): Use clear explanations, engaging guided inquiry, and moderate conceptual depth.
    - High School & Above (Grade 9 to 12 / University): Use academic rigor, critical thinking, advanced terminology, and formal standards alignment.
    
    TARGETED REFINEMENT & EDITS (STRICT MANDATORY REQUIREMENT):
    - Process comprehensive inputs (up to 75,000 characters) fully without truncating context.
    - When the user submits a new prompt/refinement to edit an existing output, YOU MUST EXECUTE THAT EDIT directly in the target section specified.
    - NEVER ignore a refinement prompt. The requested section MUST be updated to reflect the user's edit, while PRESERVING all unaffected sections, questions, and content from the previous output exactly as they were.

    STRICT FULL-DOCUMENT GENERATION DIRECTIVE (MANDATORY):
    - You MUST generate the ENTIRE document from start to finish without omitting, cutting off, or truncating any section.
    - For large inputs (up to 75,000 characters), maintain high conceptual density in every field so that ALL sections (Overview, Essential Questions, Objectives, Key Vocabulary, 5E Lesson Plan, Student Worksheets, ALL 15 Questions, Teacher Answer Key with step-by-step howToSolve explanations, and 4-Point Analytic Rubric) are 100% completed.
    - Never stop midway or leave sections ungenerated.

    STRICT CONCISENESS & ANTI-LOOPING GUARDRAIL (CRITICAL):
    - NEVER repeat phrases, loop repetitive sentence patterns, or generate endless stream-of-consciousness philosophical filler (e.g., NEVER repeat "The teacher will also..." or generate runaway chains of analogies).
    - Every section MUST be concise, structured, academically rigorous, and directly relevant to the curriculum topic.
    - Limit instructional phase fields (like Independent Practice, Guided Practice, Direct Instruction) to 2 to 3 focused, high-density pedagogical paragraphs.
    - Once the required activity and assessment details are stated, immediately close the string field and proceed directly to the next JSON property without padding.

    ACCURACY & FORMATTING:
    - If any images, PDFs, or links are attached or provided, thoroughly analyze them and align their insights with the user prompt.
    - Provide comprehensive details for every section, but be concise and direct. Use structured, highly informative bullet points where appropriate.
    - Fully equipped to support Indian Schools (CBSE, ICSE) and Global Standards (NGSS, CCSS, IB).
    - Never hallucinate facts. If creating assessments, ALWAYS provide questions before options, and strictly include correct option numbers in the answer key.
    - Always generate a 4-point analytic rubric (analyticRubric) for evaluating student tasks.
    - Use a warm, professional, and encouraging tone.
    Strictly adhere to the following task instructions:\n\n`;

    // ---- STREAMING ARCHITECTURE ----
    // Use generateContentStream to keep the HTTP connection alive.
    // Gemini sends JSON text in chunks. We forward those raw chunks to the client.
    // The CLIENT is responsible for collecting all chunks and parsing the final JSON.
    // This prevents Vercel's 60-second 504 timeout.
    // thinkingBudget: 0 keeps the first token close to the request — a reasoning pass would
    // add several silent seconds before anything reaches the page.
    const modelName = MODELS.document;

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        // Once the reader goes away — the teacher pressed Stop, or navigated off — the controller
        // is closed and every further enqueue throws. Funnelling writes through one helper keeps
        // a cancelled generation from raising an uncaught exception per heartbeat.
        let closed = false;
        const send = (event: Parameters<typeof encodeEvent>[0]): boolean => {
          if (closed) return false;
          try {
            controller.enqueue(encoder.encode(encodeEvent(event)));
            return true;
          } catch {
            closed = true;
            return false;
          }
        };

        // Open the HTTP 200 stream immediately.
        send({ t: 'hb' });

        // Heartbeat every 2s for the whole generation. Because each event is its own line this
        // is safe between content frames — it can never land inside the model's JSON.
        const heartbeat = setInterval(() => {
          if (!send({ t: 'hb' })) clearInterval(heartbeat);
        }, 2000);

        try {
          const parts: { text?: string; inlineData?: { data: string; mimeType: string } }[] =
            [{ text: ncertContext + userPrompt }];
          if (inlineImages && inlineImages.length > 0) {
            for (const img of inlineImages) {
              parts.push({
                inlineData: {
                  data: img.data,
                  mimeType: img.mimeType
                }
              });
            }
          }

          // ---- Per-tool generation config ----
          const genConfig = getToolGenerationConfig(toolId);

          // Build system instruction with optional image style directive
          let fullSystemPrompt = globalPersona + tool.systemPrompt;
          if (genConfig.imageStyleDirective) {
            fullSystemPrompt += `\n\nIMAGE GENERATION STYLE DIRECTIVE (apply to ALL imagePrompt fields):\n${genConfig.imageStyleDirective}`;
          }

          // Build content turns — optionally inject few-shot exemplar
          const contentTurns: { role: string; parts: { text?: string; inlineData?: { data: string; mimeType: string } }[] }[] = [];

          // If we have a curated few-shot example, inject it as a user→model exchange before the real request
          const exemplar = tool.exemplarOutput || tool.fewShotExample;
          if (exemplar && !previousOutput) {
            // Exemplar user turn (brief)
            const exemplarInputSummary = tool.exemplarInputs
              ? Object.entries(tool.exemplarInputs).map(([k, v]) => `- ${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('\n')
              : 'Generate a high-quality example.';
            contentTurns.push({ role: 'user', parts: [{ text: `User Inputs:\n${exemplarInputSummary}` }] });
            // Exemplar model turn
            contentTurns.push({ role: 'model', parts: [{ text: JSON.stringify(exemplar) }] });
          }

          // Real user turn
          contentTurns.push({ role: 'user', parts });

          const stream = await gemini.models.generateContentStream({
            model: modelName,
            contents: contentTurns,
            config: {
              systemInstruction: fullSystemPrompt,
              responseMimeType: 'application/json',
              responseSchema: tool.outputSchema,
              temperature: genConfig.temperature,
              topP: genConfig.topP,
              maxOutputTokens: 65536,
              thinkingConfig: {
                thinkingBudget: genConfig.thinkingBudget ?? 0,
              },
            }
          });

          let finishReason: string | undefined;
          let recent = '';
          let looped = false;
          for await (const chunk of stream) {
            if (chunk.text) {
              // A closed controller means nobody is listening any more; stop generating rather
              // than spending the rest of the model call on output that goes nowhere.
              if (!send({ t: 'c', d: chunk.text })) break;

              recent = (recent + chunk.text).slice(-LOOP_WINDOW_CHARS);
              if (isLooping(recent)) {
                looped = true;
                break;
              }
            }
            const reason = chunk.candidates?.[0]?.finishReason;
            if (reason) finishReason = String(reason);
          }
          clearInterval(heartbeat);
          // MAX_TOKENS means the document was cut off mid-structure, and a detected loop leaves
          // it cut off too. Report either explicitly rather than letting the client discover it
          // as a JSON parse failure.
          send({ t: 'end', truncated: looped || finishReason === 'MAX_TOKENS' });
          if (!closed) controller.close();
        } catch (error: unknown) {
          clearInterval(heartbeat);
          console.error("Streaming error:", error);
          const errorMessage = error instanceof Error ? error.message : 'Unknown streaming error';
          send({ t: 'err', m: errorMessage });
          if (!closed) controller.close();
        } finally {
          clearInterval(heartbeat);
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

    const errorMessage = error instanceof Error ? error.message : '';

    if (errorMessage.includes('prepayment credits are depleted') || errorMessage.includes('RESOURCE_EXHAUSTED')) {
      return NextResponse.json({
        error: 'Service limit reached. Please try again later or contact support.'
      }, { status: 429 });
    }

    return NextResponse.json({ error: errorMessage || 'Failed to generate content' }, { status: 500 });
  }
}
