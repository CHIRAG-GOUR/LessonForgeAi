/**
 * Shared utilities extracted from OutputRenderer.
 * Every tool-specific renderer imports these instead of duplicating them.
 */

// ---- camelCase → Title Case ----
export const formatKey = (key: string): string =>
  key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase()).trim();

// ---- Escape regex special chars ----
export const escapeRegex = (string: string): string =>
  string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---- Strip markdown / HTML noise from a title ----
export const extractCleanTitle = (raw: unknown): string => {
  if (typeof raw !== "string") return "Generated Document";
  return raw
    .replace(/<[^>]*>/g, "")
    .replace(/[<>]/g, "")
    .replace(/!\[.*?\](?:\(.*?\))?/g, "")
    .replace(/\[Image of [^\]]*\]/gi, "")
    .replace(/\[.*?\](?:\(.*?\))?/g, "")
    .replace(/[#*`_~]/g, "")
    .trim() || "Generated Document";
};

// ---- HTML entity escaping (XSS protection) ----
export const escapeHTML = (val: string): string =>
  val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// ---- Expand all <details> to capture full innerText ----
export const getExpandedInnerText = (el: HTMLElement): string => {
  const detailsEls = Array.from(el.querySelectorAll("details"));
  const originalStates = detailsEls.map((d) => d.open);
  detailsEls.forEach((d) => { d.open = true; });
  const text = el.innerText;
  detailsEls.forEach((d, i) => { d.open = originalStates[i]; });
  return text;
};

// ---- Immutable image patch into nested JSON ----
export const patchImageAtPath = (
  root: Record<string, unknown> | unknown[],
  path: (string | number)[],
  url: string | null,
  prompt?: string
): Record<string, unknown> | unknown[] => {
  const write = (node: unknown, rest: (string | number)[]): unknown => {
    if (rest.length === 0) {
      if (typeof node === "string") {
        if (!url || !prompt) return node;
        const link = `![${prompt}](${url})`;
        if (node.includes(`![${prompt}]`)) {
          return node.replace(
            new RegExp(`!\\[${escapeRegex(prompt)}\\](?:\\([^)]*\\))?`),
            link
          );
        }
        return node.replace(new RegExp(`\\[Image of ${escapeRegex(prompt)}\\]`, "i"), link);
      }
      const obj = (node && typeof node === "object" ? node : {}) as Record<string, unknown>;
      return { ...obj, imageUrl: url ?? "failed", isGenerating: false };
    }
    const [head, ...tail] = rest;
    if (Array.isArray(node)) {
      const next = [...node];
      next[Number(head)] = write(next[Number(head)], tail);
      return next;
    }
    const obj = (node && typeof node === "object" ? node : {}) as Record<string, unknown>;
    return { ...obj, [String(head)]: write(obj[String(head)], tail) };
  };
  return write(root, path) as Record<string, unknown> | unknown[];
};

// ---- Markdown-like text → styled HTML ----
export const renderTextToHTML = (val: string): string => {
  return escapeHTML(val)
    .replace(/^###\s+(.*?)$/gm, "<strong style='font-weight:bold;font-size:1.1em;color:#0f172a'>$1</strong>")
    .replace(/^##\s+(.*?)$/gm, "<strong style='font-weight:bold;font-size:1.2em;color:#0f172a'>$1</strong>")
    .replace(/^#\s+(.*?)$/gm, "<strong style='font-weight:bold;font-size:1.4em;color:#0f172a'>$1</strong>")
    .replace(/^[-*]\s+(.*?)$/gm, "&bull; $1")
    .replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)/g, (_match, alt, url) => {
      const cleanAlt = extractCleanTitle(alt);
      const showAlt = cleanAlt && cleanAlt !== 'Generated Document';
      if (url.includes("pollinations.ai")) {
        return `
          <div style="margin:20px 0;text-align:center;background:#f1f5f9;padding:22px 16px;border-radius:12px;border:2px dashed #818cf8;page-break-inside:avoid;">
            ${showAlt ? `<h5 style="font-size:14px;font-weight:700;color:#1e293b;margin:0 0 6px 0;">${escapeHTML(cleanAlt)}</h5>` : ''}
            <p style="font-size:12px;color:#6366f1;font-weight:600;margin:0;">Generating Visual with Gemini 3.1...</p>
          </div>
        `;
      }
      return `
        <div style="margin:20px 0;text-align:center;background:#f8fafc;padding:16px;border-radius:12px;border:1px solid #e2e8f0;box-shadow:0 4px 14px rgba(0,0,0,0.04);page-break-inside:avoid;">
          ${showAlt ? `<h5 style="font-size:14px;font-weight:700;color:#1e293b;margin:0 0 10px 0;">${escapeHTML(cleanAlt)}</h5>` : ''}
          <img src="${encodeURI(url)}" alt="${escapeHTML(cleanAlt || 'Visual')}" style="max-width:100%;max-height:480px;border-radius:8px;margin:0 auto 10px auto;display:block;box-shadow:0 4px 14px rgba(0,0,0,0.08);border:1px solid #cbd5e1;" />
          ${cleanAlt ? `<p style="font-size:12.5px;color:#64748b;font-style:italic;margin:0;">${escapeHTML(cleanAlt)}</p>` : ''}
        </div>
      `;
    })
    .replace(/!\[([^\]]*)\](?:\(\s*\))?/g, (_match, alt) => {
      if (!alt.trim()) return '';
      const cleanAlt = extractCleanTitle(alt);
      const showAlt = cleanAlt && cleanAlt !== 'Generated Document';
      return `
        <div style="margin:20px 0;text-align:center;background:#f1f5f9;padding:22px 16px;border-radius:12px;border:2px dashed #818cf8;page-break-inside:avoid;">
          ${showAlt ? `<h5 style="font-size:14px;font-weight:700;color:#1e293b;margin:0 0 6px 0;">${escapeHTML(cleanAlt)}</h5>` : ''}
          <p style="font-size:12px;color:#6366f1;font-weight:600;margin:0;">Generating Visual with Gemini 3.1...</p>
        </div>
      `;
    })
    .replace(/\[Image of ([^\]]+)\]/gi, (_match, alt) => {
      const cleanAlt = extractCleanTitle(alt);
      const showAlt = cleanAlt && cleanAlt !== 'Generated Document';
      return `
        <div style="margin:20px 0;text-align:center;background:#f1f5f9;padding:22px 16px;border-radius:12px;border:2px dashed #818cf8;page-break-inside:avoid;">
          ${showAlt ? `<h5 style="font-size:14px;font-weight:700;color:#1e293b;margin:0 0 6px 0;">${escapeHTML(cleanAlt)}</h5>` : ''}
          <p style="font-size:12px;color:#6366f1;font-weight:600;margin:0;">Generating Visual with Gemini 3.1...</p>
        </div>
      `;
    })
    .replace(/\*\*(.*?)\*\*/g, "<strong style='font-weight:600;color:#0f172a'>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em style='color:#334155'>$1</em>")
    .replace(/\n/g, "<br />");
};

