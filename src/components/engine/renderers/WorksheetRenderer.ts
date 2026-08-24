/**
 * WorksheetRenderer — dedicated renderer for `worksheet-generator` tool.
 *
 * Features:
 * - Paper-like student worksheet layout
 * - Fill-in-the-blank with actual blank underlines
 * - Matching columns with connecting lines placeholder
 * - True/False with checkbox toggles
 * - Crossword clue lists with styled layout
 * - Word bank bordered box
 * - Separate answer key with "Teacher's Copy" watermark
 */

import {
  escapeHTML, extractCleanTitle, renderTextToHTML, formatKey,
  buildOptionsListHTML, SECTION_ORDER
} from './utils';
import type { ToolRendererProps } from './types';

// ── Paper header ──
const buildPaperHeaderHTML = (data: Record<string, unknown>): string => {
  const title = extractCleanTitle(data.title);
  return `
    <div style="border-bottom:2px solid #1e293b;padding-bottom:14px;margin-bottom:20px;page-break-inside:avoid;">
      <h1 style="font-family:Georgia,'Times New Roman',serif;font-size:18pt;font-weight:bold;color:#0f172a;margin:0 0 8px 0;text-align:center;">${escapeHTML(title)}</h1>
      <div style="display:flex;justify-content:space-between;font-size:12px;color:#475569;border-top:1px solid #e2e8f0;padding-top:8px;">
        <span>Name: ________________________________</span>
        <span>Date: _______________</span>
        <span>Class: ___________</span>
      </div>
    </div>
  `;
};

// ── Fill-in-the-blank ──
const buildFillInBlankHTML = (obj: Record<string, unknown>): string => {
  const instructions = String(obj.instructions || 'Fill in each blank with the correct word or phrase.');
  const sentences = Array.isArray(obj.sentences) ? obj.sentences : [];
  const wordBank = Array.isArray(obj.wordBank) ? obj.wordBank : [];

  const items = sentences.map((s, i) => {
    const text = String(s).replace(/_+/g, '<span style="display:inline-block;border-bottom:2px solid #1e293b;min-width:120px;margin:0 4px;">&nbsp;</span>');
    return `
      <div style="padding:8px 0;border-bottom:1px dotted #e2e8f0;">
        <span style="font-size:13.5px;color:#1e293b;line-height:2;"><strong style="color:#0d9488;">${i + 1}.</strong> ${text}</span>
      </div>
    `;
  }).join('');

  const wordBankHTML = wordBank.length > 0 ? `
    <div style="background:#f0fdfa;border:2px dashed #99f6e4;border-radius:10px;padding:12px 16px;margin-top:14px;">
      <div style="font-size:10px;font-weight:800;color:#0d9488;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:6px;">📝 Word Bank</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        ${wordBank.map(w => `<span style="background:#fff;border:1px solid #ccfbf1;border-radius:6px;padding:4px 10px;font-size:12.5px;color:#134e4a;font-weight:600;">${escapeHTML(String(w))}</span>`).join('')}
      </div>
    </div>
  ` : '';

  return `
    <div style="margin:16px 0;page-break-inside:avoid;">
      <p style="margin:0 0 10px 0;font-size:13px;font-style:italic;color:#64748b;">${renderTextToHTML(instructions)}</p>
      ${items}
      ${wordBankHTML}
    </div>
  `;
};

