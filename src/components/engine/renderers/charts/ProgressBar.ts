/**
 * Pure CSS progress bar — for standards coverage tracking.
 * Zero dependencies, export-safe.
 */

import { toFiniteNumber } from './numeric';

interface ProgressItem {
  label: string;
  current: number;
  total: number;
  color?: string;
  sublabel?: string;
}

export const buildProgressBarsHTML = (items: ProgressItem[], title?: string): string => {
  if (!items || items.length === 0) return '';
  // `width:NaN%` silently renders an empty track, so the coverage figure looked like zero rather
  // than like missing data.
  items = items.map(item => ({
    ...item,
    current: toFiniteNumber(item?.current, 0),
    total: toFiniteNumber(item?.total, 0)
  }));

  const bars = items.map(item => {
    const pct = Math.min(100, Math.max(0, Math.round((item.current / Math.max(1, item.total)) * 100)));
    const color = item.color || '#0d9488';
    return `
      <div style="margin-bottom:8px;">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:3px;">
          <span style="font-size:11.5px;font-weight:600;color:#334155;">${item.label}</span>
          <span style="font-size:10px;color:#94a3b8;">${item.current}/${item.total}${item.sublabel ? ` · ${item.sublabel}` : ''}</span>
        </div>
        <div style="width:100%;background:#f1f5f9;border-radius:6px;height:8px;overflow:hidden;">
          <div style="width:${pct}%;background:${color};height:100%;border-radius:6px;transition:width 0.3s ease;"></div>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div style="margin:14px 0;page-break-inside:avoid;">
      ${title ? `<div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:10px;">${title}</div>` : ''}
      ${bars}
    </div>
  `;
};
