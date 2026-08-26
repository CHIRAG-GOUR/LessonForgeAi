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
/**
 * Groups runs of `- ` / `* ` lines into real list markup.
 *
 * They used to be rewritten to a literal bullet character, which looks right and reads wrong:
 * a screen reader announces a line of text rather than "list, 5 items", and Word imports it as
 * a paragraph starting with a symbol instead of a list it can renumber or re-indent.
 */
const groupBulletRuns = (escaped: string): string => {
  const lines = escaped.split(String.fromCharCode(10));
  const out: string[] = [];
  let run: string[] = [];

  const flush = () => {
    if (run.length === 0) return;
    out.push(
      `<ul style="margin:6px 0 10px 0;padding-left:22px;list-style-type:disc;">` +
      run.map(item => `<li style="margin-bottom:3px;">${item}</li>`).join('') +
      `</ul>`
    );
    run = [];
  };

  for (const line of lines) {
    const bullet = line.match(/^\s*[-*]\s+(.*)$/);
    if (bullet) {
      run.push(bullet[1]);
      continue;
    }
    flush();
    out.push(line);
  }
  flush();
  return out.join(String.fromCharCode(10));
};

export const renderTextToHTML = (val: string): string => {
  // Markdown headings become real headings rather than bold text. Screen readers navigate a
  // document by its heading structure, and `<strong style="font-size:1.2em">` is not part of it.
  // `h1` is the document title and `h2` is the section, so inline headings start at `h3`.
  return groupBulletRuns(escapeHTML(val))
    .replace(/^###\s+(.*?)$/gm, "<h5 style='font-weight:bold;font-size:1.05em;color:#0f172a;margin:12px 0 4px 0;'>$1</h5>")
    .replace(/^##\s+(.*?)$/gm, "<h4 style='font-weight:bold;font-size:1.15em;color:#0f172a;margin:14px 0 5px 0;'>$1</h4>")
    .replace(/^#\s+(.*?)$/gm, "<h3 style='font-weight:bold;font-size:1.3em;color:#0f172a;margin:16px 0 6px 0;'>$1</h3>")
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
          <img src="${encodeURI(url)}" alt="${escapeHTML(cleanAlt || 'Educational diagram')}" style="max-width:100%;max-height:480px;border-radius:8px;margin:0 auto 10px auto;display:block;box-shadow:0 4px 14px rgba(0,0,0,0.08);border:1px solid #cbd5e1;" />
          ${cleanAlt ? `<p style="font-size:12.5px;color:#64748b;font-style:italic;margin:0;">${escapeHTML(cleanAlt)}</p>` : ''}
        </div>
      `;
    })
    .replace(/!\[([^\]]*)\](?:\(\s*\))?/g, (_match, alt) => {
      if (!alt.trim()) return '';
      const cleanAlt = extractCleanTitle(alt);
      const showAlt = cleanAlt && cleanAlt !== 'Generated Document';
      return buildImagePlaceholderHTML(showAlt ? cleanAlt : '', '');
    })
    .replace(/\[Image of ([^\]]+)\]/gi, (_match, alt) => {
      const cleanAlt = extractCleanTitle(alt);
      const showAlt = cleanAlt && cleanAlt !== 'Generated Document';
      return buildImagePlaceholderHTML(showAlt ? cleanAlt : '', '');
    })
    .replace(/\*\*(.*?)\*\*/g, "<strong style='font-weight:600;color:#0f172a'>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em style='color:#334155'>$1</em>")
    .replace(/\n/g, "<br />")
    // A block element already breaks the line; the `<br>` inserted beside it by the step
    // above would otherwise add a second, visible gap in the editor and on the printed page.
    .replace(/<br \/>\s*(?=<(?:ul|ol|h3|h4|h5|div|figure|table)\b)/g, "")
    .replace(/(<\/(?:ul|ol|h3|h4|h5|div|figure|table)>)\s*<br \/>/g, "$1");
};

/**
 * The card shown in place of a diagram that has not arrived yet, or that could not be produced.
 *
 * A failed diagram used to render the same "Generating..." card as a pending one, so a diagram
 * the model refused to draw sat there claiming to be in progress forever. Both states carry
 * `data-lf-pending`, which keeps them out of PDF and Word exports - a printed worksheet should
 * never show a progress message.
 */
export const buildImagePlaceholderHTML = (
  title: string,
  caption: string,
  failed = false,
  retryPrompt = ''
): string => {
  const showTitle = title && title !== 'Generated Document' && title !== 'Educational Visual Diagram';
  const accent = failed ? '#c2410c' : '#0d9488';
  const tint = failed ? '#fff7ed' : '#f0fdfa';
  const border = failed ? '#fed7aa' : '#99f6e4';
  const status = failed
    ? 'Diagram unavailable - regenerate it from the toolbar'
    : 'Rendering diagram...';
  return `
    <div data-lf-pending="true" role="status" aria-label="Diagram not available" style="margin:20px 0;background:#f8fafc;padding:20px 16px;border-radius:14px;border:2px dashed ${accent};page-break-inside:avoid;">
      ${showTitle ? `<h4 style="font-size:15px;font-weight:700;color:#0f172a;margin:0 0 8px 0;text-align:center;">${escapeHTML(title)}</h4>` : ''}
      <div style="text-align:center;margin:12px 0;">
        <div style="display:inline-flex;align-items:center;gap:8px;background:${tint};border:1px solid ${border};padding:8px 18px;border-radius:9999px;">
          <span style="font-size:16px;">${failed ? '⚠️' : '🎨'}</span>
          <span style="font-size:13px;color:${accent};font-weight:700;">${status}</span>
        </div>
        ${failed && retryPrompt ? `
          <div style="margin-top:10px;">
            <button type="button" data-lf-retry-image="${escapeHTML(retryPrompt)}" contenteditable="false"
              style="cursor:pointer;font-family:inherit;font-size:12px;font-weight:700;color:#ffffff;background:${accent};border:none;padding:7px 16px;border-radius:8px;">
              Try this diagram again
            </button>
          </div>
        ` : ''}
      </div>
      ${caption ? `
        <div style="font-size:13px;color:#334155;line-height:1.6;background:#ffffff;padding:12px 14px;border-radius:8px;border-left:3px solid ${accent};margin-top:10px;">
          <strong style="color:${accent};">Description &amp; Concept:</strong> ${renderTextToHTML(caption)}
        </div>
      ` : ''}
    </div>
  `;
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
    <div style="overflow-x:auto;-webkit-overflow-scrolling:touch;padding-bottom:4px;margin:14px 0;page-break-inside:avoid;">
      <table style="width:100%;border-collapse:collapse;font-size:13px;min-width:540px;">
        <thead><tr><th style="background:#134e4a;color:#fff;padding:10px 12px;text-align:left;font-size:12px;font-weight:700;border:1px solid #0f766e;">Criteria</th>${headHTML}</tr></thead>
        <tbody>${rowsHTML}</tbody>
      </table>
    </div>
  `;
};

// ---- Check if an object is a Visual Aid / Diagram item ----
export const isVisualAidItem = (item: unknown): boolean => {
  if (!item || typeof item !== 'object') return false;
  const obj = item as Record<string, unknown>;
  return (
    'diagramTitle' in obj ||
    'imagePrompt' in obj ||
    'imageUrl' in obj ||
    ('explanation' in obj && ('title' in obj || 'diagram' in obj || 'caption' in obj))
  );
};

// ---- Build Visual Aid / Diagram HTML card (Image in-place + detailed description) ----
export const buildVisualAidHTML = (item: unknown): string => {
  if (!item || typeof item !== 'object') {
    return `<div style="margin:8px 0;color:#334155;">${renderTextToHTML(String(item || ''))}</div>`;
  }
  const obj = item as Record<string, unknown>;
  const rawTitle = String(obj.diagramTitle || obj.title || obj.name || '');
  const cleanTitle = extractCleanTitle(rawTitle);
  const showTitle = cleanTitle && cleanTitle !== 'Generated Document' && cleanTitle !== 'Educational Visual Diagram';
  const explanation = String(obj.explanation || obj.description || obj.caption || '');
  const imageUrl = obj.imageUrl ? String(obj.imageUrl) : '';
  const prompt = String(obj.imagePrompt || obj.prompt || '');

  if (imageUrl && imageUrl !== 'failed') {
    // The caption sits next to the picture, so repeating it as `alt` tells a screen-reader user
    // nothing new. The generation prompt is the only text that actually describes what is drawn.
    const altText = [cleanTitle, explanation || prompt].filter(Boolean).join('. ') || 'Educational diagram';
    return `
      <figure role="group" style="margin:18px 0;background:#ffffff;padding:clamp(12px, 3vw, 18px);border-radius:14px;border:1.5px solid #e2e8f0;box-shadow:0 4px 16px rgba(0,0,0,0.05);page-break-inside:avoid;">
        ${showTitle ? `<h4 style="font-size:15px;font-weight:700;color:#0f172a;margin:0 0 12px 0;text-align:center;">📊 ${escapeHTML(cleanTitle)}</h4>` : ''}
        <div style="text-align:center;margin-bottom:12px;">
          <img src="${encodeURI(imageUrl)}" alt="${escapeHTML(altText.slice(0, 420))}" style="max-width:100%;height:auto;max-height:480px;border-radius:10px;margin:0 auto;display:block;box-shadow:0 4px 14px rgba(0,0,0,0.08);border:1px solid #cbd5e1;" />
        </div>
        ${explanation ? `
          <div style="font-size:13px;color:#334155;line-height:1.6;background:#f8fafc;padding:12px 14px;border-radius:8px;border-left:3px solid #0d9488;">
            <strong style="color:#0f766e;">Description & Concept:</strong> ${renderTextToHTML(explanation)}
          </div>
        ` : (prompt ? `
          <div style="font-size:12.5px;color:#64748b;line-height:1.5;background:#f8fafc;padding:10px 14px;border-radius:8px;border-left:3px solid #0d9488;">
            <strong style="color:#0f766e;">Concept:</strong> ${renderTextToHTML(prompt)}
          </div>
        ` : '')}
      </figure>
    `;
  }

  // `imageUrl === 'failed'` is how the illustration stream marks a diagram it could not
  // produce. It used to fall through to the pending card, leaving a permanent "Generating...".
  return buildImagePlaceholderHTML(
    showTitle ? cleanTitle : '',
    explanation || prompt,
    imageUrl === 'failed',
    prompt
  );
};

// ---- Universal Value Renderer (Guarantees no [object Object]) ----
export const renderValueToHTML = (val: unknown, key?: string): string => {
  if (val === null || val === undefined || val === '') return '';

  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return `<div style="margin-bottom:10px;color:#334155;line-height:1.7;font-size:15px;">${renderTextToHTML(String(val))}</div>`;
  }

  if (Array.isArray(val)) {
    if (val.length === 0) return '';

    // Check if array elements are visual aids
    if (val.some(isVisualAidItem) || (key && /visual|diagram|image/i.test(key))) {
      return val.map(item => buildVisualAidHTML(item)).join('');
    }

    // Check if plain strings/numbers
    if (val.every(v => typeof v === 'string' || typeof v === 'number')) {
      return `<ul style="list-style-type:disc;padding-left:20px;margin:6px 0 14px 0;color:#334155;font-size:15px;">${val.map(v => `<li style="margin-bottom:6px;">${renderTextToHTML(String(v))}</li>`).join('')}</ul>`;
    }

    // Array of objects
    return `<div style="display:flex;flex-direction:column;gap:10px;margin:10px 0;">${val.map((item) => {
      if (typeof item === 'string' || typeof item === 'number') {
        return `<div style="color:#334155;font-size:14px;line-height:1.6;">${renderTextToHTML(String(item))}</div>`;
      }
      if (item && typeof item === 'object') {
        if (isVisualAidItem(item)) {
          return buildVisualAidHTML(item);
        }
        const entries = Object.entries(item as Record<string, unknown>);
        return `
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;">
            ${entries.map(([k, v]) => {
              if (v === null || v === undefined || v === '') return '';
              return `
                <div style="margin-bottom:6px;">
                  <strong style="font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#0d9488;">${formatKey(k)}:</strong>
                  <div style="font-size:13.5px;color:#334155;line-height:1.6;margin-top:2px;">${renderValueToHTML(v, k)}</div>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }
      return '';
    }).join('')}</div>`;
  }

  if (typeof val === 'object' && val !== null) {
    if (isVisualAidItem(val)) {
      return buildVisualAidHTML(val);
    }
    const entries = Object.entries(val as Record<string, unknown>);
    return entries.map(([k, v]) => {
      if (v === null || v === undefined || v === '') return '';
      return `
        <div style="margin-bottom:10px;">
          <strong style="font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#0d9488;">${formatKey(k)}</strong>
          <div style="font-size:14px;color:#334155;line-height:1.7;margin-top:2px;">${renderValueToHTML(v, k)}</div>
        </div>
      `;
    }).join('');
  }

  return '';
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
