/**
 * Per-tool generation configuration — temperature, topP, and image style directives.
 *
 * Separated from tools.ts to keep the massive config file clean.
 * The API route merges these overrides with defaults at generation time.
 */

export interface ToolGenerationConfig {
  /** Model temperature (0.0–2.0). Lower = more deterministic, factual. Higher = more creative. */
  temperature: number;
  /** Top-P nucleus sampling (0.0–1.0). */
  topP: number;
  /** Image style directive injected into system prompt when the tool may generate image prompts. */
  imageStyleDirective?: string;
  /**
   * Reasoning tokens the model may spend before it starts writing.
   *
   * 0 everywhere by default, because it puts the first token on screen fastest and that is what
   * the build-out UI depends on. Tools whose output has to be internally consistent — an exam
   * whose section marks must sum to the paper total — need a little room to plan, or the model
   * can fall into emitting a single digit forever where a computed number belongs.
   */
  thinkingBudget?: number;
}

const DEFAULTS: ToolGenerationConfig = {
  temperature: 0.6,
  topP: 0.95,
  thinkingBudget: 0,
};

/**
 * Per-tool overrides. Tools not listed here use DEFAULTS.
 *
 * Temperature rationale:
 * - Assessment/Rubric: LOW (0.3–0.4) — factual accuracy, precise marking schemes
 * - Lesson Plan/Unit Plan: MEDIUM (0.5–0.6) — structured but pedagogically creative
 * - Academic Content/PBL: MEDIUM-HIGH (0.65–0.75) — narrative flair, engaging writing
 * - Lesson Hook: HIGH (0.8) — maximum creativity for attention-grabbing openers
 * - Letter of Recommendation: LOW (0.35) — formal, precise, professional tone
 * - Proofreader: VERY LOW (0.2) — deterministic error correction
 */
const TOOL_OVERRIDES: Record<string, Partial<ToolGenerationConfig>> = {
  'lesson-forge': {
    temperature: 0.55,
    topP: 0.92,
    imageStyleDirective:
      'Generate educational diagrams in a clean, textbook illustration style with labeled parts, ' +
      'clear annotations, and a white background. Use vivid but professional colors suitable for ' +
      'classroom projection. Include arrows and labels for processes (e.g., water cycle arrows, ' +
      'cell division stages). Style: flat vector, infographic-quality.',
  },
  'unit-plan-generator': {
    temperature: 0.55,
    topP: 0.90,
    imageStyleDirective:
      'Generate curriculum planning visuals: concept maps, timeline infographics, and thematic ' +
      'illustrations. Use a clean, modern style with muted educational colors. Suitable for ' +
      'teacher planning binders and digital display.',
  },
  'academic-content': {
    temperature: 0.7,
    topP: 0.95,
    imageStyleDirective:
      'Generate textbook-quality illustrations, historical depictions, scientific diagrams, or ' +
      'literary scene illustrations matching the content genre. Use age-appropriate detail level. ' +
      'For science: labeled diagrams on white background. For history: period-accurate depictions. ' +
      'For literature: evocative scene illustrations in a storybook art style.',
  },
  'lesson-hook': {
    temperature: 0.85,
    topP: 0.97,
    imageStyleDirective:
      'Generate attention-grabbing, visually striking images for classroom hooks: mysterious ' +
      'scenarios, surprising juxtapositions, thought-provoking optical illusions, or dramatic ' +
      'historical moments. Bold colors, high contrast, designed to spark curiosity.',
  },
  'worksheet-generator': {
    temperature: 0.45,
    topP: 0.90,
    imageStyleDirective:
      'Generate clean, print-friendly worksheet graphics: simple line drawings, labeled diagrams, ' +
      'matching activity illustrations, and fill-in-the-blank visual aids. Black and white or ' +
      'minimal color for photocopying. Clear, uncluttered, age-appropriate.',
  },
  'assessment-studio': {
    temperature: 0.35,
    topP: 0.85,
    // Every question carries marks that must add up to the section total, and those to the paper
    // total. With no room to plan, the model was observed writing "1" for a section total and
    // then emitting zeros until the runaway guard cut the stream.
    thinkingBudget: 512,
    imageStyleDirective:
      'Generate exam-appropriate diagrams: clearly labeled scientific diagrams, geometric figures ' +
      'with measurements, data tables and charts for interpretation, map excerpts, or historical ' +
      'document facsimiles. Black and white, high contrast, print-ready. No decorative elements.',
  },
  'rubric-builder': {
    temperature: 0.4,
    topP: 0.88,
  },
  'text-proofreader': {
    temperature: 0.2,
    topP: 0.80,
  },
  'project-based-learning': {
    temperature: 0.7,
    topP: 0.95,
    imageStyleDirective:
      'Generate project-based learning visuals: design thinking process diagrams, prototype ' +
      'sketches, community impact infographics, and student collaboration scenes. Modern, ' +
      'inspiring, and action-oriented. Use warm, motivating colors.',
  },
  'letter-of-recommendation': {
    temperature: 0.35,
    topP: 0.85,
  },
  'presentation-generator': {
    temperature: 0.6,
    topP: 0.92,
    imageStyleDirective:
      'Generate presentation-quality visuals: bold infographics, concept illustrations, and ' +
      'data visualizations with clean backgrounds. Designed for slide decks — high contrast, ' +
      'readable at projection distance, minimal text within images.',
  },
  'presentation-pro': {
    temperature: 0.6,
    topP: 0.92,
    imageStyleDirective:
      'Generate premium presentation visuals: sleek infographics, professional photography-style ' +
      'illustrations, and modern data visualizations. Corporate/academic quality with sophisticated ' +
      'color palettes.',
  },
};

/**
 * Returns the merged generation config for a tool.
 * Falls back to sensible defaults for unregistered tools.
 */
export function getToolGenerationConfig(toolId: string): ToolGenerationConfig {
  const overrides = TOOL_OVERRIDES[toolId];
  if (!overrides) return { ...DEFAULTS };
  return { ...DEFAULTS, ...overrides };
}
