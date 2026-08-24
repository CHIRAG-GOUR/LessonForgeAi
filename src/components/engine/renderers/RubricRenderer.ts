/**
 * RubricRenderer — dedicated renderer for `rubric-builder` tool.
 * Full-width grading matrix with color-graded headers and feedback bank.
 */

import { escapeHTML, renderTextToHTML, extractCleanTitle, formatKey, SECTION_ORDER } from './utils';
import type { ToolRendererProps } from './types';

const GRADE_COLORS = ['#22c55e', '#84cc16', '#f59e0b', '#ef4444', '#dc2626'];

const buildColorGradedMatrixHTML = (headers: string[], rows: { label: string; cells: string[] }[]): string => {
  const headHTML = headers.map((h, i) => {
    const color = GRADE_COLORS[i] || '#64748b';
    return `<th style="background:${color};color:#fff;padding:12px 14px;text-align:left;font-size:12px;font-weight:800;border:1px solid ${color};white-space:nowrap;letter-spacing:0.03em;">${renderTextToHTML(h)}</th>`;
  }).join('');

  const rowsHTML = rows.map((row, ri) => `
    <tr style="background:${ri % 2 === 0 ? '#fafbfc' : '#ffffff'};">
      <td style="font-weight:800;color:#0f172a;padding:12px 14px;border:1px solid #e2e8f0;vertical-align:top;font-size:13px;background:#f8fafc;min-width:120px;">${renderTextToHTML(row.label)}</td>
      ${row.cells.map((c, ci) => {
        const color = GRADE_COLORS[ci] || '#64748b';
        return `<td style="padding:12px 14px;border:1px solid #e2e8f0;vertical-align:top;color:#334155;font-size:12.5px;line-height:1.55;border-left:3px solid ${color}20;">${renderTextToHTML(c)}</td>`;
      }).join('')}
    </tr>
  `).join('');

  return `
    <div style="overflow-x:auto;margin:16px 0;page-break-inside:avoid;border-radius:12px;border:1.5px solid #e2e8f0;box-shadow:0 2px 8px rgba(0,0,0,0.04);">
      <table style="width:100%;border-collapse:collapse;font-size:13px;min-width:600px;">
        <thead><tr><th style="background:#0f172a;color:#fff;padding:12px 14px;text-align:left;font-size:12px;font-weight:800;border:1px solid #1e293b;">Criteria</th>${headHTML}</tr></thead>
        <tbody>${rowsHTML}</tbody>
      </table>
    </div>
  `;
};

const buildFeedbackBankHTML = (bank: Record<string, unknown>[]): string => {
  const cards = bank.map(item => `
    <div style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:12px;page-break-inside:avoid;">
      ${item.category ? `<div style="font-size:10px;font-weight:800;color:#0d9488;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:4px;">${escapeHTML(String(item.category))}</div>` : ''}
      <div style="font-size:13px;color:#334155;line-height:1.6;">${renderTextToHTML(String(item.comment || item.feedback || ''))}</div>
    </div>
  `).join('');
  return `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;margin:12px 0;">${cards}</div>`;
};

export const buildRubricHTML = ({ data }: ToolRendererProps): string => {
  let html = '';
  const title = extractCleanTitle(data.title);
  html += `<h1 style="font-family:Georgia,'Times New Roman',serif;font-size:18pt;font-weight:bold;color:#0f172a;border-bottom:3px solid #0d9488;padding-bottom:8px;margin-bottom:16px;">${escapeHTML(title)}</h1>`;

  const rendered = new Set<string>();

  // Rubric matrix
  if (Array.isArray(data.rubricCriteria) && Array.isArray(data.pointScaleHeaders)) {
    const headers = (data.pointScaleHeaders as unknown[]).map(String);
    const rows = (data.rubricCriteria as Record<string, unknown>[]).map(c => ({
      label: String(c.categoryName || ''),
      cells: Array.isArray(c.descriptors) ? (c.descriptors as unknown[]).map(String) : headers.map(() => ''),
    }));
    html += buildColorGradedMatrixHTML(headers, rows);
    rendered.add('rubricCriteria');
    rendered.add('pointScaleHeaders');
  }

  // Feedback bank
  if (Array.isArray(data.feedbackBank)) {
    html += `<h2 style="font-family:Georgia,'Times New Roman',serif;font-size:13pt;font-weight:bold;border-bottom:1px solid #bbb;padding-bottom:3px;margin-top:20px;margin-bottom:8px;">💬 Feedback Bank</h2>`;
    html += buildFeedbackBankHTML(data.feedbackBank as Record<string, unknown>[]);
    rendered.add('feedbackBank');
  }

  // Remaining keys
  const keys = Object.keys(data).filter(k => k !== 'title' && !rendered.has(k) && data[k]);
  for (const key of keys) {
    const val = data[key];
    let content = '';
    if (typeof val === 'string' || typeof val === 'number') {
      content = `<div style="margin-bottom:10px;color:#334155;line-height:1.7;font-size:15px;">${renderTextToHTML(String(val))}</div>`;
    } else if (Array.isArray(val)) {
      content = `<ul style="list-style-type:disc;padding-left:20px;margin:6px 0;color:#334155;font-size:15px;">${val.map(v => `<li style="margin-bottom:6px;">${renderTextToHTML(String(v))}</li>`).join('')}</ul>`;
    }
    if (!content) continue;
    html += `<div id="section-${key}" style="margin-bottom:4px;"><h2 style="font-family:Georgia,'Times New Roman',serif;font-size:13pt;font-weight:bold;text-transform:capitalize;border-bottom:1px solid #bbb;padding-bottom:3px;margin-top:20px;margin-bottom:8px;">${formatKey(key)}</h2><div>${content}</div></div>`;
  }

  return html;
};
