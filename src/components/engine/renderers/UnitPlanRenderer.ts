/**
 * UnitPlanRenderer — dedicated renderer for `unit-plan-generator` tool.
 *
 * Features:
 * - Hero banner with essential questions as pull-quotes
 * - Gantt-style pacing chart showing day-by-day topic distribution
 * - Calendar grid view (Mon-Fri school week layout)
 * - Expandable daily lesson cards with improved visuals
 * - Cumulative materials list
 */

import {
  escapeHTML, extractCleanTitle, renderTextToHTML, formatKey,
  buildMatrixTableHTML, SECTION_ORDER
} from './utils';
import { buildGanttChartHTML } from './charts/BarChart';
import { buildProgressBarsHTML } from './charts/ProgressBar';
import type { ToolRendererProps } from './types';

// ── Gantt color palette for cycling through days ──
const GANTT_COLORS = ['#0d9488', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444', '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'];

// ── Hero banner with unit overview + essential questions ──
const buildHeroBannerHTML = (data: Record<string, unknown>): string => {
  const title = extractCleanTitle(data.title);
  const overview = typeof data.unitOverview === 'string' ? data.unitOverview : (typeof data.overview === 'string' ? data.overview : '');
  const essentialQs = Array.isArray(data.essentialQuestions) ? data.essentialQuestions : [];
  const grade = data.gradeLevel ? String(data.gradeLevel) : '';
  const subject = data.subject ? String(data.subject) : '';

  const qCards = essentialQs.map((q, i) => `
    <div style="background:rgba(255,255,255,0.9);border-left:4px solid #0d9488;border-radius:8px;padding:10px 14px;backdrop-filter:blur(4px);">
      <div style="font-size:10px;font-weight:800;color:#0d9488;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:2px;">Essential Question ${i + 1}</div>
      <div style="font-size:13.5px;color:#0f172a;font-style:italic;line-height:1.5;font-weight:600;">"${renderTextToHTML(String(q))}"</div>
    </div>
  `).join('');

  return `
    <div style="background:linear-gradient(135deg,#0f766e 0%,#134e4a 50%,#1e293b 100%);border-radius:18px;padding:28px;margin-bottom:22px;color:#fff;page-break-inside:avoid;">
      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
        ${grade ? `<span style="background:rgba(255,255,255,0.2);font-size:11px;font-weight:700;padding:4px 12px;border-radius:9999px;">📚 ${escapeHTML(grade)}</span>` : ''}
        ${subject ? `<span style="background:rgba(255,255,255,0.2);font-size:11px;font-weight:700;padding:4px 12px;border-radius:9999px;">📖 ${escapeHTML(subject)}</span>` : ''}
      </div>
      <h1 style="font-family:Georgia,'Times New Roman',serif;font-size:22pt;font-weight:bold;margin:0 0 10px 0;line-height:1.25;color:#fff;">${escapeHTML(title)}</h1>
      ${overview ? `<p style="margin:0 0 16px 0;font-size:14.5px;line-height:1.7;color:#ccfbf1;max-width:700px;">${renderTextToHTML(overview)}</p>` : ''}
      ${qCards ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px;margin-top:14px;">${qCards}</div>` : ''}
    </div>
  `;
};

// ── Pacing Gantt chart from daily lessons ──
const buildPacingChartHTML = (days: Record<string, unknown>[]): string => {
  if (days.length === 0) return '';

  const blocks = days.map((day, i) => {
    const dayNum = typeof day.dayNumber === 'number' ? day.dayNumber : i + 1;
    const title = extractCleanTitle(day.lessonTitle);
    return {
      label: title.length > 18 ? title.slice(0, 16) + '…' : title,
      startDay: dayNum,
      endDay: dayNum,
      color: GANTT_COLORS[i % GANTT_COLORS.length],
    };
  });

  return buildGanttChartHTML(blocks, days.length, '📅 Unit Pacing Chart');
};

// ── Calendar grid view (Mon-Fri) ──
const buildCalendarGridHTML = (days: Record<string, unknown>[]): string => {
  if (days.length === 0) return '';

  const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const totalWeeks = Math.ceil(days.length / 5);

  const weeks = Array.from({ length: totalWeeks }, (_, w) => {
    const weekDayCards = Array.from({ length: 5 }, (_, d) => {
      const dayIdx = w * 5 + d;
      const day = days[dayIdx];
      if (!day) return `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:8px;min-height:70px;opacity:0.4;"></div>`;
      const dayNum = typeof day.dayNumber === 'number' ? day.dayNumber : dayIdx + 1;
      const dayOfWeek = typeof day.dayOfWeek === 'string' ? day.dayOfWeek : weekDays[d];
      const title = extractCleanTitle(day.lessonTitle);
      const color = GANTT_COLORS[dayIdx % GANTT_COLORS.length];
      return `
        <div style="background:#ffffff;border:1.5px solid ${color}30;border-top:3px solid ${color};border-radius:8px;padding:8px 10px;min-height:70px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span style="font-size:10px;font-weight:800;color:${color};text-transform:uppercase;">Day ${dayNum}</span>
            <span style="font-size:9px;color:#94a3b8;">${escapeHTML(dayOfWeek)}</span>
          </div>
          <div style="font-size:11.5px;font-weight:700;color:#1e293b;line-height:1.35;" title="${escapeHTML(title)}">${escapeHTML(title.length > 35 ? title.slice(0, 33) + '…' : title)}</div>
        </div>
      `;
    }).join('');

    return `
      <div style="margin-bottom:12px;">
        <div style="font-size:10px;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:6px;">Week ${w + 1}</div>
        <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:8px;">
          ${weekDayCards}
        </div>
      </div>
    `;
  }).join('');

  return `
    <div style="margin:16px 0;page-break-inside:avoid;">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
        <span style="font-size:16px;">📆</span>
        <h4 style="margin:0;font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#0d9488;">Weekly Calendar View</h4>
      </div>
      ${weeks}
    </div>
  `;
};