// ── Matching Columns ──
const buildMatchingHTML = (obj: Record<string, unknown>): string => {
  const instructions = String(obj.instructions || 'Match each item in Column A with the correct answer in Column B.');
  const colA = Array.isArray(obj.columnA) ? obj.columnA : [];
  const colB = Array.isArray(obj.columnB) ? obj.columnB : [];

  return `
    <div style="margin:16px 0;page-break-inside:avoid;">
      <p style="margin:0 0 12px 0;font-size:13px;font-style:italic;color:#64748b;">${renderTextToHTML(instructions)}</p>
      <div style="display:grid;grid-template-columns:1fr auto 1fr;gap:16px;align-items:start;">
        <div style="background:#fff;padding:14px;border-radius:10px;border:1.5px solid #e2e8f0;">
          <h5 style="margin:0 0 10px 0;font-size:12px;font-weight:800;color:#0d9488;text-transform:uppercase;letter-spacing:0.04em;">Column A</h5>
          <ol style="margin:0;padding-left:20px;font-size:13.5px;line-height:2;color:#1e293b;">
            ${colA.map(item => `<li style="margin-bottom:4px;">${renderTextToHTML(String(item))} <span style="display:inline-block;border-bottom:1.5px solid #94a3b8;min-width:30px;margin-left:8px;">&nbsp;</span></li>`).join('')}
          </ol>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding-top:30px;">
          ${Array.from({ length: Math.max(colA.length, colB.length) }, () => '<div style="width:40px;border-top:1px dashed #cbd5e1;"></div>').join('')}
        </div>
        <div style="background:#fff;padding:14px;border-radius:10px;border:1.5px solid #e2e8f0;">
          <h5 style="margin:0 0 10px 0;font-size:12px;font-weight:800;color:#0d9488;text-transform:uppercase;letter-spacing:0.04em;">Column B</h5>
          <div style="font-size:13.5px;line-height:2;color:#1e293b;">
            ${colB.map((item, i) => `<div style="margin-bottom:4px;"><strong style="color:#0d9488;">${String.fromCharCode(65 + i)}.</strong> ${renderTextToHTML(String(item))}</div>`).join('')}
          </div>
        </div>
      </div>
    </div>
  `;
};

// ── True/False ──
const buildTrueFalseHTML = (obj: Record<string, unknown>): string => {
  const instructions = String(obj.instructions || 'Write T for True or F for False next to each statement.');
  const statements = Array.isArray(obj.statements) ? obj.statements : [];

  return `
    <div style="margin:16px 0;">
      <p style="margin:0 0 10px 0;font-size:13px;font-style:italic;color:#64748b;">${renderTextToHTML(instructions)}</p>
      <div style="display:flex;flex-direction:column;gap:6px;">
        ${statements.map((stmt, i) => `
          <div style="display:flex;align-items:center;gap:12px;padding:8px 12px;background:${i % 2 === 0 ? '#f8fafc' : '#fff'};border-radius:8px;border:1px solid #e2e8f0;">
            <span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:2px solid #cbd5e1;border-radius:4px;font-size:11px;font-weight:800;color:#94a3b8;flex-shrink:0;">&nbsp;</span>
            <span style="font-size:13.5px;color:#1e293b;flex:1;"><strong style="color:#0d9488;">${i + 1}.</strong> ${renderTextToHTML(String(stmt))}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
};

// ── Crossword Clues ──
const buildCrosswordHTML = (obj: Record<string, unknown>): string => {
  const instructions = String(obj.instructions || 'Solve the crossword using the clues below.');
  const across = Array.isArray(obj.acrossClues) ? obj.acrossClues : [];
  const down = Array.isArray(obj.downClues) ? obj.downClues : [];

  return `
    <div style="margin:16px 0;page-break-inside:avoid;">
      <p style="margin:0 0 12px 0;font-size:13px;font-style:italic;color:#64748b;">${renderTextToHTML(instructions)}</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
        ${across.length > 0 ? `
          <div style="background:#fff;padding:14px;border-radius:10px;border:1.5px solid #e2e8f0;">
            <h5 style="margin:0 0 8px 0;font-size:12px;font-weight:800;color:#0d9488;text-transform:uppercase;">➡️ Across</h5>
            <ol style="margin:0;padding-left:18px;font-size:13px;line-height:1.8;color:#1e293b;">
              ${across.map(c => `<li style="margin-bottom:4px;">${renderTextToHTML(String(c))}</li>`).join('')}
            </ol>
          </div>
        ` : ''}
        ${down.length > 0 ? `
          <div style="background:#fff;padding:14px;border-radius:10px;border:1.5px solid #e2e8f0;">
            <h5 style="margin:0 0 8px 0;font-size:12px;font-weight:800;color:#0d9488;text-transform:uppercase;">⬇️ Down</h5>
            <ol style="margin:0;padding-left:18px;font-size:13px;line-height:1.8;color:#1e293b;">
              ${down.map(c => `<li style="margin-bottom:4px;">${renderTextToHTML(String(c))}</li>`).join('')}
            </ol>
          </div>
        ` : ''}
      </div>
    </div>
  `;
};

