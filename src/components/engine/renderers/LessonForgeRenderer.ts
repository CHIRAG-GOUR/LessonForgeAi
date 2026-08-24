/**
 * LessonForgeRenderer — dedicated renderer for `lesson-forge` tool.
 *
 * Features:
 * - Header card with grade badge, duration, Bloom's pill
 * - Horizontal stepper timeline for instructional sequence
 * - Chalkboard mockup for board work
 * - Vocabulary flip-card grid
 * - Color-graded rubric matrix
 * - Tabbed handouts with print-ready styling
 */

import {
  escapeHTML, extractCleanTitle, renderTextToHTML, formatKey,
  buildMatrixTableHTML, buildOptionsListHTML, ensureOptionLetter,
  SECTION_ORDER
} from './utils';
import { buildRadarChartHTML } from './charts/RadarChart';
import type { ToolRendererProps } from './types';

// ── Bloom's taxonomy color map ──
const BLOOMS_COLORS: Record<string, string> = {
  remember: '#6366f1', understand: '#3b82f6', apply: '#0d9488',
  analyze: '#d97706', evaluate: '#dc2626', create: '#9333ea',
};
const BLOOMS_LEVELS = ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'];

// ── Header card with grade badge + duration + Bloom's ──
const buildHeaderHTML = (data: Record<string, unknown>): string => {
  const title = extractCleanTitle(data.title);
  const grade = data.gradeLevel ? String(data.gradeLevel) : '';
  const durationMin = data.estimatedDurationMinutes ? Number(data.estimatedDurationMinutes) : 0;
  const duration = durationMin ? `${durationMin} min` : (data.estimatedDuration ? String(data.estimatedDuration) : '');
  const blooms = data.bloomsTaxonomyFocus ? String(data.bloomsTaxonomyFocus) : '';
  const bloomsKey = blooms.toLowerCase().trim();
  const bloomsColor = BLOOMS_COLORS[bloomsKey] || '#64748b';
  const subject = data.subject ? String(data.subject) : '';

  return `
    <div style="background:linear-gradient(135deg,#f0fdfa 0%,#ecfdf5 50%,#f0fdf4 100%);border:1.5px solid #99f6e4;border-radius:16px;padding:24px;margin-bottom:20px;page-break-inside:avoid;">
      <h1 style="font-family:Georgia,'Times New Roman',serif;font-size:20pt;font-weight:bold;color:#0f172a;margin:0 0 12px 0;line-height:1.3;">${escapeHTML(title)}</h1>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
        ${grade ? `<span style="display:inline-flex;align-items:center;background:#0d9488;color:#fff;font-size:11px;font-weight:800;padding:4px 12px;border-radius:9999px;letter-spacing:0.04em;">📚 ${escapeHTML(grade)}</span>` : ''}
        ${subject ? `<span style="display:inline-flex;align-items:center;background:#1e293b;color:#fff;font-size:11px;font-weight:700;padding:4px 12px;border-radius:9999px;">📖 ${escapeHTML(subject)}</span>` : ''}
        ${duration ? `<span style="display:inline-flex;align-items:center;background:#f1f5f9;color:#475569;font-size:11px;font-weight:700;padding:4px 12px;border-radius:9999px;border:1px solid #e2e8f0;">⏱️ ${escapeHTML(duration)}</span>` : ''}
        ${blooms ? `<span style="display:inline-flex;align-items:center;background:${bloomsColor}15;color:${bloomsColor};font-size:11px;font-weight:800;padding:4px 12px;border-radius:9999px;border:1px solid ${bloomsColor}40;">🧠 ${escapeHTML(blooms)}</span>` : ''}
      </div>
    </div>
  `;
};

// ── Stepper timeline for Instructional Sequence ──
const GRADUAL_RELEASE_STAGES: [string, string, string, string][] = [
  ['hookAndEngage', 'Hook & Engage', '🎣', '#f59e0b'],
  ['directInstruction', 'I Do', '🧑‍🏫', '#3b82f6'],
  ['guidedPractice', 'We Do', '🤝', '#8b5cf6'],
  ['independentPractice', 'You Do', '✍️', '#0d9488'],
  ['closureAndExitTicket', 'Closure', '🏁', '#ef4444'],
];