// ── Expandable daily lesson cards (improved from original) ──
const DETAIL_FIELDS: [string, string, string][] = [
  ['learningObjective', '🎯 Objective', '#0d9488'],
  ['keyActivities', '📚 Key Activities', '#3b82f6'],
  ['assessment', '✅ Assessment', '#f59e0b'],
  ['materialsNeeded', '🧰 Materials', '#8b5cf6'],
  ['homeworkOrExtension', '🏠 Homework / Extension', '#ec4899'],
  ['standardsAddressed', '📏 Standards', '#64748b'],
];

const buildDailyLessonsHTML = (days: Record<string, unknown>[]): string => {
  const cards = days.map((day, i) => {
    const dayNum = typeof day.dayNumber === 'number' ? day.dayNumber : i + 1;
    const title = extractCleanTitle(day.lessonTitle);
    const color = GANTT_COLORS[i % GANTT_COLORS.length];
    const dayOfWeek = typeof day.dayOfWeek === 'string' ? day.dayOfWeek : '';
    const estMinutes = typeof day.estimatedMinutes === 'number' ? day.estimatedMinutes : 0;

    const details = DETAIL_FIELDS
      .map(([key, label, detailColor]) => {
        const text = day[key];
        if (!text || typeof text !== 'string') return '';
        const isWide = key === 'keyActivities' || key === 'learningObjective';
        return `
          <div style="background:#ffffff;border:1px solid #f1f5f9;border-radius:10px;padding:12px 14px;${isWide ? 'grid-column:1/-1;' : ''}">
            <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.05em;color:${detailColor};font-weight:800;margin-bottom:5px;">${label}</div>
            <div style="margin:0;font-size:13px;line-height:1.65;color:#334155;">${renderTextToHTML(text)}</div>
          </div>
        `;
      })
      .filter(Boolean)
      .join('');

    return `
      <details open style="background:#ffffff;border:1.5px solid ${color}30;border-radius:14px;width:100%;margin-bottom:12px;box-shadow:0 2px 8px rgba(0,0,0,0.04);page-break-inside:avoid;overflow:hidden;">
        <summary style="cursor:pointer;padding:14px 18px;font-weight:700;display:flex;align-items:center;gap:12px;background:linear-gradient(135deg,${color}08,${color}04);border-bottom:1px solid ${color}15;user-select:none;">
          <span style="display:inline-flex;align-items:center;background:${color};color:#fff;font-size:11px;font-weight:800;padding:4px 10px;border-radius:9999px;letter-spacing:0.04em;flex-shrink:0;">DAY ${dayNum}</span>
          <span style="font-size:14.5px;color:#0f172a;font-weight:700;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHTML(title)}">${escapeHTML(title)}</span>
          ${dayOfWeek ? `<span style="font-size:10px;font-weight:700;color:#64748b;background:#f1f5f9;padding:2px 8px;border-radius:9999px;">${escapeHTML(dayOfWeek)}</span>` : ''}
          ${estMinutes ? `<span style="font-size:10px;font-weight:700;color:#0d9488;background:#f0fdfa;padding:2px 8px;border-radius:9999px;border:1px solid #99f6e4;">⏱ ${estMinutes} min</span>` : ''}
          <span style="color:${color};font-size:12px;font-weight:600;flex-shrink:0;">▼</span>
        </summary>
        <div style="padding:14px;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;background:#fafbfc;">
          ${details || '<p style="margin:8px 0;font-size:13px;color:#94a3b8;">No further details provided for this day.</p>'}
        </div>
      </details>
    `;
  }).join('');

  return `
    <div style="margin:20px 0;">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;">
        <span style="font-size:16px;">🗺️</span>
        <h4 style="margin:0;font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#0d9488;">Daily Lesson Sequence</h4>
      </div>
      ${cards}
    </div>
  `;
};

