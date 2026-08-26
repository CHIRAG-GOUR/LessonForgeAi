/**
 * AssessmentRenderer — dedicated renderer for `assessment-studio` tool.
 *
 * Features:
 * - Formal exam paper header (institution, subject, date, marks, time)
 * - Section headers with marks annotations
 * - Question numbering with marks in right margin
 * - MCQ in proper (a)(b)(c)(d) grid
 * - Marks distribution pie chart
 * - Separate teacher's marking scheme
 */

import {
  escapeHTML, extractCleanTitle, renderTextToHTML, formatKey,
  buildOptionsListHTML, renderValueToHTML, SECTION_ORDER
} from './utils';
import { buildPieChartHTML } from './charts/PieChart';
import { buildBarChartHTML } from './charts/BarChart';
import { toFiniteNumber } from './charts/numeric';
import type { ToolRendererProps } from './types';

// ── Exam paper header ──
const buildExamHeaderHTML = (data: Record<string, unknown>): string => {
  const title = extractCleanTitle(data.title);
  const subject = data.subject ? String(data.subject) : '';
  const grade = data.gradeLevel ? String(data.gradeLevel) : '';
  const totalMarks = data.totalMarks ? String(data.totalMarks) : '';
  const timeAllowed = data.timeAllowed ? String(data.timeAllowed) : '';

  return `
    <div style="border:2px solid #1e293b;border-radius:8px;padding:clamp(14px, 3vw, 24px);margin-bottom:20px;page-break-inside:avoid;background:#fff;">
      <div style="text-align:center;margin-bottom:14px;">
        <div style="font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.1em;margin-bottom:4px;">📋 Assessment Paper</div>
        <h1 style="font-family:Georgia,'Times New Roman',serif;font-size:clamp(16pt, 3vw, 20pt);font-weight:bold;color:#0f172a;margin:0 0 6px 0;">${escapeHTML(title)}</h1>
        <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:6px;">
          ${subject ? `<span style="font-size:12px;color:#475569;font-weight:600;">Subject: ${escapeHTML(subject)}</span>` : ''}
          ${grade ? `<span style="font-size:12px;color:#475569;font-weight:600;">Class: ${escapeHTML(grade)}</span>` : ''}
        </div>
      </div>

      <div style="border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;padding:8px 0;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px 16px;">
        ${totalMarks ? `<div style="font-size:12.5px;color:#0f172a;"><strong>Maximum Marks:</strong> ${escapeHTML(totalMarks)}</div>` : ''}
        ${timeAllowed ? `<div style="font-size:12.5px;color:#0f172a;"><strong>Time Allowed:</strong> ${escapeHTML(timeAllowed)}</div>` : ''}
        <div style="font-size:12.5px;color:#94a3b8;">Date: ____________</div>
      </div>

      <div style="margin-top:10px;border:1px dashed #cbd5e1;border-radius:8px;padding:8px 12px;background:#f8fafc;">
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;font-size:12px;color:#475569;">
          <div>Student Name: __________________________</div>
          <div>Roll Number: _______________</div>
        </div>
      </div>
    </div>
  `;
};

/**
 * Renders the marks pill, or nothing when there is no sensible number to show.
 *
 * The raw value used to be interpolated straight into the page, which printed "Infinity marks"
 * on an exam paper when a partially-streamed number parsed to a non-finite value. A missing
 * mark total is better left blank than shown as nonsense on something a class will sit.
 */
const formatMarks = (value: unknown): string => {
  const marks = toFiniteNumber(value, 0);
  if (marks <= 0) return '';
  return `<span style="font-size:12px;font-weight:700;background:rgba(255,255,255,0.15);padding:3px 10px;border-radius:9999px;">${marks} marks</span>`;
};

/**
 * Removes the section label the model puts at the front of its own title.
 *
 * The renderer numbers the sections itself, so a title of "Section A: Multiple Choice Questions"
 * came out on the paper as "Section A — Section A: Multiple Choice Questions". Worse, the two
 * labels disagreed whenever the model's lettering did not match the running order.
 */
const stripSectionPrefix = (title: string): string =>
  title.replace(/^\s*(?:section|part)\s*[-–—]?\s*[A-Za-z0-9]{1,3}\s*[:.\-–—]\s*/i, '').trim();

