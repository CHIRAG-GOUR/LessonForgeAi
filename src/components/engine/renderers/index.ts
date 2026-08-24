/**
 * Renderer Dispatcher — routes toolId to the correct dedicated renderer.
 *
 * Strategy pattern: each tool gets its own buildXyzHTML function.
 * This module is the single import point used by OutputRenderer.
 */

import type { ToolRendererProps } from './types';
import { buildLessonForgeHTML } from './LessonForgeRenderer';
import { buildUnitPlanHTML } from './UnitPlanRenderer';
import { buildAssessmentHTML } from './AssessmentRenderer';
import { buildWorksheetHTML } from './WorksheetRenderer';
import { buildRubricHTML } from './RubricRenderer';
import { buildAcademicContentHTML } from './AcademicContentRenderer';
import { buildProofreaderHTML } from './ProofreaderRenderer';
import { buildLessonHookHTML } from './LessonHookRenderer';
import { buildLetterHTML } from './LetterRenderer';
import { buildPBLHTML } from './PBLRenderer';

/**
 * Map of toolId → renderer function.
 * Returns the generated HTML string for the document body.
 */
const RENDERER_MAP: Record<string, (props: ToolRendererProps) => string> = {
  'lesson-forge': buildLessonForgeHTML,
  'unit-plan-generator': buildUnitPlanHTML,
  'assessment-studio': buildAssessmentHTML,
  'worksheet-generator': buildWorksheetHTML,
  'rubric-builder': buildRubricHTML,
  'academic-content': buildAcademicContentHTML,
  'text-proofreader': buildProofreaderHTML,
  'lesson-hook-generator': buildLessonHookHTML,
  'letter-of-recommendation': buildLetterHTML,
  'project-based-learning': buildPBLHTML,
};

/**
 * Returns a dedicated renderer for the given toolId, or null if there isn't one.
 * The caller (OutputRenderer) falls back to the generic buildValueHTML when null.
 */
export const getToolRenderer = (toolId: string): ((props: ToolRendererProps) => string) | null => {
  return RENDERER_MAP[toolId] ?? null;
};

export type { ToolRendererProps } from './types';
