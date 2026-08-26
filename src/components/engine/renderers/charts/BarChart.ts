/**
 * Pure CSS/HTML horizontal bar chart — for Gantt-style pacing charts & unit plan timelines.
 * Zero dependencies, export-safe.
 */

import { toFiniteNumber } from './numeric';

interface BarItem {
  label: string;
  value: number;
  color: string;
  sublabel?: string;
}

export const buildBarChartHTML = (bars: BarItem[], title?: string, maxValue?: number): string => {
  if (!bars || bars.length === 0) return '';
  // A non-numeric value produced `width:NaN%`, which collapses the bar to nothing with no
  // indication that a number was ever missing.
  bars = bars.map(bar => ({ ...bar, value: toFiniteNumber(bar?.value, 0) }));
  const max = Math.max(toFiniteNumber(maxValue, 0), ...bars.map(b => b.value), 1);

  const barRows = bars.map(bar => {
    const pct = Math.min(100, Math.max(0, Math.round((bar.value / max) * 100)));
    return `
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px;">
        <div style="width:110px;flex-shrink:0;font-size:11px;font-weight:600;color:#334155;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${bar.label}">${bar.label}</div>
        <div style="flex:1;background:#f1f5f9;border-radius:6px;height:22px;overflow:hidden;position:relative;">
          <div style="width:${pct}%;background:${bar.color};height:100%;border-radius:6px;transition:width 0.3s ease;display:flex;align-items:center;justify-content:flex-end;padding-right:6px;">
            ${pct > 15 ? `<span style="font-size:10px;font-weight:700;color:#fff;">${bar.value}</span>` : ''}
          </div>
          ${pct <= 15 ? `<span style="position:absolute;left:${pct + 2}%;top:50%;transform:translateY(-50%);font-size:10px;font-weight:600;color:#64748b;">${bar.value}</span>` : ''}
        </div>
        ${bar.sublabel ? `<span style="font-size:10px;color:#94a3b8;flex-shrink:0;">${bar.sublabel}</span>` : ''}
      </div>
    `;
  }).join('');

  return `
    <div style="margin:14px 0;page-break-inside:avoid;">
      ${title ? `<div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:10px;">${title}</div>` : ''}
      ${barRows}
    </div>
  `;
};

/**
 * Gantt-style pacing chart for unit plans — shows days as colored blocks on a timeline.
 */
interface GanttBlock {
  label: string;
  startDay: number;
  endDay: number;
  color: string;
}

export const buildGanttChartHTML = (blocks: GanttBlock[], totalDays: number, title?: string): string => {
  if (blocks.length === 0 || totalDays === 0) return '';

  const dayMarkers = Array.from({ length: totalDays }, (_, i) => {
    const pct = ((i + 0.5) / totalDays) * 100;
    return `<span style="position:absolute;left:${pct}%;transform:translateX(-50%);font-size:9px;color:#94a3b8;font-weight:600;">${i + 1}</span>`;
  }).join('');

  const ganttBars = blocks.map(block => {
    const leftPct = ((block.startDay - 1) / totalDays) * 100;
    const widthPct = ((block.endDay - block.startDay + 1) / totalDays) * 100;
    return `
      <div style="position:absolute;left:${leftPct}%;width:${widthPct}%;top:0;bottom:0;background:${block.color};border-radius:4px;display:flex;align-items:center;justify-content:center;overflow:hidden;" title="${block.label}: Day ${block.startDay}–${block.endDay}">
        <span style="font-size:9px;font-weight:700;color:#fff;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;padding:0 4px;">${block.label}</span>
      </div>
    `;
  }).join('');

  return `
    <div style="margin:14px 0;page-break-inside:avoid;">
      ${title ? `<div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:8px;">${title}</div>` : ''}
      <div style="overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px;">
        <div style="min-width:300px;">
          <div style="position:relative;background:#f1f5f9;border-radius:8px;height:28px;margin-bottom:4px;overflow:hidden;">
            ${ganttBars}
          </div>
          <div style="position:relative;height:16px;">${dayMarkers}</div>
        </div>
      </div>
    </div>
  `;
};
