import { NextRequest, NextResponse } from 'next/server';
import { gemini } from '@/lib/gemini/client';



// ─── PHASE 1–6: Single mega-prompt that does Research → Content Planning → Visual Research → Theme → Slide Design ───
const PRESENTATION_SYSTEM_PROMPT = `You are an elite presentation designer and master storyteller — not a teacher making generic slides, but a professional creative director at a top design agency (think Gamma.ai, Beautiful.ai, McKinsey decks).

YOUR PROCESS:
1. ARCHITECTURE ANALYSIS: Before creating any slides, analyze the Topic, Audience, Purpose, Industry, and Educational level. Determine the most appropriate presentation type.
2. EDUCATIONAL COMPLEXITY: If the topic is educational, scientific, historical, academic, technical, or research-oriented, you MUST generate detailed slide content. Do not sacrifice content quality merely to make slides visually minimal. Balance visual design with informational depth.
3. CUSTOM NARRATIVE FLOW: Create a completely custom slide architecture. DO NOT use generic structures like "Introduction → Features → Benefits → Conclusion". Every topic requires a unique storytelling structure.
4. DYNAMIC SLIDE SELECTION: Choose slide types dynamically based on the specific content. Use a rich mix of layouts. NEVER repeat the same layout consecutively.
5. IMAGE PLANNING PHASE (CRITICAL):
   Do not treat images as optional filler. Images are a core part of presentation quality.
   Target 70%–90% of slides to contain meaningful visuals.
   However, DO NOT force an image onto every single slide.
   - Hero slides → always generate images
   - Section dividers → often generate images
   - Case studies / Product showcases → generate images
   - Timelines → usually NO image
   - Comparison slides → sometimes image
   - KPI / Stat slides → charts/graphics instead (no image)
5. IMAGE GENERATION PROMPTS:
   For every slide where needsImage = true, you MUST write a phenomenal, context-aware prompt.
   Bad: "Image of solar panel"
   Good: "Ultra realistic aerial photography of a modern solar farm stretching across desert terrain during golden hour, cinematic composition, clean professional presentation style, highly detailed, landscape orientation, suitable for business presentation."
   Include: Topic, Slide purpose, Audience, Visual style, Composition, Presentation quality.
   Determine image style automatically based on topic (e.g. Technology -> Futuristic, Education -> Infographic, Business -> Corporate Photography, etc.)

CRITICAL RULES:
- ZERO TEMPLATES: No presentation should feel templated.
- CONTENT RICHNESS: DO NOT be extremely concise. Provide a proper, highly-detailed explanatory paragraph in 'summaryContent' for EVERY major slide. Ensure 'bullets' are descriptive and informative.
- Slide 1 (Hero) should be concise, but all other content slides must be textually robust.
- Speaker notes must be comprehensive scripts.

LAYOUT TYPES YOU MUST MIX DYNAMICALLY (choose the best for each slide's content):
- "hero": Full-screen dramatic opening. Large title, subtitle, background image.
- "section": Section divider. Bold text, accent color background.
- "content-image": Text on left, large image on right (or vice versa).
- "stats": 2-4 large KPI numbers with labels. Data-driven.
- "timeline": Horizontal or vertical timeline with milestones.
- "comparison": Side-by-side comparison cards.
- "process": Step-by-step flow (3-5 steps with icons/descriptions).
- "quote": Large inspirational or authoritative quote with attribution.
- "case-study": Real-world example with image and analysis.
- "infographic": Visual data representation with icons and numbers.
- "image-focus": Minimal text, stunning full-bleed image.
- "roadmap": Future plans or strategic direction.
- "closing": Summary / Thank you / Q&A / Contact information.

You MUST output valid JSON matching the schema exactly.`;

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { topic, gradeLevel, numberOfSlides, presentationStyle, designMood, presentationDepth, additionalCriteria } = body;

    if (!topic) {
      return NextResponse.json({ error: 'Topic is required' }, { status: 400 });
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
      'quick': 'Quick Overview: 8–20 words per slide. Highly concise, visual-heavy.',
      'standard': 'Standard: 20-50 words per slide. Balanced overview.',
      'detailed': 'Detailed: 80–120 words per slide. Good for school presentations. Detailed explanations.',
      'academic': 'Academic: 100–180 words per slide. High depth, college-level analysis.',
      'research': 'Research Grade: 120–250 words per slide. Extreme depth, citations, robust context.',
    };

    const userPrompt = `Create a PREMIUM, CUSTOM-ARCHITECTED presentation on:

TOPIC: ${topic}
GRADE/AUDIENCE LEVEL: ${gradeLevel || 'Professional'}
NUMBER OF SLIDES: ${numSlides}
PRESENTATION STYLE: ${styleGuide[presentationStyle] || styleGuide['educational']}
DESIGN MOOD: ${moodGuide[designMood] || moodGuide['auto']}
PRESENTATION DEPTH: ${depthGuide[presentationDepth] || depthGuide['standard']}
${additionalCriteria ? `ADDITIONAL REQUIREMENTS: ${additionalCriteria}` : ''}

CRITICAL STRUCTURAL & VISUAL INSTRUCTIONS:
1. DO NOT use a generic "Introduction -> Features -> Benefits -> Conclusion" structure.
2. Analyze the Topic, Audience, Industry, and Purpose to build a completely unique, custom narrative flow.
3. Every presentation must have a unique storytelling architecture.
4. Mix slide types dynamically (Hero, Content, Timeline, Process, Stats, Infographic, Image Focus, Case Study, Quote).
5. Slide 1 should ALWAYS be a "hero" layout. The last slide should be a "closing" layout.
6. Use at LEAST 5 different layout types across all slides. Never repeat a layout type sequentially.
7. IMAGE ORCHESTRATION: You MUST set 'needsImage' to true for ANY slide that has a low amount of text (like Quotes, Stats, Process, Comparison, Timelines) to provide a rich atmospheric background. ALWAYS generate highly descriptive image prompts. If the user explicitly asks for charts or graphs, generate a prompt describing a data visualization chart (e.g., "A modern 3D bar chart showing...").
8. Make it feel incredibly premium, tailored, and expertly crafted.`;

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
              summaryContent: { type: "STRING" as const, description: "1-2 sentences ONLY (max 20 words). KEEP EXTREMELY SHORT TO AVOID API TIMEOUTS." },
              bullets: { type: "ARRAY" as const, items: { type: "STRING" as const }, description: "Max 3 short bullets (5-10 words each). Do NOT write long paragraphs here." },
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

    const response = await gemini.models.generateContent({
      model: 'gemini-2.5-flash',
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

    const finishReason = response.candidates?.[0]?.finishReason;
    const rawText = response.text || '';

    if (!rawText) {
      throw new Error('No response from Gemini');
    }

    let presentation;

    if (finishReason === 'MAX_TOKENS') {
      console.warn('Presentation hit MAX_TOKENS — attempting JSON repair on', rawText.length, 'chars');
      presentation = attemptJsonRepair(rawText);
      if (!presentation) {
        return NextResponse.json({
          error: 'The presentation was too large and got cut off. Please reduce the number of slides and try again.'
        }, { status: 422 });
      }
    } else {
      presentation = JSON.parse(rawText);
    }

    // Set needsImage correctly based on layout, but leave imageUrl empty for client-side generation
    if (presentation.slides) {
      for (const slide of presentation.slides) {
        const imageLayouts = ['hero', 'content-image', 'image-focus', 'case-study'];
        const needsImage = imageLayouts.includes(slide.layoutType) || slide.needsImage;
        slide.needsImage = needsImage;
        slide.imageUrl = null;
      }
    }

    return NextResponse.json({ output: presentation }, { status: 200 });

  } catch (error: any) {
    console.error('Presentation Generation Error:', error);
    const errorMessage = error.message || '';

    if (errorMessage.includes('Unterminated string') || errorMessage.includes('Unexpected end of JSON') || errorMessage.includes('in JSON at position')) {
      return NextResponse.json({
        error: 'The presentation content was too long and got cut off. Please reduce the number of slides or simplify your request.'
      }, { status: 422 });
    }

    if (errorMessage.includes('RESOURCE_EXHAUSTED')) {
      return NextResponse.json({ error: 'API credits depleted. Please check your Gemini API key billing.' }, { status: 429 });
    }
    return NextResponse.json({ error: errorMessage || 'Failed to generate presentation' }, { status: 500 });
  }
}

/**
 * Attempt to repair truncated JSON by closing open strings, arrays, and objects.
 */
function attemptJsonRepair(raw: string): any | null {
  try {
    return JSON.parse(raw);
  } catch {
    // continue to repair
  }

  try {
    let text = raw.trim();

    let inString = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '\\' && inString) { i++; continue; }
      if (ch === '"') { inString = !inString; }
    }

    if (inString) text += '"';
    text = text.replace(/,\s*$/, '');

    let openBraces = 0;
    let openBrackets = 0;
    let inStr = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '\\' && inStr) { i++; continue; }
      if (ch === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (ch === '{') openBraces++;
      if (ch === '}') openBraces--;
      if (ch === '[') openBrackets++;
      if (ch === ']') openBrackets--;
    }

    for (let i = 0; i < openBrackets; i++) text += ']';
    for (let i = 0; i < openBraces; i++) text += '}';

    return JSON.parse(text);
  } catch {
    return null;
  }
}
