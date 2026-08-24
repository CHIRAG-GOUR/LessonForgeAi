/**
 * PBLRenderer — `project-based-learning` tool.
 * Project board layout with milestone timeline, rubric, and driving question card.
 */
import { escapeHTML, renderTextToHTML, extractCleanTitle, formatKey, buildMatrixTableHTML, SECTION_ORDER } from './utils';
import type { ToolRendererProps } from './types';

const MILESTONE_COLORS = ['#0d9488', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4'];

export const buildPBLHTML = ({ data }: ToolRendererProps): string => {
  let html = '';
  const title = extractCleanTitle(data.title);

  // Support both new (drivingQuestion) and legacy (drivingQuestionOrChallenge) field names
  const drivingQ = typeof data.drivingQuestion === 'string' ? data.drivingQuestion
    : typeof data.drivingQuestionOrChallenge === 'string' ? data.drivingQuestionOrChallenge : '';
  const durationWeeks = typeof data.projectDurationWeeks === 'number' ? data.projectDurationWeeks : null;

  html += `
    <div style="background:linear-gradient(135deg,#1e293b,#0f172a);border-radius:16px;padding:28px;margin-bottom:20px;page-break-inside:avoid;">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
        <div style="font-size:10px;font-weight:800;color:#94a3b8;text-transform:uppercase;letter-spacing:0.08em;">📋 Project-Based Learning</div>
        ${durationWeeks ? `<span style="font-size:10px;font-weight:700;color:#2dd4bf;background:rgba(45,212,191,0.12);padding:2px 10px;border-radius:9999px;border:1px solid rgba(45,212,191,0.3);">📅 ${durationWeeks} week${durationWeeks === 1 ? '' : 's'}</span>` : ''}
      </div>
      <h1 style="font-family:Georgia,'Times New Roman',serif;font-size:20pt;font-weight:bold;color:#fff;margin:0 0 12px 0;line-height:1.3;">${escapeHTML(title)}</h1>
      ${drivingQ ? `
        <div style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.15);border-radius:10px;padding:14px 18px;margin-top:8px;">
          <div style="font-size:10px;font-weight:700;color:#2dd4bf;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:4px;">🎯 Driving Question</div>
          <div style="font-size:16px;color:#e2e8f0;font-style:italic;line-height:1.5;font-family:Georgia,serif;">"${renderTextToHTML(drivingQ)}"</div>
        </div>
      ` : ''}
    </div>
  `;

  // Sort remaining
  const skip = new Set(['title', 'drivingQuestion', 'drivingQuestionOrChallenge', 'projectDurationWeeks']);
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

    // Milestones / phases rendered as timeline
    if ((key === 'milestones' || key === 'phases' || key === 'projectPhases') && Array.isArray(data[key])) {
      const milestones = data[key] as Record<string, unknown>[];
      content = `<div style="margin:12px 0;">` + milestones.map((m, i) => {
        const color = MILESTONE_COLORS[i % MILESTONE_COLORS.length];
        const mTitle = m.title || m.phaseTitle || m.name || `Phase ${i + 1}`;
        const desc = m.description || m.activities || m.tasks || '';
        const duration = m.duration || m.timeframe || '';
        const deliverables = Array.isArray(m.deliverables) ? m.deliverables as string[] : [];
        const skills = Array.isArray(m.skillsFocused) ? m.skillsFocused as string[] : [];

        return `
          <div style="display:flex;gap:14px;page-break-inside:avoid;margin-bottom:4px;">
            <div style="display:flex;flex-direction:column;align-items:center;flex-shrink:0;">
              <div style="width:32px;height:32px;border-radius:50%;background:${color};color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:900;box-shadow:0 2px 8px ${color}40;">${i + 1}</div>
              ${i < milestones.length - 1 ? `<div style="flex:1;width:2px;background:linear-gradient(${color},${MILESTONE_COLORS[(i + 1) % MILESTONE_COLORS.length]});margin:4px 0;"></div>` : ''}
            </div>
            <div style="padding-bottom:16px;flex:1;">
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
                <h5 style="margin:0;font-size:14px;font-weight:800;color:#0f172a;">${escapeHTML(String(mTitle))}</h5>
                ${duration ? `<span style="font-size:10px;font-weight:700;color:${color};background:${color}12;padding:2px 8px;border-radius:9999px;border:1px solid ${color}30;">${escapeHTML(String(duration))}</span>` : ''}
              </div>
              ${desc ? `<div style="font-size:13.5px;line-height:1.65;color:#334155;margin-bottom:6px;">${renderTextToHTML(String(typeof desc === 'string' ? desc : JSON.stringify(desc)))}</div>` : ''}
              ${deliverables.length > 0 ? `
                <div style="margin-bottom:6px;">
                  <div style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;margin-bottom:3px;">📦 Deliverables</div>
                  <ul style="margin:0;padding-left:16px;list-style:disc;font-size:12.5px;color:#334155;">${deliverables.map(d => `<li style="margin-bottom:2px;">${escapeHTML(String(d))}</li>`).join('')}</ul>
                </div>
              ` : ''}
              ${skills.length > 0 ? `
                <div style="display:flex;flex-wrap:wrap;gap:4px;">${skills.map(s => `<span style="font-size:10px;font-weight:600;color:${color};background:${color}10;padding:2px 8px;border-radius:8px;border:1px solid ${color}25;">${escapeHTML(String(s))}</span>`).join('')}</div>
              ` : ''}
            </div>
          </div>
        `;
      }).join('') + `</div>`;
    }

    // Rubric
    if (key === 'rubricCriteria' && Array.isArray(data[key]) && Array.isArray(data.pointScaleHeaders)) {
      const headers = (data.pointScaleHeaders as unknown[]).map(String);
      const rows = (data[key] as Record<string, unknown>[]).map(c => ({
        label: String(c.categoryName || ''),
        cells: Array.isArray(c.descriptors) ? (c.descriptors as unknown[]).map(String) : headers.map(() => ''),
      }));
      content = buildMatrixTableHTML(headers, rows);
      rendered.add('pointScaleHeaders');
    }

    // Culminating activities
    if (key === 'culminatingActivities' && Array.isArray(data[key])) {
      const activities = data[key] as Record<string, unknown>[];
      content = activities.map(a => {
        const aTitle = String(a.title || a.activityTitle || a.name || '');
        const aDesc = String(a.description || a.details || '');
        return `
          <div style="background:#f0fdfa;border:1.5px solid #99f6e4;border-radius:12px;padding:14px 16px;margin-bottom:10px;">
            ${aTitle ? `<h5 style="margin:0 0 6px 0;font-size:14px;font-weight:700;color:#0f766e;">🏆 ${escapeHTML(aTitle)}</h5>` : ''}
            ${aDesc ? `<div style="font-size:13.5px;line-height:1.6;color:#334155;">${renderTextToHTML(aDesc)}</div>` : ''}
          </div>
        `;
      }).join('');
    }

    // Fallback
    if (!content) {
      const val = data[key];
      if (typeof val === 'string' || typeof val === 'number') {
        content = `<div style="margin-bottom:10px;color:#334155;line-height:1.7;font-size:15px;">${renderTextToHTML(String(val))}</div>`;
      } else if (Array.isArray(val)) {
        content = `<ul style="list-style-type:disc;padding-left:20px;margin:6px 0;color:#334155;font-size:15px;">${val.map(v => `<li style="margin-bottom:6px;">${renderTextToHTML(String(v))}</li>`).join('')}</ul>`;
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
    html += `<div>${content}</div></div>`;
  }

  return html;
};
