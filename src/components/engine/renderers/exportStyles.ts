/**
 * Per-tool export stylesheets for Print / PDF / Word export.
 *
 * Each tool gets additional CSS rules that make its rendered HTML
 * look polished in print / .doc output, beyond the base EXPORT_STYLES.
 *
 * Rules here handle:
 * - @media print overrides (page breaks, hiding chrome, color adjustment)
 * - Tool-specific element styling that relies on inline styles on-screen
 *   but needs structural overrides in export contexts
 * - Word-compatible CSS (no CSS Grid, limited flexbox → table-based fallbacks)
 */

// ────────────────────────────────────────────────────────
// ─── Lesson Forge ───────────────────────────────────────
// ────────────────────────────────────────────────────────
const LESSON_FORGE_EXPORT = `
  /* Header card — keep gradient, force page-break after */
  [style*="linear-gradient"][style*="#f0fdfa"] {
    page-break-after: avoid;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Stepper timeline — ensure dots print in color */
  [style*="border-radius:50%"][style*="box-shadow"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    box-shadow: none !important;
  }

  /* Stepper connector lines */
  [style*="linear-gradient(90deg"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Chalkboard — force dark background to print */
  [style*="background:#0c1220"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    page-break-inside: avoid;
  }
  [style*="background:#1a2332"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Teacher tips card */
  [style*="linear-gradient"][style*="#fffbeb"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    page-break-inside: avoid;
  }

  /* Vocabulary flip cards & stacked horizontal cards — avoid splitting */
  [style*="flex-direction:column"] > div[style*="border-left"] {
    page-break-inside: avoid;
  }

  /* Differentiation cards */
  [style*="border-left:5px solid"] {
    page-break-inside: avoid;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Rubric matrix */
  table { page-break-inside: avoid; }
`;

// ────────────────────────────────────────────────────────
// ─── Unit Plan ──────────────────────────────────────────
// ────────────────────────────────────────────────────────
const UNIT_PLAN_EXPORT = `
  /* Hero banner — keep dark gradient */
  [style*="linear-gradient"][style*="#0f766e"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    page-break-after: avoid;
  }

  /* Calendar grid — force colors */
  [style*="grid-template-columns:repeat(5"] > div {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    page-break-inside: avoid;
  }

  /* Gantt bars */
  [style*="border-radius:6px"][style*="position:absolute"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Daily lesson cards — force all open for print */
  details { page-break-inside: avoid; }
  details[open] > summary ~ * { display: block !important; }
  details > summary { page-break-after: avoid; }
  details > summary::marker,
  details > summary::-webkit-details-marker { display: none; }

  /* Day number pills */
  [style*="border-radius:9999px"][style*="font-weight:800"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Materials chips */
  [style*="display:inline-flex"][style*="border-radius:8px"] {
    page-break-inside: avoid;
  }
`;

// ────────────────────────────────────────────────────────
// ─── Assessment Studio ──────────────────────────────────
// ────────────────────────────────────────────────────────
const ASSESSMENT_EXPORT = `
  /* Exam header — formal look with borders */
  [style*="border:2px solid #1e293b"] {
    page-break-inside: avoid;
    page-break-after: avoid;
  }

  /* Section headers (dark banner) */
  [style*="background:#0f172a"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Marks badges */
  [style*="border:1.5px solid #99f6e4"][style*="border-radius:6px"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Bloom's & difficulty badges */
  [style*="border-radius:6px"][style*="font-size:9px"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Distribution charts */
  [style*="grid-template-columns:repeat(auto-fit,minmax(280px"] {
    page-break-inside: avoid;
  }

  /* Answer key — page break before */
  [style*="border-top:3px dashed #0d9488"] {
    page-break-before: always;
  }

  /* MCQ options grid */
  [style*="grid-template-columns:repeat(2,1fr)"] {
    page-break-inside: avoid;
  }

  /* Dotted answer lines */
  [style*="border-bottom:1px dotted #cbd5e1"] {
    border-bottom-color: #999 !important;
  }

  /* Student info box */
  [style*="border:1px dashed #cbd5e1"] {
    border-color: #999 !important;
  }
`;

// ────────────────────────────────────────────────────────
// ─── Worksheet ──────────────────────────────────────────
// ────────────────────────────────────────────────────────
const WORKSHEET_EXPORT = `
  /* Worksheet sections — avoid splitting */
  [style*="border:1.5px solid"][style*="border-radius:14px"] {
    page-break-inside: avoid;
  }

  /* Question items */
  [style*="border-bottom:1px solid #f1f5f9"] {
    page-break-inside: avoid;
  }

  /* Answer lines */
  [style*="border-bottom:1px dotted"] {
    border-bottom-color: #999 !important;
  }

  /* Name/Date header */
  [style*="grid-template-columns:1fr 1fr"][style*="border:1px dashed"] {
    border-color: #999 !important;
    page-break-inside: avoid;
  }
`;

// ────────────────────────────────────────────────────────
// ─── Rubric Builder ─────────────────────────────────────
// ────────────────────────────────────────────────────────
const RUBRIC_EXPORT = `
  /* Rubric matrix — force colors and keep together */
  table {
    page-break-inside: avoid;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  th {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Level header cells with color backgrounds */
  th[style*="background"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Weight badges */
  [style*="border-radius:9999px"][style*="font-weight:700"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
`;

// ────────────────────────────────────────────────────────
// ─── Academic Content ───────────────────────────────────
// ────────────────────────────────────────────────────────
const ACADEMIC_CONTENT_EXPORT = `
  /* Reading level badges */
  [style*="border-radius:9999px"][style*="background:#f0fdfa"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Key vocabulary cards */
  [style*="border-left:4px solid #0d9488"] {
    page-break-inside: avoid;
  }

  /* Comprehension questions */
  [style*="border-left:4px solid"][style*="border-radius:10px"] {
    page-break-inside: avoid;
  }

  /* Justified body text */
  [style*="text-align:justify"] {
    orphans: 3;
    widows: 3;
  }
`;