// ---- MCQ option letter normalizer ----
export const ensureOptionLetter = (opt: string, idx: number): string => {
  const trimmed = opt.trim();
  if (/^[A-Za-z][).]\s/.test(trimmed)) return trimmed;
  return `${String.fromCharCode(65 + idx)}) ${trimmed}`;
};

// ---- Options list HTML (shared by worksheet + assessment) ----
export const buildOptionsListHTML = (options: unknown[]): string => `
  <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px;">
    ${options.map((o, i) => `
      <div style="font-size:12.5px;color:#334155;background:#f8fafc;border:1px solid #e2e8f0;border-radius:7px;padding:5px 10px;">${renderTextToHTML(ensureOptionLetter(String(o), i))}</div>
    `).join('')}
  </div>
`;

// ---- Grading matrix table (rubric + lesson-forge analytic rubric) ----
export const buildMatrixTableHTML = (headers: string[], rows: { label: string; cells: string[] }[]): string => {
  const headHTML = headers.map(h => `<th style="background:#0d9488;color:#fff;padding:10px 12px;text-align:left;font-size:12px;font-weight:700;border:1px solid #0f766e;white-space:nowrap;">${renderTextToHTML(h)}</th>`).join('');
  const rowsHTML = rows.map((row, i) => `
    <tr style="background:${i % 2 === 0 ? '#f0fdfa' : '#ffffff'};">
      <td style="font-weight:700;color:#0f766e;padding:10px 12px;border:1px solid #ccfbf1;vertical-align:top;font-size:13px;white-space:nowrap;">${renderTextToHTML(row.label)}</td>
      ${row.cells.map(c => `<td style="padding:10px 12px;border:1px solid #ccfbf1;vertical-align:top;color:#134e4a;font-size:12.5px;line-height:1.55;">${renderTextToHTML(c)}</td>`).join('')}
    </tr>
  `).join('');
  return `
    <div style="overflow-x:auto;margin:14px 0;page-break-inside:avoid;">
      <table style="width:100%;border-collapse:collapse;font-size:13px;min-width:600px;">
        <thead><tr><th style="background:#134e4a;color:#fff;padding:10px 12px;text-align:left;font-size:12px;font-weight:700;border:1px solid #0f766e;">Criteria</th>${headHTML}</tr></thead>
        <tbody>${rowsHTML}</tbody>
      </table>
    </div>
  `;
};