const TIME_KEYS: Record<string, string> = {
  hookAndEngage: 'hookEstimatedMinutes',
  directInstruction: 'directInstructionEstimatedMinutes',
  guidedPractice: 'guidedPracticeEstimatedMinutes',
  independentPractice: 'independentPracticeEstimatedMinutes',
  closureAndExitTicket: 'closureEstimatedMinutes',
};

const buildStepperTimelineHTML = (seq: Record<string, unknown>): string => {
  const stages = GRADUAL_RELEASE_STAGES
    .map(([key, label, icon, color]) => {
      if (typeof seq[key] !== 'string' || !seq[key]) return null;
      const timeKey = TIME_KEYS[key];
      const minutes = timeKey && typeof seq[timeKey] === 'number' ? seq[timeKey] as number : 0;
      return { key, label, icon, color, text: seq[key] as string, minutes };
    })
    .filter((s): s is NonNullable<typeof s> => s !== null);

  if (stages.length === 0) return '';

  // Horizontal stepper header
  const stepperDots = stages.map((s, i) => `
    <div style="display:flex;align-items:center;${i < stages.length - 1 ? 'flex:1;' : ''}">
      <div style="display:flex;flex-direction:column;align-items:center;gap:4px;flex-shrink:0;">
        <div style="width:36px;height:36px;border-radius:50%;background:${s.color};color:#fff;display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 2px 8px ${s.color}40;">${s.icon}</div>
        <span style="font-size:9px;font-weight:800;color:${s.color};text-transform:uppercase;letter-spacing:0.05em;text-align:center;max-width:70px;">${s.label}</span>
        ${s.minutes ? `<span style="font-size:9px;font-weight:700;color:#64748b;background:#f1f5f9;padding:1px 6px;border-radius:8px;">${s.minutes} min</span>` : ''}
      </div>
      ${i < stages.length - 1 ? `<div style="flex:1;height:3px;background:linear-gradient(90deg,${s.color},${stages[i + 1].color});margin:0 8px;border-radius:2px;align-self:center;margin-bottom:18px;"></div>` : ''}
    </div>
  `).join('');

  // Detail cards below
  const cards = stages.map(s => `
    <div style="background:#ffffff;border:1.5px solid ${s.color}30;border-top:4px solid ${s.color};border-radius:12px;padding:14px 16px;page-break-inside:avoid;">
      <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;">
        <span style="font-size:14px;">${s.icon}</span>
        <h5 style="margin:0;font-size:12px;font-weight:800;color:${s.color};text-transform:uppercase;letter-spacing:0.04em;flex:1;">${s.label}</h5>
        ${s.minutes ? `<span style="font-size:10px;font-weight:700;color:#64748b;background:#f1f5f9;padding:2px 8px;border-radius:9999px;">⏱ ${s.minutes} min</span>` : ''}
      </div>
      <div style="margin:0;font-size:13.5px;line-height:1.65;color:#334155;">${renderTextToHTML(s.text)}</div>
    </div>
  `).join('');

  return `
    <div style="margin:20px 0;">
      <div style="display:flex;align-items:flex-start;justify-content:center;margin-bottom:20px;overflow-x:auto;padding:4px 0;">
        ${stepperDots}
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">
        ${cards}
      </div>
    </div>
  `;
};

