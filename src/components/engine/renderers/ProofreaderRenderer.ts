/**
 * ProofreaderRenderer — `text-proofreader` tool.
 * Diff-style highlight with corrections count badge and "before/after" comparison feel.
 */
import { escapeHTML, renderTextToHTML, extractCleanTitle, formatKey } from './utils';
import type { ToolRendererProps } from './types';

const PROOFREAD_SPAN_REGEX = /<span[^>]*class=["']proofread-correction["'][^>]*>([\s\S]*?)<\/span>/gi;

const buildProofreadHTML = (raw: string): string => {
  let correctionCount = 0;
  let htmlStr = '';
  let lastIndex = 0;
  PROOFREAD_SPAN_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = PROOFREAD_SPAN_REGEX.exec(raw)) !== null) {
    htmlStr += renderTextToHTML(raw.slice(lastIndex, match.index));
    correctionCount++;
    htmlStr += `<mark style="background:#fef08a;color:#713f12;padding:1px 4px;border-radius:3px;font-weight:600;border-bottom:2px solid #eab308;">${renderTextToHTML(match[1])}</mark>`;
    lastIndex = match.index + match[0].length;
  }
  htmlStr += renderTextToHTML(raw.slice(lastIndex));

  const badge = correctionCount > 0
    ? `<div style="display:inline-flex;align-items:center;gap:8px;background:${correctionCount > 5 ? '#fef2f2' : '#fefce8'};border:1.5px solid ${correctionCount > 5 ? '#fecaca' : '#fef08a'};border-radius:9999px;padding:6px 14px;font-size:12px;font-weight:700;color:${correctionCount > 5 ? '#b91c1c' : '#854d0e'};margin-bottom:14px;">
        <span style="display:inline-block;width:10px;height:10px;background:#fef08a;border-radius:3px;border:1px solid #eab308;"></span>
        ${correctionCount} correction${correctionCount === 1 ? '' : 's'} found and highlighted
      </div>`
    : `<div style="display:inline-flex;align-items:center;gap:6px;background:#f0fdf4;border:1.5px solid #bbf7d0;border-radius:9999px;padding:6px 14px;font-size:12px;font-weight:700;color:#166534;margin-bottom:14px;">
        ✅ No corrections needed — text looks great!
      </div>`;

  return `
    <div>
      ${badge}
      <div style="background:#ffffff;border:1.5px solid #e2e8f0;border-radius:12px;padding:22px 24px;font-size:14.5px;line-height:1.85;color:#1e293b;font-family:Georgia,'Times New Roman',serif;">${htmlStr}</div>
    </div>
  `;
};

export const buildProofreaderHTML = ({ data }: ToolRendererProps): string => {
  let html = '';
  const title = extractCleanTitle(data.title);
  html += `<h1 style="font-family:Georgia,'Times New Roman',serif;font-size:18pt;font-weight:bold;color:#0f172a;border-bottom:2px solid #eab308;padding-bottom:6px;margin-bottom:16px;">✏️ ${escapeHTML(title)}</h1>`;

  for (const [key, val] of Object.entries(data)) {
    if (key === 'title' || !val) continue;
    if (key === 'proofreadText' && typeof val === 'string') {
      html += buildProofreadHTML(val);
    } else {
      const content = typeof val === 'string' ? `<div style="color:#334155;line-height:1.7;font-size:15px;">${renderTextToHTML(val)}</div>` : '';
      if (!content) continue;
      html += `<div style="margin-bottom:4px;"><h2 style="font-family:Georgia,'Times New Roman',serif;font-size:13pt;font-weight:bold;text-transform:capitalize;border-bottom:1px solid #bbb;padding-bottom:3px;margin-top:20px;margin-bottom:8px;">${formatKey(key)}</h2>${content}</div>`;
    }
  }
  return html;
};
