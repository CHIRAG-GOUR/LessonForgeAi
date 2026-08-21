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
  outputSchema: any; // Used by Gemini structured output
  exemplarInputs?: Record<string, any>;
  exemplarOutput?: any;
  hidden?: boolean;
}

export interface GenerationRecord {
  id: string;
  userId: string;
  toolId: string;
  inputs: Record<string, any>;
  fileUrls?: string[];
  output: any;
  createdAt: string;
  status: 'completed' | 'failed';
}
