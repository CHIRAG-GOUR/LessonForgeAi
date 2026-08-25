/**
 * Pure SVG radar/spider chart — for Bloom's taxonomy distribution.
 * Zero dependencies, renders inline SVG for PDF/Word export compatibility.
 */

import { toBoundedNumber } from './numeric';

interface RadarAxis {
  label: string;
  value: number; // 0-100 normalized
}

export const buildRadarChartHTML = (axes: RadarAxis[], title?: string, size = 200, fillColor = 'rgba(13,148,136,0.25)', strokeColor = '#0d9488'): string => {
  if (!axes || axes.length < 3) return '';
  // The polygon points are computed straight from these values, so one non-numeric axis emitted
  // `NaN,NaN` into the `points` attribute and the whole shape failed to render.
  axes = axes.map(axis => ({ ...axis, value: toBoundedNumber(axis?.value, 0, 100, 0) }));

  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 30;
  const n = axes.length;
  const angleStep = (2 * Math.PI) / n;
  const startAngle = -Math.PI / 2; // 12 o'clock

  // Grid rings
  const rings = [0.25, 0.5, 0.75, 1].map(pct => {
    const rr = r * pct;
    const pts = Array.from({ length: n }, (_, i) => {
      const a = startAngle + i * angleStep;
      return `${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`;
    }).join(' ');
    return `<polygon points="${pts}" fill="none" stroke="#e2e8f0" stroke-width="1" />`;
  }).join('');

  // Axis lines
  const axisLines = Array.from({ length: n }, (_, i) => {
    const a = startAngle + i * angleStep;
    const x = cx + r * Math.cos(a);
    const y = cy + r * Math.sin(a);
    return `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#e2e8f0" stroke-width="1" />`;
  }).join('');

  // Data polygon
  const dataPts = axes.map((axis, i) => {
    const a = startAngle + i * angleStep;
    const rr = r * (axis.value / 100);
    return `${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`;
  }).join(' ');

  // Labels
  const labels = axes.map((axis, i) => {
    const a = startAngle + i * angleStep;
    const labelR = r + 18;
    const x = cx + labelR * Math.cos(a);
    const y = cy + labelR * Math.sin(a);
    const anchor = Math.abs(Math.cos(a)) < 0.1 ? 'middle' : Math.cos(a) > 0 ? 'start' : 'end';
    return `<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="central" font-size="10" font-weight="600" fill="#475569">${axis.label}</text>`;
  }).join('');

  // Data dots
  const dots = axes.map((axis, i) => {
    const a = startAngle + i * angleStep;
    const rr = r * (axis.value / 100);
    const x = cx + rr * Math.cos(a);
    const y = cy + rr * Math.sin(a);
    return `<circle cx="${x}" cy="${y}" r="3.5" fill="${strokeColor}" stroke="#fff" stroke-width="1.5" />`;
  }).join('');

  return `
    <div style="margin:14px 0;page-break-inside:avoid;text-align:center;">
      ${title ? `<div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:8px;">${title}</div>` : ''}
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" style="display:inline-block;">
        ${rings}
        ${axisLines}
        <polygon points="${dataPts}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="2" />
        ${dots}
        ${labels}
      </svg>
    </div>
  `;
};