// ────────────────────────────────────────────────────────
// ─── Proofreader ────────────────────────────────────────
// ────────────────────────────────────────────────────────
const PROOFREADER_EXPORT = `
  /* Corrections — ensure colour stays visible */
  .proofread-correction {
    color: #1a1a1a !important;
    font-weight: inherit !important;
  }

  /* Diff highlights */
  [style*="background:#dcfce7"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    background: #dcfce7 !important;
  }
  [style*="background:#fee2e2"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    background: #fee2e2 !important;
  }

  /* Summary cards */
  [style*="border-top:3px solid"] {
    page-break-inside: avoid;
  }
`;

// ────────────────────────────────────────────────────────
// ─── Lesson Hook ────────────────────────────────────────
// ────────────────────────────────────────────────────────
const LESSON_HOOK_EXPORT = `
  /* Hook cards */
  [style*="border:1.5px solid"][style*="border-radius:16px"] {
    page-break-inside: avoid;
  }

  /* Hook type badges */
  [style*="border-radius:9999px"][style*="font-weight:700"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Step numbers */
  [style*="border-radius:50%"][style*="font-weight:800"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Materials chips */
  [style*="display:inline-flex"][style*="gap:4px"] {
    page-break-inside: avoid;
  }
`;

// ────────────────────────────────────────────────────────
// ─── Letter of Recommendation ───────────────────────────
// ────────────────────────────────────────────────────────
const LETTER_EXPORT = `
  /* Formal letter layout */
  [style*="font-family:Georgia"] {
    orphans: 4;
    widows: 4;
  }

  /* Letterhead */
  [style*="border-bottom:2px solid"][style*="padding-bottom"] {
    page-break-after: avoid;
  }

  /* Signature block */
  [style*="margin-top:32px"],
  [style*="margin-top:28px"] {
    page-break-inside: avoid;
  }
`;

// ────────────────────────────────────────────────────────
// ─── PBL ────────────────────────────────────────────────
// ────────────────────────────────────────────────────────
const PBL_EXPORT = `
  /* Hero banner */
  [style*="linear-gradient"][style*="#0f766e"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    page-break-after: avoid;
  }

  /* Milestone timeline dots */
  [style*="border-radius:50%"][style*="display:flex"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Timeline connector */
  [style*="position:absolute"][style*="width:3px"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Milestone cards */
  [style*="border:1.5px solid"][style*="border-radius:14px"] {
    page-break-inside: avoid;
  }

  /* Deliverables & skills tags */
  [style*="display:inline-flex"][style*="border-radius:8px"] {
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* Rubric tables */
  table {
    page-break-inside: avoid;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
`;

// ────────────────────────────────────────────────────────
// ─── Word-specific overrides ────────────────────────────
// ────────────────────────────────────────────────────────
// Word (.doc) ignores CSS Grid and many modern layout features.
// These overrides convert grid layouts to block/table layouts.
const WORD_COMPAT_OVERRIDES = `
  /* Word doesn't support CSS Grid → fall back to block display */
  [style*="display:grid"] {
    display: block !important;
  }
  [style*="display:grid"] > * {
    display: block !important;
    margin-bottom: 8px;
  }
  /* Word doesn't support flex-wrap well → block fallback */
  [style*="display:flex"][style*="flex-wrap:wrap"] {
    display: block !important;
  }
  [style*="display:flex"][style*="flex-wrap:wrap"] > * {
    display: inline-block;
    margin-right: 6px;
    margin-bottom: 4px;
  }
  /* Word doesn't support border-radius */
  [style*="border-radius"] {
    border-radius: 0 !important;
  }
  /* Word doesn't support gradients — flatten to solid */
  [style*="linear-gradient"] {
    background: #f8fafc !important;
  }
  /* Force table widths */
  table {
    width: 100% !important;
    border-collapse: collapse !important;
  }
  th, td {
    border: 1px solid #999 !important;
    padding: 6px 10px !important;
  }
  /* Remove shadows */
  [style*="box-shadow"] {
    box-shadow: none !important;
  }
  /* SVG charts — ensure they render */
  svg {
    display: block;
    max-width: 100%;
    margin: 10px auto;
  }
`;

// ────────────────────────────────────────────────────────
// ─── Public API ─────────────────────────────────────────
// ────────────────────────────────────────────────────────

const TOOL_EXPORT_STYLES: Record<string, string> = {
  'lesson-forge': LESSON_FORGE_EXPORT,
  'unit-plan-generator': UNIT_PLAN_EXPORT,
  'assessment-studio': ASSESSMENT_EXPORT,
  'worksheet-generator': WORKSHEET_EXPORT,
  'rubric-builder': RUBRIC_EXPORT,
  'academic-content': ACADEMIC_CONTENT_EXPORT,
  'text-proofreader': PROOFREADER_EXPORT,
  'lesson-hook-generator': LESSON_HOOK_EXPORT,
  'letter-of-recommendation': LETTER_EXPORT,
  'project-based-learning': PBL_EXPORT,
};

/**
 * Returns tool-specific CSS for print/PDF export.
 * Returns empty string for unregistered tools.
 */
export const getToolExportStyles = (toolId?: string): string => {
  if (!toolId) return '';
  return TOOL_EXPORT_STYLES[toolId] ?? '';
};

/**
 * Returns Word-compatibility CSS overrides.
 * Converts CSS Grid → block, removes gradients/shadows/border-radius.
 */
export const getWordCompatStyles = (): string => WORD_COMPAT_OVERRIDES;