// ── Chalkboard mockup for Board Work ──
const buildChalkboardHTML = (board: Record<string, unknown>): string => {
  const layoutText = String(board.layout || '');
  const keyPoints = Array.isArray(board.keyPointsToWrite) ? board.keyPointsToWrite : [];
  const diagramsText = String(board.diagrams || '');

  const sections: string[] = [];
  if (layoutText) {
    sections.push(`
      <div style="background:#1a2332;padding:14px 16px;border-radius:10px;border:1px solid #2d3d50;">
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#4ade80;font-weight:800;margin-bottom:6px;">📐 Board Layout</div>
        <div style="font-size:14px;color:#e2e8f0;line-height:1.6;font-family:'Courier New',monospace;">${renderTextToHTML(layoutText)}</div>
      </div>
    `);
  }
  if (keyPoints.length > 0) {
    sections.push(`
      <div style="background:#1a2332;padding:14px 16px;border-radius:10px;border:1px solid #2d3d50;">
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#fbbf24;font-weight:800;margin-bottom:6px;">✏️ Write on Board</div>
        <ul style="margin:0;padding-left:18px;color:#f8fafc;font-size:13px;line-height:1.7;font-family:'Courier New',monospace;">
          ${keyPoints.map(p => `<li style="margin-bottom:3px;">${renderTextToHTML(String(p))}</li>`).join('')}
        </ul>
      </div>
    `);
  }
  if (diagramsText) {
    sections.push(`
      <div style="background:#1a2332;padding:14px 16px;border-radius:10px;border:1px solid #2d3d50;">
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#38bdf8;font-weight:800;margin-bottom:6px;">🎨 Draw on Board</div>
        <div style="font-size:13px;color:#e2e8f0;line-height:1.6;font-family:'Courier New',monospace;">${renderTextToHTML(diagramsText)}</div>
      </div>
    `);
  }

  return `
    <div style="background:#0c1220;border-radius:16px;padding:20px;margin:18px 0;border:4px solid #1e293b;box-shadow:inset 0 2px 20px rgba(0,0,0,0.3),0 10px 30px rgba(0,0,0,0.15);page-break-inside:avoid;position:relative;overflow:hidden;">
      <div style="position:absolute;top:8px;right:12px;display:flex;gap:6px;">
        <span style="width:8px;height:8px;border-radius:50%;background:#ef4444;"></span>
        <span style="width:8px;height:8px;border-radius:50%;background:#fbbf24;"></span>
        <span style="width:8px;height:8px;border-radius:50%;background:#22c55e;"></span>
      </div>
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:16px;padding-bottom:12px;border-bottom:1px solid #1e293b;">
        <span style="font-size:18px;">📋</span>
        <h4 style="margin:0;font-size:14px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#2dd4bf;">Teacher Board Plan</h4>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;">
        ${sections.join('')}
      </div>
    </div>
  `;
};

// ── Vocabulary flip-card grid ──
const buildVocabGridHTML = (terms: { term: unknown; definition: unknown }[]): string => {
  const cards = terms.map(t => `
    <div style="background:linear-gradient(135deg,#f0fdfa,#ffffff);border:1.5px solid #ccfbf1;border-radius:12px;padding:14px;page-break-inside:avoid;position:relative;overflow:hidden;">
      <div style="position:absolute;top:0;left:0;width:4px;height:100%;background:#0d9488;border-radius:4px 0 0 4px;"></div>
      <h5 style="margin:0 0 6px 8px;font-size:14px;font-weight:800;color:#0f766e;">${escapeHTML(String(t.term || ''))}</h5>
      <p style="margin:0 0 0 8px;font-size:12.5px;line-height:1.55;color:#475569;">${renderTextToHTML(String(t.definition || ''))}</p>
    </div>
  `).join('');
  return `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin:12px 0;">${cards}</div>`;
};

// ── Differentiation cards ──
const DIFF_GROUPS: [string, string, string, string][] = [
  ['forStrugglingLearners', 'Struggling Learners', '#2563eb', '🔵'],
  ['forAdvancedLearners', 'Advanced Learners', '#7c3aed', '🟣'],
  ['forEnglishLanguageLearners', 'ELL Students', '#0d9488', '🟢'],
];
const buildDiffCardsHTML = (diff: Record<string, unknown>): string => {
  const cards = DIFF_GROUPS
    .filter(([key]) => typeof diff[key] === 'string' && diff[key])
    .map(([key, label, color, dot]) => `
      <div style="background:#ffffff;border:1.5px solid ${color}25;border-left:5px solid ${color};border-radius:12px;padding:16px;page-break-inside:avoid;">
        <h5 style="margin:0 0 6px 0;font-size:12px;font-weight:800;color:${color};text-transform:uppercase;letter-spacing:0.04em;">${dot} ${escapeHTML(label)}</h5>
        <p style="margin:0;font-size:13px;line-height:1.6;color:#334155;">${renderTextToHTML(String(diff[key]))}</p>
      </div>
    `).join('');
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:12px 0;">${cards}</div>`;
};

