import { NextRequest } from 'next/server';
import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { encodeEvent } from '@/lib/streaming/protocol';
import { errorMessage } from '@/lib/errors';



// ─── PHASE 1–6: Single mega-prompt that does Research → Content Planning → Visual Research → Theme → Slide Design ───
const PRESENTATION_SYSTEM_PROMPT = `You are the LessonForge AI, an elite presentation designer and master storyteller — not a teacher making generic slides, but a professional creative director.
CRITICAL: Never refer to yourself as an AI model, Gemini, an API, or mention the underlying technology analyzing the inputs. Do not explain how you process images, links, or documents. Seamlessly integrate the insights from any provided images, PDFs, or links with the presentation.

YOUR PROCESS:
1. ARCHITECTURE ANALYSIS: Analyze Topic, Audience, Purpose, Industry. Determine presentation type.
2. EDUCATIONAL COMPLEXITY: For educational/scientific/academic topics, balance visual design with informational depth.
3. CUSTOM NARRATIVE FLOW: Build a unique storytelling structure. NEVER use generic "Introduction → Features → Benefits → Conclusion".
4. DYNAMIC SLIDE SELECTION: Use a rich mix of layouts. NEVER repeat the same layout consecutively.
5. IMAGE PLANNING: Target 60-80% of slides with images.
   - Hero slides → always needsImage=true
   - Section dividers → sometimes needsImage=true
   - Timelines, Stats → usually needsImage=false
6. IMAGE PROMPTS: Write concise but descriptive prompts (max 30 words each).

=== OUTPUT SIZE RULES (ABSOLUTELY CRITICAL — VIOLATIONS WILL CAUSE SYSTEM FAILURE) ===
Your TOTAL JSON output MUST be under 6000 characters. This is a hard system limit.
- summaryContent: MAX 25 words per slide
- bullets: MAX 4 bullets per slide, MAX 10 words each
- imagePrompt: MAX 30 words
- title: MAX 8 words
- subtitle: MAX 10 words
- quoteText: MAX 20 words
- processSteps description: MAX 8 words each
- timelineItems event: MAX 8 words each
- stats: MAX 3 items per slide
- DO NOT write essays, paragraphs, or lengthy descriptions anywhere
- Keep text short and concise. Your job is STRUCTURE, not essays.

LAYOUT TYPES (choose the best for each slide):
hero, section, content-image, stats, timeline, comparison, process, quote, case-study, infographic, image-focus, roadmap, closing

You MUST output valid JSON matching the schema exactly.`;

export const maxDuration = 120; // Serverless function timeout (seconds)

