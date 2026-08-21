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
