import type { Schema } from '@google/genai';

export type InputType = 'text' | 'textarea' | 'select' | 'multiselect' | 'number' | 'file';

export interface ToolInput {
  id: string;
  label: string;
  type: InputType;
  placeholder?: string;
  required?: boolean;
  options?: { label: string; value: string }[];
  description?: string;
}

export interface ToolConfig {
  id: string;
  name: string;
  description: string;
  iconName: string;
  inputs: ToolInput[];
  systemPrompt: string;
  /** Gemini structured-output schema for this tool. */
  outputSchema: Schema;
  exemplarInputs?: Record<string, string | string[]>;
  exemplarOutput?: Record<string, unknown>;
  hidden?: boolean;
  /** Run the grounded fact check automatically — for tools whose output reaches students verbatim. */
  autoFactCheck?: boolean;
  /**
   * Top-level output fields that must never reach a student copy — answer keys, marking schemes
   * and teacher-facing planning notes.
   *
   * Student Mode used to guess at this by matching element ids against `answerKey`, which missed
   * every answer key nested inside another field (LessonForge keeps one per handout) and every
   * teacher-only section that happens to be named something else. Declaring it beside the schema
   * keeps the two from drifting apart.
   */
  studentHidden?: string[];

  // ── Phase 4: Per-tool generation tuning ──
  /** Model temperature override (0.0–2.0). Lower = more deterministic. Default: 0.6 */
  temperature?: number;
  /** Top-P override (0.0–1.0). Default: 0.95 */
  topP?: number;
  /** Per-tool image generation style directive injected into the system prompt when images are requested. */
  imageStyleDirective?: string;
  /** A curated few-shot example output injected as an assistant turn for output quality anchoring. */
  fewShotExample?: Record<string, unknown>;
}

export interface GenerationRecord {
  id: string;
  userId: string;
  toolId: string;
  inputs: Record<string, unknown>;
  fileUrls?: string[];
  output: Record<string, unknown>;
  createdAt: string;
  status: 'completed' | 'failed';
}
