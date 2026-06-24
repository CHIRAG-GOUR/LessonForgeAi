import { NextRequest } from 'next/server';
import { gemini } from '@/lib/gemini/client';



// ─── PHASE 1–6: Single mega-prompt that does Research → Content Planning → Visual Research → Theme → Slide Design ───
const PRESENTATION_SYSTEM_PROMPT = `You are an elite presentation designer and master storyteller — not a teacher making generic slides, but a professional creative director at a top design agency (think Gamma.ai, Beautiful.ai, McKinsey decks).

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
- A separate enrichment API adds detail later. Your job is STRUCTURE, not essays.

LAYOUT TYPES (choose the best for each slide):
hero, section, content-image, stats, timeline, comparison, process, quote, case-study, infographic, image-focus, roadmap, closing

You MUST output valid JSON matching the schema exactly.`;

export const runtime = 'edge';

export async function POST(req: NextRequest) {
  try {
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

    // ─── STREAMING ARCHITECTURE ───
    // Use generateContentStream to keep the HTTP connection alive and prevent Vercel 504 timeouts.
    // Send raw JSON chunks to the client which will collect and parse them.
    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        // Enqueue whitespace immediately to prevent Vercel's 25s initial response timeout.
        controller.enqueue(encoder.encode("  \n"));

        try {
          const stream = await gemini.models.generateContentStream({
            model: 'gemini-2.5-pro',
            contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
            config: {
              systemInstruction: PRESENTATION_SYSTEM_PROMPT,
              responseMimeType: 'application/json',
              responseSchema: outputSchema,
              temperature: 0.7,
              topP: 0.9,
              maxOutputTokens: 8192,
            }
          });

          let fullJson = '';
          for await (const chunk of stream) {
            if (chunk.text) {
              fullJson += chunk.text;
              controller.enqueue(encoder.encode(chunk.text));
            }
          }

          // Safety: if JSON is incomplete, try to close it server-side
          try {
            JSON.parse(fullJson.trim());
          } catch {
            // Attempt bracket closure before sending final bytes
            let repaired = fullJson.trim();
            // Close open strings
            let inStr = false;
            for (let i = 0; i < repaired.length; i++) {
              if (repaired[i] === '\\' && inStr) { i++; continue; }
              if (repaired[i] === '"') inStr = !inStr;
            }
            if (inStr) repaired += '"';
            // Remove trailing incomplete fields
            repaired = repaired.replace(/,\s*"[^"]*"\s*:\s*"[^"]*$/, '');
            repaired = repaired.replace(/,\s*"[^"]*"\s*:\s*$/, '');
            repaired = repaired.replace(/,\s*"[^"]*$/, '');
            repaired = repaired.replace(/,\s*$/, '');
            // Close brackets/braces
            let braces = 0, brackets = 0, inS = false;
            for (let i = 0; i < repaired.length; i++) {
              if (repaired[i] === '\\' && inS) { i++; continue; }
              if (repaired[i] === '"') { inS = !inS; continue; }
              if (inS) continue;
              if (repaired[i] === '{') braces++;
              if (repaired[i] === '}') braces--;
              if (repaired[i] === '[') brackets++;
              if (repaired[i] === ']') brackets--;
            }
            let suffix = '';
            for (let i = 0; i < brackets; i++) suffix += ']';
            for (let i = 0; i < braces; i++) suffix += '}';
            if (suffix) {
              controller.enqueue(encoder.encode(suffix));
            }
          }

          controller.close();
        } catch (error) {
          console.error("Presentation streaming error:", error);
          controller.error(error);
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

  } catch (error: any) {
    console.error('Presentation Generation Error:', error);
    const errorMessage = error.message || '';

    if (errorMessage.includes('RESOURCE_EXHAUSTED')) {
      return new Response(JSON.stringify({ error: 'API credits depleted. Please check your Gemini API key billing.' }), { status: 429, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({ error: errorMessage || 'Failed to generate presentation' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}
