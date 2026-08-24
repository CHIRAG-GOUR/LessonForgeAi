/**
 * LessonHookRenderer — `lesson-hook-generator` tool.
 * Flashcard-style hook cards with type badges, prep time, materials, and step-by-step instructions.
 * Supports both NEW structured hook objects and LEGACY plain string hooks.
 */
import { escapeHTML, renderTextToHTML, extractCleanTitle, formatKey } from './utils';
import type { ToolRendererProps } from './types';

const HOOK_COLORS = ['#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4', '#22c55e', '#ef4444'];
const HOOK_TYPE_ICONS: Record<string, string> = {
  mystery: '🔍', simulation: '🎭', movement: '🏃', question: '❓',
  demo: '🧪', story: '📖', challenge: '🏆', game: '🎮', visual: '🖼️',
};

interface StructuredHook {
  hookTitle?: string;
  hookType?: string;
  description?: string;
  stepByStepInstructions?: string[];
  questionsToAsk?: string[];
  materialsNeeded?: string[];
  prepTimeMinutes?: number;
}

export const buildLessonHookHTML = ({ data }: ToolRendererProps): string => {
  let html = '';
  const title = extractCleanTitle(data.title);

  html += `
    <div style="text-align:center;margin-bottom:20px;page-break-inside:avoid;">
      <div style="font-size:40px;margin-bottom:8px;">🎣</div>
      <h1 style="font-family:Georgia,'Times New Roman',serif;font-size:18pt;font-weight:bold;color:#0f172a;margin:0 0 6px 0;">${escapeHTML(title)}</h1>
      <p style="margin:0;font-size:13px;color:#64748b;">Ready-to-use engagement hooks for your lesson</p>
    </div>
  `;

  for (const [key, val] of Object.entries(data)) {
    if (key === 'title' || !val) continue;

    if (key === 'hooks' && Array.isArray(val)) {
      // Detect structured vs legacy format
      const isStructured = val.length > 0 && typeof val[0] === 'object' && val[0] !== null && 'hookTitle' in val[0];

      if (isStructured) {
        // ── NEW structured hook objects ──
        const cards = (val as StructuredHook[]).map((hook, i) => {
          const color = HOOK_COLORS[i % HOOK_COLORS.length];
          const hookTitle = hook.hookTitle || `Hook ${i + 1}`;
          const hookType = (hook.hookType || 'Activity').toLowerCase();
          const icon = HOOK_TYPE_ICONS[hookType] || '💡';
          const prepTime = hook.prepTimeMinutes;

          let body = '';
          if (hook.description) {
            body += `<p style="margin:0 0 10px 0;font-size:14px;line-height:1.7;color:#334155;">${renderTextToHTML(hook.description)}</p>`;
          }
          if (hook.stepByStepInstructions && hook.stepByStepInstructions.length > 0) {
            body += `<div style="margin-bottom:10px;">
              <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:4px;">Steps</div>
              <ol style="margin:0;padding-left:18px;font-size:13px;line-height:1.65;color:#334155;">${hook.stepByStepInstructions.map(s => `<li style="margin-bottom:3px;">${renderTextToHTML(s)}</li>`).join('')}</ol>
            </div>`;
          }
          if (hook.questionsToAsk && hook.questionsToAsk.length > 0) {
            body += `<div style="margin-bottom:10px;">
              <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:4px;">Ask Students</div>
              <ul style="margin:0;padding-left:16px;list-style-type:none;font-size:13px;color:#334155;">${hook.questionsToAsk.map(q => `<li style="margin-bottom:3px;">💬 ${renderTextToHTML(q)}</li>`).join('')}</ul>
            </div>`;
          }
          if (hook.materialsNeeded && hook.materialsNeeded.length > 0) {
            body += `<div style="background:#f8fafc;border-radius:8px;padding:8px 12px;margin-bottom:6px;">
              <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:2px;">Materials</div>
              <div style="font-size:12px;color:#475569;">${hook.materialsNeeded.map(m => escapeHTML(m)).join(' · ')}</div>
            </div>`;
          }

          return `
            <div style="background:#fff;border:1.5px solid ${color}30;border-radius:16px;padding:20px;page-break-inside:avoid;position:relative;overflow:hidden;">
              <div style="position:absolute;top:0;left:0;width:100%;height:5px;background:linear-gradient(90deg,${color},${color}80);"></div>
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:${color};color:#fff;font-size:13px;font-weight:900;box-shadow:0 2px 8px ${color}40;">${i + 1}</span>
                <h4 style="margin:0;font-size:15px;font-weight:800;color:#0f172a;flex:1;">${escapeHTML(hookTitle)}</h4>
                <span style="font-size:10px;font-weight:700;color:${color};background:${color}12;padding:2px 8px;border-radius:9999px;border:1px solid ${color}30;">${icon} ${escapeHTML(hook.hookType || 'Activity')}</span>
                ${prepTime ? `<span style="font-size:10px;font-weight:700;color:#64748b;background:#f1f5f9;padding:2px 8px;border-radius:9999px;">⏱ ${prepTime} min prep</span>` : ''}
              </div>
              ${body}
            </div>
          `;
        }).join('');

        html += `<div style="display:grid;grid-template-columns:1fr;gap:14px;margin:14px 0;">${cards}</div>`;
      } else {
        // ── LEGACY: flat string hooks ──
        const cards = (val as string[]).map((hook, i) => {
          const match = hook.match(/^\*\*(.+?)\*\*:?\s*([\s\S]*)$/);
          const cardTitle = match ? match[1].replace(/:$/, '') : `Hook ${i + 1}`;
          const body = match ? match[2] : hook;
          const color = HOOK_COLORS[i % HOOK_COLORS.length];

          return `
            <div style="background:#fff;border:1.5px solid ${color}30;border-radius:16px;padding:20px;page-break-inside:avoid;position:relative;overflow:hidden;">
              <div style="position:absolute;top:0;left:0;width:100%;height:5px;background:linear-gradient(90deg,${color},${color}80);"></div>
              <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;">
                <span style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:${color};color:#fff;font-size:13px;font-weight:900;box-shadow:0 2px 8px ${color}40;">${i + 1}</span>
                <h4 style="margin:0;font-size:15px;font-weight:800;color:#0f172a;">${escapeHTML(cardTitle)}</h4>
              </div>
              <p style="margin:0;font-size:14px;line-height:1.7;color:#334155;">${renderTextToHTML(body)}</p>
            </div>
          `;
        }).join('');

        html += `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px;margin:14px 0;">${cards}</div>`;
      }
    } else {
      const content = typeof val === 'string' ? `<div style="color:#334155;line-height:1.7;font-size:15px;">${renderTextToHTML(val)}</div>` : '';
      if (!content) continue;
      html += `<div style="margin-bottom:4px;"><h2 style="font-family:Georgia,'Times New Roman',serif;font-size:13pt;font-weight:bold;text-transform:capitalize;border-bottom:1px solid #bbb;padding-bottom:3px;margin-top:20px;margin-bottom:8px;">${formatKey(key)}</h2>${content}</div>`;
    }
  }
  return html;
};