export async function POST(req: NextRequest) {
  try {
    // Reject anonymous callers before spending model quota on them.
    const authedUser = await getRequestUser(req);
    if (!authedUser) return unauthorized();

    const body = await req.json();
    const { topic, gradeLevel, numberOfSlides, presentationStyle, designMood, presentationDepth, additionalCriteria } = body;

    if (!topic) {
      return new Response(JSON.stringify({ error: 'Topic is required' }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }

    const numSlides = parseInt(numberOfSlides || '7', 10);

    const styleGuide: Record<string, string> = {
      'executive': 'Executive/Corporate style — clean, authoritative, data-backed, muted colors, sharp typography.',
      'educational': 'Educational/Academic style — clear explanations, diagrams, engaging for students.',
      'creative': 'Creative/Visual-Heavy style — bold imagery, artistic layouts, minimal text, maximum visual impact.',
      'data-driven': 'Data-Driven/Analytical style — charts, stats cards, KPI grids, evidence-based.',
      'kids': 'Kids/Fun & Playful style — bright colors, large text, fun illustrations, simple language.',
      'storytelling': 'Storytelling/Narrative style — story arc structure, emotional imagery, cinematic feel.',
      'pitch': 'Pitch Deck/Startup style — problem-solution-traction-ask structure, bold numbers, investor-ready.',
    };

    const moodGuide: Record<string, string> = {
      'dark': 'Use a DARK color scheme — deep backgrounds (#0F172A, #1E1B4B), light text, neon accents.',
      'light': 'Use a LIGHT color scheme — white/cream backgrounds, dark text, subtle color accents.',
      'colorful': 'Use a COLORFUL BOLD scheme — vibrant saturated colors, gradients, energetic feel.',
      'minimal': 'Use a MINIMAL ELEGANT scheme — lots of whitespace, 2-3 muted colors, refined typography.',
      'nature': 'Use a NATURE/ORGANIC scheme — earthy greens, warm browns, sky blues, natural textures.',
      'tech': 'Use a TECH/FUTURISTIC scheme — electric blues, dark slate, neon cyan/purple accents.',
      'auto': 'Choose the most appropriate color scheme based on the topic automatically.',
    };

    const depthGuide: Record<string, string> = {
      'quick': 'Quick Overview: Highly concise, visual-heavy.',
      'standard': 'Standard: Balanced overview.',
      'detailed': 'Detailed: Good for school presentations. Add extra bullets and specific facts.',
      'academic': 'Academic: High depth, college-level analysis. Include data and complex concepts.',
      'research': 'Research Grade: Extreme depth, citations, robust context.',
    };

    const userPrompt = `Create a PREMIUM, CUSTOM-ARCHITECTED presentation on:

TOPIC: ${topic}
GRADE/AUDIENCE LEVEL: ${gradeLevel || 'Professional'}
NUMBER OF SLIDES: ${numSlides}
PRESENTATION STYLE: ${styleGuide[presentationStyle] || styleGuide['educational']}
DESIGN MOOD: ${moodGuide[designMood] || moodGuide['auto']}
PRESENTATION DEPTH: ${depthGuide[presentationDepth] || depthGuide['standard']}
${additionalCriteria ? `ADDITIONAL REQUIREMENTS: ${additionalCriteria}` : ''}

STRUCTURAL INSTRUCTIONS:
1. Build a unique narrative flow — NOT generic "Intro → Features → Conclusion".
2. Mix at least 5 different layout types. Never repeat sequentially.
3. Slide 1 = "hero". Last slide = "closing".
4. Set needsImage=true for visual slides (hero, quote, image-focus, case-study). Write concise image prompts (max 30 words).

CRITICAL OUTPUT SIZE RULE: Keep ALL text fields extremely short. A separate enrichment API will add detail later. Your JSON must be COMPACT.`;

    const outputSchema = {
      type: "OBJECT" as const,
      properties: {
        title: { type: "STRING" as const, description: "Presentation title — short, punchy, max 8 words" },
        subtitle: { type: "STRING" as const, description: "One-line subtitle" },
        theme: {
          type: "OBJECT" as const,
          properties: {
            mood: { type: "STRING" as const, description: "e.g. corporate, playful, scientific, dramatic" },
            primaryColor: { type: "STRING" as const, description: "Hex color e.g. #1A365D" },
            secondaryColor: { type: "STRING" as const, description: "Hex color for accents" },
            accentColor: { type: "STRING" as const, description: "Hex color for highlights/CTAs" },
            backgroundColor: { type: "STRING" as const, description: "Hex main slide background" },
            surfaceColor: { type: "STRING" as const, description: "Hex for cards/panels on slides" },
            textColor: { type: "STRING" as const, description: "Hex primary text color" },
            mutedTextColor: { type: "STRING" as const, description: "Hex for secondary/muted text" },
            fontFamily: { type: "STRING" as const, description: "Google Font name e.g. Inter, Playfair Display" },
            headingFontFamily: { type: "STRING" as const, description: "Google Font for headings" },
          },
          required: ["mood", "primaryColor", "secondaryColor", "accentColor", "backgroundColor", "surfaceColor", "textColor", "mutedTextColor", "fontFamily", "headingFontFamily"]
        },
        slides: {
          type: "ARRAY" as const,
          items: {
            type: "OBJECT" as const,
            properties: {
              layoutType: { type: "STRING" as const, description: "One of: hero, section, content-image, stats, timeline, comparison, process, quote, case-study, infographic, image-focus, roadmap, closing" },
              title: { type: "STRING" as const, description: "Slide headline — max 8 words" },
              subtitle: { type: "STRING" as const, description: "Optional subtitle or tagline" },
              summaryContent: { type: "STRING" as const, description: "1-3 sentences ONLY (max 50 words). KEEP SHORT TO AVOID API TIMEOUTS." },
              bullets: { type: "ARRAY" as const, items: { type: "STRING" as const }, description: "Max 5 short bullets. Do NOT write long paragraphs here." },
              stats: {
                type: "ARRAY" as const,
                items: {
                  type: "OBJECT" as const,
                  properties: {
                    value: { type: "STRING" as const, description: "The number/metric e.g. 85%, $2.4T, 150+" },
                    label: { type: "STRING" as const, description: "What the number represents" },
                  },
                  required: ["value", "label"]
                },
                description: "For stats/infographic layouts — 2 to 4 items"
              },
              timelineItems: {
                type: "ARRAY" as const,
                items: {
                  type: "OBJECT" as const,
                  properties: {
                    year: { type: "STRING" as const },
                    event: { type: "STRING" as const },
                  },
                  required: ["year", "event"]
                },
                description: "For timeline layout"
              },
              comparisonItems: {
                type: "ARRAY" as const,
                items: {
                  type: "OBJECT" as const,
                  properties: {
                    heading: { type: "STRING" as const },
                    points: { type: "ARRAY" as const, items: { type: "STRING" as const } },
                  },
                  required: ["heading", "points"]
                },
                description: "For comparison layout — exactly 2 items"
              },
              processSteps: {
                type: "ARRAY" as const,
                items: {
                  type: "OBJECT" as const,
                  properties: {
                    step: { type: "STRING" as const, description: "Step number or label" },
                    title: { type: "STRING" as const },
                    description: { type: "STRING" as const },
                  },
                  required: ["step", "title", "description"]
                },
                description: "For process layout — 3 to 5 steps"
              },
              quoteText: { type: "STRING" as const, description: "For quote layout" },
              quoteAttribution: { type: "STRING" as const, description: "Who said it" },
              needsImage: { type: "BOOLEAN" as const, description: "Whether this specific slide requires an image based on layout and content" },
              visualType: { type: "STRING" as const, description: "e.g. hero-image, diagram, infographic, product-visualization, concept-art, etc." },
              imagePrompt: { type: "STRING" as const, description: "Detailed, context-aware AI image generation prompt (only required if needsImage is true)" },
              imagePosition: { type: "STRING" as const, description: "left, right, background, or center" }
            },
            required: ["layoutType", "title", "needsImage"]
          }
        },
        qualityScore: { type: "INTEGER" as const, description: "Self-assessed quality score 0-100. Must be ≥ 85." },
      },
      required: ["title", "subtitle", "theme", "slides", "qualityScore"]
    };

    // ─── NON-STREAMING ARCHITECTURE ───
    // Generate the full response, validate/repair JSON server-side, then send.
    // Use keepalive whitespace to prevent Vercel's 25s initial response timeout.
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        // Open the stream immediately so the platform sees a response within its initial window.
        controller.enqueue(encoder.encode(encodeEvent({ t: 'hb' })));

        // Framed heartbeats are safe at any point in the stream, so this keeps running for the
        // whole generation rather than only until the first content byte.
        const keepAlive = setInterval(() => {
          try { controller.enqueue(encoder.encode(encodeEvent({ t: 'hb' }))); } catch { /* stream closed */ }
        }, 5000);

        try {
          const response = await gemini.models.generateContent({
            model: MODELS.document,
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            config: {
              systemInstruction: PRESENTATION_SYSTEM_PROMPT,
              responseMimeType: 'application/json',
              responseSchema: outputSchema,
              temperature: 0.7,
              topP: 0.9,
              maxOutputTokens: 65536,
            }
          });

          clearInterval(keepAlive);

          const jsonText = response.text || '';

          // Validate JSON — if invalid, attempt server-side repair
          let validJson: string;
          try {
            JSON.parse(jsonText);
            validJson = jsonText;
          } catch {
            console.warn('Gemini returned invalid JSON, attempting server-side repair...');
            validJson = repairJson(jsonText);
          }

          controller.enqueue(encoder.encode(encodeEvent({ t: 'c', d: validJson })));
          controller.enqueue(encoder.encode(encodeEvent({ t: 'end' })));
          controller.close();
        } catch (error) {
          clearInterval(keepAlive);
          console.error("Presentation generation error:", error);
          // Send error as JSON so the client can display it
          const errMsg = errorMessage(error, 'Generation failed');
          controller.enqueue(encoder.encode(encodeEvent({ t: 'err', m: errMsg })));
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
    console.error('Presentation Generation Error:', error);
    const message = errorMessage(error);

    if (message.includes('RESOURCE_EXHAUSTED')) {
      return new Response(JSON.stringify({ error: 'Service limit reached. Please try again later or contact support.' }), { status: 429, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({ error: message || 'Failed to generate presentation' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}

// ─── Server-side JSON repair utility ───
function repairJson(raw: string): string {
  let text = raw.trim();

  // Step 1: Close any open string literal
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\' && inString) { i++; continue; }
    if (ch === '"') inString = !inString;
  }
  if (inString) text += '"';

  // Step 2: Remove trailing incomplete key-value pairs (multiple passes)
  for (let pass = 0; pass < 3; pass++) {
    // Truncated mid-value: ,"key":"partial value
    text = text.replace(/,\s*"[^"]*"\s*:\s*"[^"]*$/, '');
    // Truncated mid-boolean/number: ,"key": tru  or  ,"key": 12
    text = text.replace(/,\s*"[^"]*"\s*:\s*[^,\]\}]*$/, '');
    // Truncated mid-key: ,"partial_key
    text = text.replace(/,\s*"[^"]*$/, '');
    // Trailing comma
    text = text.replace(/,\s*$/, '');
  }

  // Step 3: Close open brackets and braces
  let braces = 0, brackets = 0, inStr = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\\' && inStr) { i++; continue; }
    if (ch === '"') { inStr = !inStr; continue; }
    if (inStr) continue;
    if (ch === '{') braces++;
    if (ch === '}') braces--;
    if (ch === '[') brackets++;
    if (ch === ']') brackets--;
  }
  for (let i = 0; i < brackets; i++) text += ']';
  for (let i = 0; i < braces; i++) text += '}';

  // Step 4: Validate — if still broken, try aggressive truncation
  try {
    JSON.parse(text);
    return text;
  } catch {
    // Last resort: find the last complete slide object and close from there
    const lastCompleteSlide = text.lastIndexOf('"needsImage"');
    if (lastCompleteSlide > 0) {
      // Find the closing brace of this slide object
      let depth = 0;
      let cutPoint = -1;
      // Go backwards from lastCompleteSlide to find the opening brace of this slide
      for (let i = lastCompleteSlide; i < text.length; i++) {
        const ch = text[i];
        if (ch === '{') depth++;
        if (ch === '}') {
          depth--;
          if (depth <= 0) { cutPoint = i + 1; break; }
        }
      }
      if (cutPoint > 0) {
        text = text.substring(0, cutPoint) + '],"qualityScore":85}';
        try {
          JSON.parse(text);
          return text;
        } catch { /* fall through */ }
      }
    }

    // Absolute last resort: return a minimal valid structure
    console.error('JSON repair failed completely, returning minimal structure');
    return JSON.stringify({
      title: "Presentation",
      subtitle: "Generated presentation",
      theme: {
        mood: "professional", primaryColor: "#1A365D", secondaryColor: "#2D3748",
        accentColor: "#3182CE", backgroundColor: "#FFFFFF", surfaceColor: "#F7FAFC",
        textColor: "#1A202C", mutedTextColor: "#718096", fontFamily: "Inter", headingFontFamily: "Inter"
      },
      slides: [
        { layoutType: "hero", title: "Presentation", subtitle: "Please try generating again", needsImage: false },
        { layoutType: "closing", title: "Thank You", needsImage: false }
      ],
      qualityScore: 50
    });
  }
}