// ── Assessment method cards ──
const buildAssessmentCardsHTML = (methods: Record<string, unknown>): string => {
  const rows: [string, string, string, string][] = [
    ['formative', 'Formative — During Lesson', '📊', '#3b82f6'],
    ['summative', 'Summative — Mastery Check', '🎯', '#ef4444'],
  ];
  const cards = rows
    .filter(([key]) => typeof methods[key] === 'string' && methods[key])
    .map(([key, label, icon, color]) => `
      <div style="background:#ffffff;border:1.5px solid ${color}20;border-radius:12px;padding:14px;page-break-inside:avoid;border-top:3px solid ${color};">
        <h5 style="margin:0 0 6px 0;font-size:12px;font-weight:800;color:${color};display:flex;align-items:center;gap:6px;">${icon} ${escapeHTML(label)}</h5>
        <p style="margin:0;font-size:13px;line-height:1.6;color:#334155;">${renderTextToHTML(String(methods[key]))}</p>
      </div>
    `).join('');
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin:12px 0;">${cards}</div>`;
};

// ── Handouts with expandable answer keys ──
const buildHandoutsHTML = (handouts: Record<string, unknown>[]): string => {
  const cards = handouts.map((h, i) => {
    const tasks = Array.isArray(h.exampleQuestionsOrTasks) ? h.exampleQuestionsOrTasks : [];
    const answerKey = Array.isArray(h.answerKey) ? h.answerKey as Record<string, unknown>[] : [];
    return `
      <div style="background:#ffffff;border:1.5px solid #e2e8f0;border-radius:14px;padding:16px 18px;margin-bottom:12px;page-break-inside:avoid;">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
          <span style="font-size:15px;">📎</span>
          <h5 style="margin:0;font-size:14px;font-weight:800;color:#1e293b;">${escapeHTML(String(h.handoutTitle || `Handout ${i + 1}`))}</h5>
        </div>
        ${h.description ? `<p style="margin:0 0 10px 0;font-size:12.5px;color:#64748b;font-style:italic;">${renderTextToHTML(String(h.description))}</p>` : ''}
        ${h.studentInstructions ? `<p style="margin:0 0 10px 0;font-size:13px;line-height:1.6;color:#334155;"><strong style="color:#0f172a;">Instructions:</strong> ${renderTextToHTML(String(h.studentInstructions))}</p>` : ''}
        ${tasks.length > 0 ? `
          <ol style="margin:0 0 10px 0;padding-left:20px;font-size:13px;line-height:1.7;color:#334155;">
            ${tasks.map(t => `<li>${renderTextToHTML(String(t))}</li>`).join('')}
          </ol>
        ` : ''}
        ${answerKey.length > 0 ? `
          <details style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;">
            <summary style="cursor:pointer;padding:10px 14px;font-weight:700;color:#0d9488;font-size:12.5px;">📋 Teacher Answer Key (${answerKey.length})</summary>
            <div style="padding:2px 14px 12px 14px;">
              ${answerKey.map((a, qi) => `
                <div style="margin-top:10px;padding-top:10px;${qi > 0 ? 'border-top:1px dashed #e2e8f0;' : ''}">
                  <p style="margin:0 0 3px 0;font-size:12.5px;font-weight:700;color:#0f172a;">${qi + 1}. ${renderTextToHTML(String(a.question || ''))}</p>
                  <p style="margin:0 0 3px 0;font-size:12.5px;color:#0d9488;font-weight:600;">Answer: ${renderTextToHTML(String(a.answer || ''))}</p>
                  ${a.howToSolve ? `<p style="margin:0;font-size:12px;color:#64748b;">${renderTextToHTML(String(a.howToSolve))}</p>` : ''}
                </div>
              `).join('')}
            </div>
          </details>
        ` : ''}
      </div>
    `;
  }).join('');
  return `<div style="margin:12px 0;">${cards}</div>`;
};

