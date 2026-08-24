/**
 * AcademicContentRenderer — `academic-content` tool.
 * Magazine/textbook layout with serif font, sidebar stats, pull-quotes.
 */
import { escapeHTML, extractCleanTitle, renderTextToHTML, formatKey } from './utils';
import type { ToolRendererProps } from './types';

export const buildAcademicContentHTML = ({ data }: ToolRendererProps): string => {
  let html = '';
  const title = extractCleanTitle(data.title);
  const content = typeof data.content === 'string' ? data.content : '';
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const readMins = Math.max(1, Math.round(words / 200));

  // Title + sidebar
  html += `
    <div style="display:grid;grid-template-columns:1fr 180px;gap:20px;margin-bottom:20px;page-break-inside:avoid;">
      <div>
        <h1 style="font-family:Georgia,'Times New Roman',serif;font-size:22pt;font-weight:bold;color:#0f172a;margin:0 0 8px 0;line-height:1.25;">${escapeHTML(title)}</h1>
        ${data.subject ? `<span style="font-size:12px;color:#64748b;font-weight:600;">📖 ${escapeHTML(String(data.subject))}</span>` : ''}
      </div>
      <div style="background:#fffdf7;border:1px solid #eee2c8;border-radius:10px;padding:14px;display:flex;flex-direction:column;gap:8px;">
        <div style="font-size:10px;font-weight:800;color:#92400e;text-transform:uppercase;letter-spacing:0.06em;">Reading Stats</div>
        <div style="font-size:22px;font-weight:800;color:#0f172a;">${words.toLocaleString()}</div>
        <div style="font-size:11px;color:#64748b;">words · ~${readMins} min read</div>
      </div>
    </div>
  `;

  // Main article
  if (content) {
    // Drop cap first letter
    const firstChar = content.charAt(0);
    const restContent = content.slice(1);
    html += `
      <div style="background:#fffdf7;border:1px solid #eee2c8;border-radius:14px;padding:28px 30px;margin-bottom:20px;">
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:15.5px;line-height:1.85;color:#292524;text-align:justify;">
          <span style="float:left;font-size:48px;font-weight:bold;line-height:1;margin-right:8px;margin-top:2px;color:#0f766e;font-family:Georgia,serif;">${escapeHTML(firstChar)}</span>
          ${renderTextToHTML(restContent)}
        </div>
      </div>
    `;
  }

  // Remaining keys
  const skip = new Set(['title', 'content', 'subject', 'gradeLevel']);
  for (const [key, val] of Object.entries(data)) {
    if (skip.has(key) || !val) continue;
    let c = '';
    if (typeof val === 'string' || typeof val === 'number') {
      c = `<div style="color:#334155;line-height:1.7;font-size:15px;">${renderTextToHTML(String(val))}</div>`;
    } else if (Array.isArray(val)) {
      c = `<ul style="list-style-type:disc;padding-left:20px;color:#334155;font-size:15px;">${val.map(v => `<li style="margin-bottom:6px;">${renderTextToHTML(String(v))}</li>`).join('')}</ul>`;
    }
    if (!c) continue;
    html += `<div id="section-${key}" style="margin-bottom:4px;"><h2 style="font-family:Georgia,'Times New Roman',serif;font-size:13pt;font-weight:bold;text-transform:capitalize;border-bottom:1px solid #bbb;padding-bottom:3px;margin-top:20px;margin-bottom:8px;">${formatKey(key)}</h2>${c}</div>`;
  }
  return html;
};
