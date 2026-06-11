import { NextRequest, NextResponse } from 'next/server';
import { gemini } from '@/lib/gemini/client';

export const maxDuration = 120;

// ─── PHASE 1–6: Single mega-prompt that does Research → Content Planning → Visual Research → Theme → Slide Design ───
const PRESENTATION_SYSTEM_PROMPT = `You are an elite presentation designer — not a teacher making slides, but a professional creative director at a top design agency (think Gamma.ai, Beautiful.ai, McKinsey decks).

YOUR PROCESS:
1. RESEARCH the topic deeply. Extract key facts, statistics, timelines, case studies, and visual opportunities.
2. PLAN content structure. Determine the narrative arc — what story are we telling?
3. DESIGN a dynamic theme based on the topic, audience, and industry.
4. For EACH slide, choose the BEST layout type — never repeat the same layout consecutively.
5. Write CONCISE slide content. Presentations are VISUAL, not essays.

CRITICAL RULES:
- FEWER words, MORE impact. Maximum 6 words per headline. Maximum 15 words per bullet.
- NEVER create "Title + 5 bullets" for every slide. That is amateur.
- Each slide should have a DIFFERENT layout type.
- Every slide MUST have an imagePrompt — a detailed, professional image generation prompt.
- Statistics should use actual numbers, not vague claims.
- Speaker notes should be comprehensive (these are for the presenter to READ).

LAYOUT TYPES YOU MUST USE (choose the best for each slide's content):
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
- "closing": Thank you / Q&A / Contact information.

IMAGE PROMPT GUIDELINES:
Write prompts as if for Midjourney or DALL-E. Be SPECIFIC:
- Include: subject, style, lighting, composition, mood, aspect ratio
- Always add: "professional presentation quality, clean composition, 16:9 landscape"
- For corporate: "modern, executive, clean white background"
- For education: "bright, engaging, educational illustration"
- For science: "scientific diagram, detailed, informative"
- NEVER write vague prompts like "image of solar energy"

THEME GENERATION:
Analyze the topic and create a cohesive design system:
- Space/Astronomy → deep navy, cosmic purple, star white
- Nature/Environment → forest green, earth brown, sky blue
- Technology → electric blue, dark slate, neon accents
- Business/Finance → navy, gold, charcoal
- Education/Kids → bright primary colors, playful
- Healthcare → teal, white, soft blue
- History → sepia, burgundy, cream

You MUST output valid JSON matching the schema exactly.`;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { topic, gradeLevel, numberOfSlides, presentationStyle, designMood, contentDensity, additionalCriteria } = body;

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

    const densityGuide: Record<string, string> = {
      'visual': 'VISUAL-FIRST: Maximum 3 words per title, zero bullets where possible, full-bleed images, let visuals tell the story.',
      'balanced': 'BALANCED: Short titles, 2-3 bullets max per slide, good mix of text and imagery.',
      'detailed': 'CONTENT-RICH: Include more text, longer bullet points, detailed explanations alongside visuals.',
    };

    const userPrompt = `Create a PREMIUM presentation on:

TOPIC: ${topic}
GRADE/AUDIENCE LEVEL: ${gradeLevel || 'Professional'}
NUMBER OF SLIDES: ${numSlides}
PRESENTATION STYLE: ${styleGuide[presentationStyle] || styleGuide['educational']}
DESIGN MOOD: ${moodGuide[designMood] || moodGuide['auto']}
CONTENT DENSITY: ${densityGuide[contentDensity] || densityGuide['balanced']}
${additionalCriteria ? `ADDITIONAL REQUIREMENTS: ${additionalCriteria}` : ''}

Remember:
- Slide 1 should ALWAYS be a "hero" layout
- The last slide should be a "closing" layout  
- Use at LEAST 4 different layout types across all slides
- Never use the same layout type for 2 consecutive slides
- Every imagePrompt must be detailed and specific
- Match the style, mood, and density preferences EXACTLY`;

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
              body: { type: "STRING" as const, description: "Main paragraph text if needed (max 2 sentences)" },
              bullets: { type: "ARRAY" as const, items: { type: "STRING" as const }, description: "Short bullet points (max 15 words each, max 4 bullets)" },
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
              imagePrompt: { type: "STRING" as const, description: "Detailed AI image generation prompt — MUST be specific and professional" },
              imagePosition: { type: "STRING" as const, description: "left, right, background, or center" },
              speakerNotes: { type: "STRING" as const, description: "Comprehensive notes for the presenter — at least 3 sentences" },
            },
            required: ["layoutType", "title", "imagePrompt", "speakerNotes"]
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
      }
    });

    if (!response.text) {
      throw new Error('No response from Gemini');
    }

    const presentation = JSON.parse(response.text);

    // Generate image URLs from prompts using Pollinations
    if (presentation.slides) {
      for (const slide of presentation.slides) {
        if (slide.imagePrompt) {
          const prompt = encodeURIComponent(slide.imagePrompt.substring(0, 200));
          slide.imageUrl = `https://image.pollinations.ai/prompt/${prompt}?width=1200&height=675&nologo=true`;
        }
      }
    }

    return NextResponse.json({ output: presentation }, { status: 200 });

  } catch (error: any) {
    console.error('Presentation Generation Error:', error);
    const errorMessage = error.message || '';
    if (errorMessage.includes('RESOURCE_EXHAUSTED')) {
      return NextResponse.json({ error: 'API credits depleted. Please check your Gemini API key billing.' }, { status: 429 });
    }
    return NextResponse.json({ error: errorMessage || 'Failed to generate presentation' }, { status: 500 });
  }
}