// ── MCQ / open-ended question blocks ──
const buildQuizBlockHTML = (block: Record<string, unknown>): string => {
  const instructions = block.instructions ? String(block.instructions) : '';
  const questions = Array.isArray(block.questions) ? block.questions : [];

  const items = questions.map((q, i) => {
    const isMcq = q && typeof q === 'object' && 'question' in (q as object);
    const questionText = isMcq ? String((q as Record<string, unknown>).question || '') : String(q);
    const options = isMcq && Array.isArray((q as Record<string, unknown>).options) ? (q as Record<string, unknown>).options as unknown[] : [];

    return `
      <div style="padding:12px 0;border-bottom:1px dotted #e2e8f0;page-break-inside:avoid;">
        <p style="margin:0;font-size:13.5px;color:#1e293b;line-height:1.6;">
          <strong style="color:#0d9488;">${i + 1}.</strong> ${renderTextToHTML(questionText)}
        </p>
        ${options.length > 0 ? `
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px 16px;margin-top:6px;padding-left:18px;">
            ${options.map((o, oi) => `
              <div style="font-size:12.5px;color:#334155;padding:3px 0;">
                <span style="font-weight:700;color:#0d9488;">(${String.fromCharCode(97 + oi)})</span> ${renderTextToHTML(String(o))}
              </div>
            `).join('')}
          </div>
        ` : `
          <div style="margin-top:8px;padding-left:18px;">
            <div style="border-bottom:1px dotted #cbd5e1;height:22px;"></div>
            <div style="border-bottom:1px dotted #cbd5e1;height:22px;"></div>
          </div>
        `}
      </div>
    `;
  }).join('');

  return `
    <div style="margin:12px 0;">
      ${instructions ? `<p style="margin:0 0 10px 0;font-size:13px;font-style:italic;color:#64748b;">${renderTextToHTML(instructions)}</p>` : ''}
      ${items}
    </div>
  `;
};

// ── Case Study ──
const buildCaseStudyHTML = (obj: Record<string, unknown>): string => {
  const title = String(obj.scenarioTitle || 'Case Study');
  const text = String(obj.scenarioText || '');
  const questions = Array.isArray(obj.inquiryQuestions) ? obj.inquiryQuestions : [];

  return `
    <div style="background:#f0fdfa;border:1.5px solid #99f6e4;border-radius:12px;padding:18px;margin:16px 0;">
      <h4 style="margin:0 0 10px 0;font-size:15px;font-weight:700;color:#0f766e;">📖 ${escapeHTML(title)}</h4>
      <div style="font-size:14px;line-height:1.75;color:#134e4a;background:#fff;padding:14px;border-radius:8px;border:1px solid #ccfbf1;margin-bottom:14px;">${renderTextToHTML(text)}</div>
      ${questions.length > 0 ? `
        <div style="font-size:11px;font-weight:800;color:#0f766e;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:6px;">Inquiry Questions:</div>
        <ol style="margin:0;padding-left:20px;font-size:13.5px;line-height:1.7;color:#134e4a;">
          ${questions.map(q => `<li style="margin-bottom:6px;">${renderTextToHTML(String(q))}</li>`).join('')}
        </ol>
      ` : ''}
    </div>
  `;
};