// ── Cumulative materials aggregate ──
const buildMaterialsAggregateHTML = (days: Record<string, unknown>[]): string => {
  const allMaterials = new Set<string>();
  days.forEach(day => {
    const mats = day.materialsNeeded;
    if (typeof mats === 'string') {
      mats.split(/[,;\n]/).forEach(m => { const t = m.trim(); if (t) allMaterials.add(t); });
    }
  });
  if (allMaterials.size === 0) return '';

  const chips = Array.from(allMaterials).map(m => `
    <span style="display:inline-flex;align-items:center;gap:4px;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:8px;padding:4px 10px;font-size:11.5px;color:#334155;font-weight:600;">
      🧰 ${escapeHTML(m)}
    </span>
  `).join('');

  return `
    <div style="margin:14px 0;page-break-inside:avoid;">
      <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:8px;">📦 All Materials Needed (${allMaterials.size} items)</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">${chips}</div>
    </div>
  `;
};

// ═══ Main build function ═══
export const buildUnitPlanHTML = ({ data }: ToolRendererProps): string => {
  let html = '';

  // 1. Hero banner
  html += buildHeroBannerHTML(data);

  // 2. Daily lessons — extract for charts
  const dailyLessons = Array.isArray(data.dailyLessons)
    ? data.dailyLessons as Record<string, unknown>[]
    : [];

  // 3. Pacing chart + calendar
  if (dailyLessons.length > 0) {
    html += `<div id="section-pacingChart" style="margin-bottom:4px;">`;
    html += buildPacingChartHTML(dailyLessons);
    html += buildCalendarGridHTML(dailyLessons);
    html += `</div>`;
  }

  // 4. Sort remaining sections
  const skip = new Set(['title', 'unitOverview', 'overview', 'essentialQuestions', 'gradeLevel', 'subject', 'dailyLessons', 'materialsAggregate']);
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
    const sectionLabel = formatKey(key);

    // Rubric rendering
    if (key === 'rubricCriteria' && Array.isArray(data[key]) && Array.isArray(data.pointScaleHeaders)) {
      const headers = (data.pointScaleHeaders as unknown[]).map(String);
      const rows = (data[key] as Record<string, unknown>[]).map(c => ({
        label: String(c.categoryName || ''),
        cells: Array.isArray(c.descriptors) ? (c.descriptors as unknown[]).map(String) : headers.map(() => ''),
      }));
      content = buildMatrixTableHTML(headers, rows);
      rendered.add('pointScaleHeaders');
    }

    // Fallback generic
    if (!content) {
      const val = data[key];
      if (typeof val === 'string' || typeof val === 'number') {
        content = `<div style="margin-bottom:10px;color:#334155;line-height:1.7;font-size:15px;">${renderTextToHTML(String(val))}</div>`;
      } else if (Array.isArray(val)) {
        content = `<ul style="list-style-type:disc;padding-left:20px;margin:6px 0 14px 0;color:#334155;font-size:15px;">${val.map(v => `<li style="margin-bottom:6px;">${renderTextToHTML(String(v))}</li>`).join('')}</ul>`;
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

  // 5. Daily lessons section (expanded cards)
  if (dailyLessons.length > 0) {
    html += `<div id="section-dailyLessons" style="margin-bottom:4px;">`;
    html += buildDailyLessonsHTML(dailyLessons);
    html += `</div>`;

    // Cumulative materials — prefer top-level materialsAggregate, fallback to extraction from days
    const materialsAgg = Array.isArray(data.materialsAggregate) ? data.materialsAggregate as string[] : [];
    if (materialsAgg.length > 0) {
      const chips = materialsAgg.map(m => `
        <span style="display:inline-flex;align-items:center;gap:4px;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:8px;padding:4px 10px;font-size:11.5px;color:#334155;font-weight:600;">
          🧰 ${escapeHTML(String(m))}
        </span>
      `).join('');
      html += `<div id="section-materialsAggregate" style="margin-bottom:4px;">`;
      html += `<h2 style="font-family:Georgia,'Times New Roman',serif;font-size:13pt;font-weight:bold;text-transform:capitalize;border-bottom:1px solid #bbb;padding-bottom:3px;margin-top:20px;margin-bottom:8px;">Materials Checklist</h2>`;
      html += `<div style="margin:14px 0;page-break-inside:avoid;"><div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:8px;">📦 All Materials Needed (${materialsAgg.length} items)</div><div style="display:flex;flex-wrap:wrap;gap:6px;">${chips}</div></div>`;
      html += `</div>`;
    } else {
      const matsHTML = buildMaterialsAggregateHTML(dailyLessons);
      if (matsHTML) {
        html += `<div id="section-materialsAggregate" style="margin-bottom:4px;">`;
        html += `<h2 style="font-family:Georgia,'Times New Roman',serif;font-size:13pt;font-weight:bold;text-transform:capitalize;border-bottom:1px solid #bbb;padding-bottom:3px;margin-top:20px;margin-bottom:8px;">Cumulative Materials List</h2>`;
        html += matsHTML;
        html += `</div>`;
      }
    }
  }

  return html;
};
