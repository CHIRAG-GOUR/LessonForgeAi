/**
 * Pure SVG Pie Chart — zero dependencies, works in PDF/Word exports.
 * Accepts data as {label, value, color}[] and renders an inline SVG.
 */

interface PieSlice {
  label: string;
  value: number;
  color: string;
}

export const buildPieChartHTML = (slices: PieSlice[], title?: string, size = 180): string => {
  const total = slices.reduce((s, d) => s + d.value, 0);
  if (total === 0) return '';

  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 4;
  let cumAngle = -90; // start at top

  const paths = slices.map((slice) => {
    const pct = slice.value / total;
    const angle = pct * 360;
    const startRad = (cumAngle * Math.PI) / 180;
    const endRad = ((cumAngle + angle) * Math.PI) / 180;
    const x1 = cx + r * Math.cos(startRad);
    const y1 = cy + r * Math.sin(startRad);
    const x2 = cx + r * Math.cos(endRad);
    const y2 = cy + r * Math.sin(endRad);
    const largeArc = angle > 180 ? 1 : 0;
    cumAngle += angle;

    if (pct >= 0.999) {
      // full circle
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${slice.color}" />`;
    }
    return `<path d="M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${largeArc},1 ${x2},${y2} Z" fill="${slice.color}" />`;
  }).join('');

  const legend = slices.map(s => {
    const pct = Math.round((s.value / total) * 100);
    return `
      <div style="display:flex;align-items:center;gap:6px;font-size:11px;color:#334155;">
        <span style="width:10px;height:10px;border-radius:2px;background:${s.color};flex-shrink:0;"></span>
        <span>${s.label} (${pct}%)</span>
      </div>
    `;
  }).join('');

  return `
    <div style="display:flex;align-items:center;gap:20px;margin:14px 0;flex-wrap:wrap;page-break-inside:avoid;">
      <div style="flex-shrink:0;">
        ${title ? `<div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;text-align:center;">${title}</div>` : ''}
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
          ${paths}
          <circle cx="${cx}" cy="${cy}" r="${r * 0.45}" fill="white" />
        </svg>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;">${legend}</div>
    </div>
  `;
};