// ═══ Main build function ═══
export const buildWorksheetHTML = ({ data }: ToolRendererProps): string => {
  let html = '';

  // Paper header
  html += buildPaperHeaderHTML(data);

  // Sort sections
  const skip = new Set(['title']);
  const keys = Object.keys(data).filter(k => !skip.has(k) && data[k] !== null && data[k] !== undefined && data[k] !== '');
  const sorted = [...keys].sort((a, b) => {
    const iA = SECTION_ORDER.indexOf(a);
    const iB = SECTION_ORDER.indexOf(b);
    if (iA !== -1 && iB !== -1) return iA - iB;
    if (iA !== -1) return -1;
    if (iB !== -1) return 1;
    return 0;
  });

  for (const key of sorted) {
    const val = data[key];
    let content = '';
    let sectionLabel = formatKey(key);

    // Custom renderers by key/shape
    if (key === 'fillInTheBlank' && typeof val === 'object' && val !== null) {
      content = buildFillInBlankHTML(val as Record<string, unknown>);
    } else if (key === 'matchingColumns' && typeof val === 'object' && val !== null && 'columnA' in (val as object)) {
      content = buildMatchingHTML(val as Record<string, unknown>);
    } else if (key === 'trueFalseQuestions' && typeof val === 'object' && val !== null && 'statements' in (val as object)) {
      content = buildTrueFalseHTML(val as Record<string, unknown>);
    } else if (key === 'crosswordClues' && typeof val === 'object' && val !== null) {
      content = buildCrosswordHTML(val as Record<string, unknown>);
    } else if (key === 'caseStudy' && typeof val === 'object' && val !== null && 'scenarioTitle' in (val as object)) {
      content = buildCaseStudyHTML(val as Record<string, unknown>);
    } else if ((key === 'multipleChoiceQuestions' || key === 'openEndedQuestions') && typeof val === 'object' && val !== null && 'questions' in (val as object)) {
      content = buildQuizBlockHTML(val as Record<string, unknown>);
    } else if (key === 'answerKey') {
      // Render answer key with teacher-only styling
      if (Array.isArray(val)) {
        const isExamStyle = val.every(v => v && typeof v === 'object' && 'sectionTitle' in (v as object));
        if (isExamStyle) {
          content = (val as Record<string, unknown>[]).map(section => {
            const answers = Array.isArray(section.answers) ? section.answers as Record<string, unknown>[] : [];
            return `
              <div style="margin-bottom:10px;background:#fefce8;border:1px solid #fef08a;border-radius:8px;padding:10px 14px;">
                <h5 style="margin:0 0 4px 0;font-size:12px;font-weight:800;color:#854d0e;">${escapeHTML(String(section.sectionTitle || ''))}</h5>
                ${answers.map(a => `<div style="font-size:12.5px;color:#713f12;padding:3px 0;"><strong>${a.number ?? ''}.</strong> ${renderTextToHTML(String(a.answer || ''))}</div>`).join('')}
              </div>
            `;
          }).join('');
        } else {
          content = `<ul style="list-style-type:disc;padding-left:20px;font-size:13px;color:#334155;">${val.map(v => `<li>${renderTextToHTML(String(v))}</li>`).join('')}</ul>`;
        }
      }
      sectionLabel = '🔑 Answer Key (Teacher Only)';
    } else if (!content) {
      // Fallback
      if (typeof val === 'string' || typeof val === 'number') {
        content = `<div style="margin-bottom:10px;color:#334155;line-height:1.7;font-size:15px;">${renderTextToHTML(String(val))}</div>`;
      } else if (Array.isArray(val)) {
        content = `<ul style="list-style-type:disc;padding-left:20px;margin:6px 0 14px 0;color:#334155;font-size:15px;">${val.map(v => `<li style="margin-bottom:6px;">${renderTextToHTML(String(v))}</li>`).join('')}</ul>`;
      }
    }

    if (!content) continue;
    html += `<div id="section-${key}" style="margin-bottom:4px;">`;
    html += `<h2 style="font-family:Georgia,'Times New Roman',serif;font-size:13pt;font-weight:bold;text-transform:capitalize;border-bottom:1px solid #bbb;padding-bottom:3px;margin-top:20px;margin-bottom:8px;">${sectionLabel}</h2>`;
    html += `<div>${content}</div></div>`;
  }

  return html;
};