// ═══ Main build function ═══
export const buildLessonForgeHTML = ({ data }: ToolRendererProps): string => {
  let html = '';

  // 1. Header card
  html += buildHeaderHTML(data);

  // 2. Sort remaining sections
  const skip = new Set(['title', 'gradeLevel', 'estimatedDuration', 'estimatedDurationMinutes', 'subject']);
  const keys = Object.keys(data).filter(k => !skip.has(k) && data[k] !== null && data[k] !== undefined && data[k] !== '');
  const sorted = [...keys].sort((a, b) => {
    const iA = SECTION_ORDER.indexOf(a);
    const iB = SECTION_ORDER.indexOf(b);
    if (iA !== -1 && iB !== -1) return iA - iB;
    if (iA !== -1) return -1;
    if (iB !== -1) return 1;
    return 0;
  });

  const rendered = new Set<string>();

  for (const key of sorted) {
    if (rendered.has(key)) continue;
    rendered.add(key);

    let content = '';
    let sectionLabel = formatKey(key);

    // --- Custom renderers by key ---
    if (key === 'bloomsTaxonomyFocus') {
      // Render Bloom's radar if we can extract level info
      const bloomsText = String(data[key] || '');
      const radarAxes = BLOOMS_LEVELS.map(l => ({
        label: l,
        value: bloomsText.toLowerCase().includes(l.toLowerCase()) ? 85 : 20,
      }));
      content = buildRadarChartHTML(radarAxes, "Bloom's Taxonomy Focus", 200);
      content += `<div style="margin-top:8px;font-size:13.5px;color:#334155;line-height:1.7;">${renderTextToHTML(bloomsText)}</div>`;
      sectionLabel = "Bloom's Taxonomy Focus";
    } else if (key === 'boardWork' && typeof data[key] === 'object' && data[key] !== null) {
      content = buildChalkboardHTML(data[key] as Record<string, unknown>);
      sectionLabel = 'Board Work Plan';
    } else if (key === 'keyVocabulary' && Array.isArray(data[key])) {
      const terms = data[key] as { term: unknown; definition: unknown }[];
      if (terms.every(t => t && typeof t === 'object' && 'term' in t && 'definition' in t)) {
        content = buildVocabGridHTML(terms);
      }
    } else if (key === 'instructionalSequence' && typeof data[key] === 'object' && data[key] !== null) {
      content = buildStepperTimelineHTML(data[key] as Record<string, unknown>);
      sectionLabel = 'Instructional Sequence';
    } else if (key === 'differentiationStrategies' && typeof data[key] === 'object' && data[key] !== null) {
      content = buildDiffCardsHTML(data[key] as Record<string, unknown>);
    } else if ((key === 'assessmentMethods' || key === 'assessment') && typeof data[key] === 'object' && data[key] !== null) {
      const methods = data[key] as Record<string, unknown>;
      if ('formative' in methods && 'summative' in methods) {
        content = buildAssessmentCardsHTML(methods);
      }
    } else if (key === 'studentHandoutsAndWorksheets' && Array.isArray(data[key])) {
      const handouts = data[key] as Record<string, unknown>[];
      if (handouts.every(h => h && typeof h === 'object' && 'handoutTitle' in h)) {
        content = buildHandoutsHTML(handouts);
      }
    } else if (key === 'analyticRubric' && Array.isArray(data[key])) {
      const val = data[key] as Record<string, unknown>[];
      if (val.every(r => r && typeof r === 'object' && 'criteria' in r && 'exemplary' in r && 'proficient' in r)) {
        const rows = val.map(r => ({
          label: String(r.criteria || ''),
          cells: [String(r.exemplary || ''), String(r.proficient || ''), String(r.developing || ''), String(r.needsImprovement || '')],
        }));
        content = buildMatrixTableHTML(['Exemplary (4)', 'Proficient (3)', 'Developing (2)', 'Needs Improvement (1)'], rows);
        sectionLabel = 'Analytic Rubric';
      }
    } else if (key === 'rubricCriteria' && Array.isArray(data[key]) && Array.isArray(data.pointScaleHeaders)) {
      const headers = (data.pointScaleHeaders as unknown[]).map(String);
      const rows = (data[key] as Record<string, unknown>[]).map(c => ({
        label: String(c.categoryName || ''),
        cells: Array.isArray(c.descriptors) ? (c.descriptors as unknown[]).map(String) : headers.map(() => ''),
      }));
      content = buildMatrixTableHTML(headers, rows);
      sectionLabel = 'Grading Rubric';
      rendered.add('pointScaleHeaders');
    } else if (key === 'teacherTips' && Array.isArray(data[key])) {
      const tips = data[key] as string[];
      content = `<div style="background:linear-gradient(135deg,#fffbeb,#fef3c7);border:1.5px solid #fde68a;border-radius:14px;padding:16px 20px;margin:12px 0;">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;">
          <span style="font-size:18px;">💡</span>
          <h4 style="margin:0;font-size:13px;font-weight:800;color:#92400e;text-transform:uppercase;letter-spacing:0.06em;">Pro Tips from the Trenches</h4>
        </div>
        <ul style="margin:0;padding-left:18px;list-style:none;">${tips.map(tip => `<li style="margin-bottom:8px;font-size:13.5px;line-height:1.6;color:#78350f;position:relative;padding-left:4px;"><span style="position:absolute;left:-18px;">✨</span>${renderTextToHTML(tip)}</li>`).join('')}</ul>
      </div>`;
      sectionLabel = 'Teacher Tips';
    }

    // Fallback: generic rendering for unhandled keys
    if (!content) {
      const val = data[key];
      if (typeof val === 'string' || typeof val === 'number') {
        content = `<div style="margin-bottom:10px;color:#334155;line-height:1.7;font-size:15px;">${renderTextToHTML(String(val))}</div>`;
      } else if (Array.isArray(val)) {
        if (val.every(v => typeof v === 'string')) {
          content = `<ul style="list-style-type:disc;padding-left:20px;margin:6px 0 14px 0;color:#334155;font-size:15px;">${val.map(v => `<li style="margin-bottom:6px;">${renderTextToHTML(String(v))}</li>`).join('')}</ul>`;
        } else {
          content = val.map(v => {
            if (typeof v === 'string') return `<div style="margin-bottom:6px;color:#334155;font-size:15px;">${renderTextToHTML(v)}</div>`;
            if (v && typeof v === 'object') {
              return Object.entries(v as Record<string, unknown>).map(([k, vv]) => {
                if (!vv) return '';
                return `<div style="margin-bottom:4px;"><strong style="font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#0d9488;">${formatKey(k)}</strong><div style="font-size:13.5px;color:#334155;line-height:1.6;">${renderTextToHTML(String(vv))}</div></div>`;
              }).join('');
            }
            return '';
          }).join('');
        }
      } else if (typeof val === 'object' && val !== null) {
        content = Object.entries(val as Record<string, unknown>).map(([k, v]) => {
          if (!v) return '';
          return `<div style="margin-bottom:8px;"><strong style="font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#0d9488;">${formatKey(k)}</strong><div style="font-size:14px;color:#334155;line-height:1.7;">${renderTextToHTML(String(v))}</div></div>`;
        }).join('');
      }
    }

    if (!content) continue;

    html += `<div id="section-${key}" style="margin-bottom:4px;">`;
    html += `<h2 style="font-family:Georgia,'Times New Roman',serif;font-size:13pt;font-weight:bold;text-transform:capitalize;border-bottom:1px solid #bbb;padding-bottom:3px;margin-top:20px;margin-bottom:8px;">${sectionLabel}</h2>`;
    html += `<div>${content}</div>`;
    html += `</div>`;
  }

  return html;
};
