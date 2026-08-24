/** Shared types for tool-specific renderers */

export interface ToolRendererProps {
  data: Record<string, unknown>;
  toolId: string;
}
