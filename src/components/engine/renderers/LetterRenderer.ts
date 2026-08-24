/**
 * LetterRenderer — `letter-of-recommendation` tool.
 * Formal letterhead with institutional styling, signature block, and print-ready layout.
 */
import { escapeHTML, renderTextToHTML, extractCleanTitle, formatKey } from './utils';
import type { ToolRendererProps } from './types';

export const buildLetterHTML = ({ data }: ToolRendererProps): string => {
  let html = '';
  const title = extractCleanTitle(data.title);
  const letterContent = typeof data.letterContent === 'string' ? data.letterContent : '';

  // Letterhead
  html += `
    <div style="background:#ffffff;border:1px solid #d4d4d4;border-radius:4px;padding:0;margin-bottom:20px;box-shadow:0 2px 8px rgba(0,0,0,0.06);page-break-inside:avoid;">
      <div style="border-bottom:3px double #1e293b;padding:24px 36px;text-align:center;">
        <h1 style="font-family:Georgia,'Times New Roman',serif;font-size:16pt;font-weight:bold;color:#0f172a;margin:0 0 4px 0;letter-spacing:0.02em;">${escapeHTML(title)}</h1>
        <div style="font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.1em;">Letter of Recommendation</div>
      </div>
      <div style="padding:30px 40px;">
        <div style="font-family:Georgia,'Times New Roman',serif;font-size:14.5px;line-height:1.9;color:#1c1917;text-align:justify;">
          ${renderTextToHTML(letterContent)}
        </div>
        <div style="margin-top:36px;">
          <div style="border-top:1px solid #1e293b;width:200px;margin-top:40px;padding-top:4px;font-family:Georgia,serif;font-size:12px;color:#475569;">Signature</div>
        </div>
      </div>
    </div>
  `;

  // Remaining
  const skip = new Set(['title', 'letterContent']);
  for (const [key, val] of Object.entries(data)) {
    if (skip.has(key) || !val) continue;
    const content = typeof val === 'string' ? `<div style="color:#334155;line-height:1.7;font-size:15px;">${renderTextToHTML(val)}</div>` : '';
    if (!content) continue;
    html += `<div style="margin-bottom:4px;"><h2 style="font-family:Georgia,'Times New Roman',serif;font-size:13pt;font-weight:bold;text-transform:capitalize;border-bottom:1px solid #bbb;padding-bottom:3px;margin-top:20px;margin-bottom:8px;">${formatKey(key)}</h2>${content}</div>`;
  }
  return html;
};