// ---- Section order for standardized layout ----
export const SECTION_ORDER = [
  'lessonOverview', 'unitOverview', 'overview',
  'essentialQuestions',
  'standardsAddressed', 'alignedStandards',
  'learningObjectives', 'overallObjective',
  'bloomsTaxonomyFocus',
  'boardWork',
  'keyVocabulary',
  'materialsAndResources', 'materialsNeeded',
  'instructionalSequence',
  'dailyLessons',
  'visualAidsAndDiagrams',
  'differentiationStrategies',
  'assessmentMethods', 'assessment',
  'fillInTheBlank', 'matchingColumns', 'crosswordClues', 'trueFalseQuestions', 'diagramLabeling', 'caseStudy', 'multipleChoiceQuestions', 'openEndedQuestions',
  'studentHandoutsAndWorksheets',
  'analyticRubric', 'rubricCriteria', 'pointScaleHeaders',
  'feedbackBank',
  'culminatingActivities',
  'sections',
  'answerKey'
];

// ---- Export stylesheet for Word/PDF (no Tailwind) ----
export const EXPORT_STYLES = `
  @page { size: A4; margin: 20mm 18mm; }
  body {
    font-family: 'Segoe UI', Calibri, Arial, sans-serif;
    font-size: 11pt;
    line-height: 1.7;
    color: #1a1a1a;
    margin: 0;
    padding: 0;
  }
  h1 {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 18pt;
    font-weight: bold;
    border-bottom: 2px solid #222;
    padding-bottom: 6px;
    margin: 0 0 16px 0;
  }
  h2 {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 13pt;
    font-weight: bold;
    text-transform: capitalize;
    border-bottom: 1px solid #bbb;
    padding-bottom: 3px;
    margin: 20px 0 8px 0;
  }
  h3 {
    font-size: 11pt;
    font-weight: 600;
    margin: 14px 0 6px 0;
  }
  p {
    margin: 4px 0 8px 0;
    text-align: justify;
  }
  ul, ol {
    margin: 6px 0 12px 24px;
    padding: 0;
  }
  ul { list-style-type: disc; }
  ol { list-style-type: decimal; }
  li {
    margin-bottom: 4px;
  }
  strong, b { font-weight: 600; }
  em, i { font-style: italic; }
  u { text-decoration: underline; }
  s { text-decoration: line-through; }
  hr { border: none; border-top: 1px solid #ccc; margin: 16px 0; }
  table { border-collapse: collapse; width: 100%; margin: 10px 0; }
  th, td { border: 1px solid #999; padding: 6px 10px; text-align: left; font-size: 10pt; }
  th { background: #f0f0f0; font-weight: 600; }
  img { max-width: 100%; display: block; margin: 10px auto; }
  details > *:not(summary) { display: block !important; }
  details summary { list-style: none; }
  .img-insert-btn, .add-block-bar, [data-no-export] { display: none !important; }
  .proofread-correction { color: #1a1a1a !important; font-weight: inherit !important; }
`;