// ── Exam sections with marks ──
const buildExamSectionsHTML = (sections: Record<string, unknown>[]): string => {
  let sectionLetterIdx = 0;
  const sectionLetters = 'ABCDEFGHIJ';

  const blocks = sections.map(section => {
    const questions = Array.isArray(section.questions) ? section.questions as Record<string, unknown>[] : [];
    const sectionLetter = sectionLetters[sectionLetterIdx++] || '';

    const items = questions.map(q => `
      <div style="border-bottom:1px solid #f1f5f9;padding:14px 0;page-break-inside:avoid;">
        <div style="display:flex;justify-content:space-between;align-items:start;gap:10px;">
          <p style="margin:0;font-size:13.5px;color:#1e293b;flex:1;line-height:1.6;">
            <strong style="font-weight:700;">${q.number ?? ''}.</strong> ${renderTextToHTML(String(q.questionText || ''))}
          </p>
          <div style="display:flex;gap:6px;flex-shrink:0;align-items:center;flex-wrap:wrap;">
            ${q.bloomsLevel ? `<span style="font-size:9px;font-weight:700;color:#7c3aed;background:#f5f3ff;padding:2px 7px;border-radius:6px;border:1px solid #ddd6fe;">${escapeHTML(String(q.bloomsLevel))}</span>` : ''}
            ${q.difficulty ? `<span style="font-size:9px;font-weight:700;color:${q.difficulty === 'Hard' ? '#dc2626' : q.difficulty === 'Medium' ? '#d97706' : '#16a34a'};background:${q.difficulty === 'Hard' ? '#fef2f2' : q.difficulty === 'Medium' ? '#fffbeb' : '#f0fdf4'};padding:2px 7px;border-radius:6px;border:1px solid ${q.difficulty === 'Hard' ? '#fecaca' : q.difficulty === 'Medium' ? '#fde68a' : '#bbf7d0'};">${escapeHTML(String(q.difficulty))}</span>` : ''}
            ${q.marks ? `
              <span style="font-size:11px;font-weight:800;color:#0f766e;background:#f0fdfa;border:1.5px solid #99f6e4;border-radius:6px;padding:3px 10px;white-space:nowrap;">
                [${q.marks}]
              </span>
            ` : ''}
          </div>
        </div>
        ${Array.isArray(q.options) && q.options.length > 0 ? `
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:4px 14px;margin-top:8px;padding-left:16px;">
            ${(q.options as unknown[]).map((o, i) => `
              <div style="font-size:12.5px;color:#334155;padding:4px 0;">
                <span style="font-weight:700;color:#0d9488;">(${String.fromCharCode(97 + i)})</span> ${renderTextToHTML(String(o))}
              </div>
            `).join('')}
          </div>
        ` : `
          <div style="margin-top:10px;padding-left:16px;">
            ${Array.from({ length: Math.min(Number(q.marks) || 2, 5) }, () => `
              <div style="border-bottom:1px dotted #cbd5e1;height:24px;margin-bottom:2px;"></div>
            `).join('')}
          </div>
        `}
      </div>
    `).join('');

    return `
      <div style="margin-bottom:22px;page-break-inside:avoid;">
        <div style="display:flex;justify-content:space-between;align-items:center;background:#0f172a;color:#fff;padding:10px 16px;border-radius:8px 8px 0 0;">
          <h5 style="margin:0;font-size:13px;font-weight:800;letter-spacing:0.03em;">
            Section ${sectionLetter} — ${escapeHTML(stripSectionPrefix(String(section.sectionTitle || '')))}
          </h5>
          ${formatMarks(section.sectionTotalMarks)}
        </div>
        <div style="border:1.5px solid #e2e8f0;border-top:none;border-radius:0 0 8px 8px;padding:4px 16px;">${items}</div>
      </div>
    `;
  }).join('');

  return `<div style="margin:12px 0;">${blocks}</div>`;
};

// ── Marks distribution pie chart ──
const buildMarksDistributionHTML = (sections: Record<string, unknown>[]): string => {
  const colors = ['#0d9488', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4'];
  const slices = sections
    .filter(s => s.sectionTotalMarks)
    .map((s, i) => ({
      label: String(s.sectionTitle || `Section ${i + 1}`),
      value: Number(s.sectionTotalMarks) || 0,
      color: colors[i % colors.length],
    }))
    .filter(s => s.value > 0);

  if (slices.length === 0) return '';
  return buildPieChartHTML(slices, '📊 Marks Distribution');
};

// ── Teacher's marking scheme / answer key ──
const buildAnswerKeyHTML = (answerKeySections: Record<string, unknown>[]): string => {
  const blocks = answerKeySections.map(section => {
    const answers = Array.isArray(section.answers) ? section.answers as Record<string, unknown>[] : [];
    const items = answers.map(a => `
      <div style="padding:8px 0;border-bottom:1px dashed #e2e8f0;">
        <div style="display:flex;align-items:baseline;gap:6px;">
          <span style="font-size:13px;font-weight:800;color:#0f766e;">${a.number ?? ''}.</span>
          <div>
            ${a.correctOptionNumber ? `<span style="font-size:12.5px;font-weight:700;color:#0d9488;background:#f0fdfa;padding:1px 6px;border-radius:4px;border:1px solid #99f6e4;">Option (${String.fromCharCode(96 + Number(a.correctOptionNumber))})</span> — ` : ''}
            <span style="font-size:12.5px;color:#1e293b;">${renderTextToHTML(String(a.answer || ''))}</span>
          </div>
        </div>
        ${a.howToSolve ? `<p style="margin:2px 0 0 22px;font-size:11.5px;color:#64748b;font-style:italic;">💡 ${renderTextToHTML(String(a.howToSolve))}</p>` : ''}
      </div>
    `).join('');

    return `
      <div style="margin-bottom:14px;background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:12px 16px;page-break-inside:avoid;">
        <h5 style="margin:0 0 6px 0;font-size:12px;font-weight:800;color:#0f766e;text-transform:uppercase;letter-spacing:0.04em;">${escapeHTML(String(section.sectionTitle || ''))}</h5>
        ${items}
      </div>
    `;
  }).join('');

  return `
    <div data-teacher-only="true" style="margin:20px 0;border-top:3px dashed #0d9488;padding-top:20px;page-break-before:always;">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;">
        <span style="font-size:16px;">🔑</span>
        <h3 style="margin:0;font-size:14px;font-weight:800;color:#0f766e;text-transform:uppercase;letter-spacing:0.05em;">Teacher's Marking Scheme & Answer Key</h3>
        <span style="font-size:10px;color:#ef4444;font-weight:700;background:#fef2f2;padding:2px 8px;border-radius:9999px;border:1px solid #fecaca;">CONFIDENTIAL</span>
      </div>
      ${blocks}
    </div>
  `;
};

// ═══ Main build function ═══
export const buildAssessmentHTML = ({ data }: ToolRendererProps): string => {
  let html = '';

  // 1. Exam paper header
  html += buildExamHeaderHTML(data);

  // 2. Extract sections and answer key
  const sections = Array.isArray(data.sections) ? data.sections as Record<string, unknown>[] : [];
  const answerKey = Array.isArray(data.answerKey) ? data.answerKey as Record<string, unknown>[] : [];

  // 3. Marks distribution chart
  if (sections.length > 0) {
    html += buildMarksDistributionHTML(sections);
  }

  // 4. Render non-section keys first
  const skip = new Set(['title', 'subject', 'gradeLevel', 'totalMarks', 'timeAllowed', 'sections', 'answerKey', 'totalAssessmentMarks', 'difficultyDistribution', 'bloomsDistribution']);

  // 3b. Distribution dashboard (Difficulty + Bloom's)
  const diffDist = data.difficultyDistribution as Record<string, number> | undefined;
  const bloomsDist = data.bloomsDistribution as Record<string, number> | undefined;
  if (diffDist || bloomsDist) {
    const diffColors: Record<string, string> = { easy: '#22c55e', medium: '#f59e0b', hard: '#ef4444' };
    const bloomsColors: Record<string, string> = { remembering: '#6366f1', understanding: '#3b82f6', applying: '#0d9488', analyzing: '#d97706', evaluating: '#dc2626', creating: '#9333ea' };

    let dashboard = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px;margin:14px 0;">';
    if (diffDist) {
      const bars = Object.entries(diffDist).filter(([, v]) => v > 0).map(([k, v]) => ({ label: k.charAt(0).toUpperCase() + k.slice(1), value: v, color: diffColors[k] || '#64748b' }));
      if (bars.length > 0) dashboard += buildBarChartHTML(bars, '📊 Difficulty Distribution', 160);
    }
    if (bloomsDist) {
      const bars = Object.entries(bloomsDist).filter(([, v]) => v > 0).map(([k, v]) => ({ label: k.charAt(0).toUpperCase() + k.slice(1), value: v, color: bloomsColors[k] || '#64748b' }));
      if (bars.length > 0) dashboard += buildBarChartHTML(bars, '🧠 Bloom\'s Taxonomy Distribution', 160);
    }
    dashboard += '</div>';
    html += dashboard;
  }
  const otherKeys = Object.keys(data).filter(k => !skip.has(k) && data[k] !== null && data[k] !== undefined && data[k] !== '');
  for (const key of otherKeys) {
    const val = data[key];
    const content = renderValueToHTML(val, key);
    if (!content) continue;
    html += `<div id="section-${key}" style="margin-bottom:4px;">`;
    html += `<h2 style="font-family:Georgia,'Times New Roman',serif;font-size:13pt;font-weight:bold;text-transform:capitalize;border-bottom:1px solid #bbb;padding-bottom:3px;margin-top:20px;margin-bottom:8px;">${formatKey(key)}</h2>`;
    html += `<div>${content}</div></div>`;
  }

  // 5. Exam sections
  if (sections.length > 0) {
    html += buildExamSectionsHTML(sections);
  }

  // 6. Answer key
  if (answerKey.length > 0) {
    html += buildAnswerKeyHTML(answerKey);
  }

  return html;
};
