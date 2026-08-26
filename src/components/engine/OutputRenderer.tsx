"use client";

import {
  Copy, Download, Printer, FileText, ImagePlus, Plus, Trash2, Loader2,
  Bold, Italic, Underline, Strikethrough,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Minus, Scissors, Table, ChevronDown, ChevronUp, EyeOff, Wand2, PlusCircle, RefreshCw, Sparkles, X,
  ShieldCheck, AlertTriangle, CheckCircle2, ExternalLink, Save, Check,
  BarChart, Palette, Type, Quote, Tv, Maximize2, Minimize2
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRef, useState, useEffect } from "react";
import { apiFetch } from '@/lib/api-client';
import { consumeImageStream, type StreamEvent } from '@/lib/streaming/protocol';
import { findImageTargets } from '@/lib/images/document-targets';
import FeedbackButtons from '@/components/engine/FeedbackButtons';
import { updateGeneration } from '@/lib/firebase/firestore';
import { getToolRenderer } from './renderers';
import { getToolExportStyles, getWordCompatStyles } from './renderers/exportStyles';
import { exportToPdf, exportToWord } from '@/lib/export/writers';
import { fetchInlineAssets } from '@/lib/export/document';
import { readBranding } from '@/lib/export/branding';
import DocumentOutline from './DocumentOutline';
import SectionRefiner from './SectionRefiner';
import MediaLayoutEditor, { applyMediaLayout, mediaKey, type MediaLayout } from './MediaLayoutEditor';
import { getToolConfig } from '@/config/tools';
import { buildVisualAidHTML, isVisualAidItem } from './renderers/utils';

// Helper: convert camelCase key to Title Case
const formatKey = (key: string): string => {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (s) => s.toUpperCase())
    .trim();
};

// Helper: escape regex characters
const escapeRegex = (string: string): string => {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// Helper: clean title without any markdown tags or symbols
export const extractCleanTitle = (raw: unknown): string => {
  if (typeof raw !== "string") return "Generated Document";
  return raw
    .replace(/<[^>]*>/g, "")               // strip any HTML tags outright
    .replace(/[<>]/g, "")                  // and any stray angle brackets
    .replace(/!\[.*?\](?:\(.*?\))?/g, "") // remove ![alt](url) or ![alt]
    .replace(/\[Image of [^\]]*\]/gi, "")  // remove [Image of ...]
    .replace(/\[.*?\](?:\(.*?\))?/g, "")   // remove all markdown links
    .replace(/[#*`_~]/g, "")              // remove markdown symbols
    .trim() || "Generated Document";
};

// Escapes HTML control characters so generated text can never introduce live markup.
// The rendered document is written straight into `innerHTML`, and model output is influenced by
// user topics, refinement prompts and scraped web pages — so an echoed `<img onerror=...>` would
// otherwise execute. Markdown syntax characters are untouched, so the transforms below still run.
const escapeHTML = (val: string): string =>
  val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// `innerText` only reports rendered (visible) text, so a collapsed unit-plan day would silently
// drop out of Copy/TXT export. Force every <details> open just long enough to read the text, then
// restore whatever the reader had expanded — a synchronous round trip, so nothing visibly flickers.
const getExpandedInnerText = (el: HTMLElement): string => {
  const detailsEls = Array.from(el.querySelectorAll("details"));
  const originalStates = detailsEls.map((d) => d.open);
  detailsEls.forEach((d) => { d.open = true; });
  const text = el.innerText;
  detailsEls.forEach((d, i) => { d.open = originalStates[i]; });
  return text;
};

/**
 * Writes a finished image into the document at `path`, immutably.
 *
 * Schema-shaped targets get an `imageUrl`; in-text targets have their `![alt]` / `[Image of alt]`
 * placeholder rewritten in place. `url === null` marks the target as failed so the renderer stops
 * showing a pending state for it.
 */
const patchImageAtPath = (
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
            new RegExp(`!\[${escapeRegex(prompt)}\](?:\([^)]*\))?`),
            link
          );
        }
        return node.replace(new RegExp(`\[Image of ${escapeRegex(prompt)}\]`, "i"), link);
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

// ---- Convert markdown-like text to styled HTML ----
const renderTextToHTML = (val: string): string => {
  return escapeHTML(val)
    .replace(/^###\s+(.*?)$/gm, "<strong style='font-weight:bold;font-size:1.1em;color:#0f172a'>$1</strong>")
    .replace(/^##\s+(.*?)$/gm, "<strong style='font-weight:bold;font-size:1.2em;color:#0f172a'>$1</strong>")
    .replace(/^#\s+(.*?)$/gm, "<strong style='font-weight:bold;font-size:1.4em;color:#0f172a'>$1</strong>")
    .replace(/^[-*]\s+(.*?)$/gm, "&bull; $1")
    // Replace valid markdown images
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
    // Replace empty or broken markdown images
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
    // Replace [Image of xyz] text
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

// ---- Day-by-day unit plan rendered as an expandable pacing flow chart ----
// Each day is a <details> node (native expand/collapse, no JS needed) chained with arrows so the
// whole unit reads as a left-to-right sequence; click a day to reveal its objective/activities/
// assessment/materials/standards without leaving the flow.
const DAILY_LESSON_DETAIL_FIELDS: [string, string][] = [
  ['learningObjective', '🎯 Objective'],
  ['keyActivities', '📚 Key Activities'],
  ['assessment', '✅ Assessment'],
  ['materialsNeeded', '🧰 Materials'],
  ['standardsAddressed', '📏 Standards'],
];

const buildDailyLessonsFlowHTML = (days: Record<string, unknown>[]): string => {
  const cards = days.map((day, i) => {
    const dayNum = typeof day.dayNumber === 'number' ? day.dayNumber : i + 1;
    const title = extractCleanTitle(day.lessonTitle);

    const detailSections = DAILY_LESSON_DETAIL_FIELDS
      .map(([key, label]) => {
        const text = day[key];
        if (!text || typeof text !== 'string') return '';
        const isWide = key === 'keyActivities' || key === 'learningObjective';
        return `
          <div style="background:#ffffff;border:1px solid #ccfbf1;border-radius:10px;padding:12px 16px;${isWide ? 'grid-column:1/-1;' : ''}">
            <strong style="font-size:11px;text-transform:uppercase;letter-spacing:0.05em;color:#0d9488;display:block;margin-bottom:5px;">${label}</strong>
            <div style="margin:0;font-size:13.5px;line-height:1.65;color:#134e4a;">${renderTextToHTML(text)}</div>
          </div>
        `;
      })
      .filter(Boolean)
      .join('');

    return `
      <details open style="background:#ffffff;border:1.5px solid #99f6e4;border-radius:14px;width:100%;margin-bottom:14px;box-shadow:0 2px 8px rgba(13,148,136,0.06);page-break-inside:avoid;overflow:hidden;">
        <summary style="cursor:pointer;padding:14px 18px;font-weight:700;color:#0f766e;font-size:14.5px;display:flex;align-items:center;justify-content:between;background:#f0fdfa;border-bottom:1px solid #ccfbf1;user-select:none;">
          <div style="display:flex;align-items:center;gap:12px;flex:1;min-width:0;">
            <span style="display:inline-flex;align-items:center;background:#0d9488;color:#fff;font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:9999px;letter-spacing:0.04em;flex-shrink:0;">DAY ${dayNum}</span>
            <span style="line-height:1.4;font-size:15px;color:#115e59;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escapeHTML(title)}">${escapeHTML(title)}</span>
          </div>
          <span style="color:#0d9488;font-size:12px;font-weight:600;margin-left:12px;flex-shrink:0;">▼</span>
        </summary>
        <div style="padding:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;background:#fcfdfd;">
          ${detailSections || '<p style="margin:8px 0;font-size:13px;color:#94a3b8;">No further details provided for this day.</p>'}
        </div>
      </details>
    `;
  }).join('');

  return `
    <div style="margin:24px 0;page-break-inside:avoid;">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;">
        <span style="font-size:16px;">🗺️</span>
        <h4 style="margin:0;font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#0d9488;">Unit Pacing & Daily Lesson Sequence</h4>
      </div>
      <div style="display:flex;flex-direction:column;width:100%;">
        ${cards}
      </div>
    </div>
  `;
};

// ---- Shared grading-matrix table (rubric-builder's pointScaleHeaders+rubricCriteria, and
// lesson-forge's fixed-column analyticRubric both resolve to this shape) ----
const buildMatrixTableHTML = (headers: string[], rows: { label: string; cells: string[] }[]): string => {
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

// ---- Lesson-hook cards: each hook string starts with a bolded "**Title:**" the model was told to write ----
const buildHooksCardsHTML = (hooks: string[]): string => {
  const cards = hooks.map((hook, i) => {
    const match = hook.match(/^\*\*(.+?)\*\*:?\s*([\s\S]*)$/);
    const cardTitle = match ? match[1].replace(/:$/, '') : `Hook ${i + 1}`;
    const body = match ? match[2] : hook;
    return `
      <div style="background:#fff7ed;border:1.5px solid #fed7aa;border-radius:14px;padding:16px 18px;margin-bottom:12px;page-break-inside:avoid;">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
          <span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:9999px;background:#ea580c;color:#fff;font-size:11px;font-weight:800;flex-shrink:0;">${i + 1}</span>
          <h5 style="margin:0;font-size:14px;font-weight:800;color:#9a3412;">${escapeHTML(cardTitle)}</h5>
        </div>
        <p style="margin:0;font-size:13.5px;line-height:1.65;color:#7c2d12;">${renderTextToHTML(body)}</p>
      </div>
    `;
  }).join('');
  return `<div style="margin:12px 0;">${cards}</div>`;
};

// ---- Vocabulary term/definition cards ----
const buildVocabCardsHTML = (terms: { term: unknown; definition: unknown }[]): string => {
  const cards = terms.map(t => `
    <div style="background:#ffffff;border:1.5px solid #e2e8f0;border-radius:12px;padding:12px 14px;page-break-inside:avoid;">
      <h5 style="margin:0 0 4px 0;font-size:13.5px;font-weight:800;color:#0f766e;">${escapeHTML(String(t.term || ''))}</h5>
      <p style="margin:0;font-size:12.5px;line-height:1.55;color:#475569;">${renderTextToHTML(String(t.definition || ''))}</p>
    </div>
  `).join('');
  return `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;margin:12px 0;">${cards}</div>`;
};

// ---- Gradual Release of Responsibility timeline (lesson-forge's instructionalSequence) ----
const GRADUAL_RELEASE_STAGES: [string, string, string][] = [
  ['hookAndEngage', 'Hook & Engage', '🎣'],
  ['directInstruction', 'I Do — Direct Instruction', '🧑‍🏫'],
  ['guidedPractice', 'We Do — Guided Practice', '🤝'],
  ['independentPractice', 'You Do — Independent Practice', '✍️'],
  ['closureAndExitTicket', 'Closure & Exit Ticket', '🏁'],
];
const buildGradualReleaseHTML = (seq: Record<string, unknown>): string => {
  const stages = GRADUAL_RELEASE_STAGES
    .map(([key, label, icon]) => (typeof seq[key] === 'string' && seq[key]) ? { label, icon, text: seq[key] as string } : null)
    .filter((s): s is { label: string; icon: string; text: string } => s !== null);
  const items = stages.map((s, i) => `
    <div style="display:flex;gap:12px;page-break-inside:avoid;">
      <div style="display:flex;flex-direction:column;align-items:center;flex-shrink:0;">
        <div style="width:34px;height:34px;border-radius:9999px;background:#0d9488;color:#fff;display:flex;align-items:center;justify-content:center;font-size:15px;">${s.icon}</div>
        ${i < stages.length - 1 ? '<div style="flex:1;width:2px;background:#99f6e4;margin:4px 0;"></div>' : ''}
      </div>
      <div style="padding-bottom:16px;flex:1;">
        <h5 style="margin:0 0 4px 0;font-size:13px;font-weight:800;color:#0f766e;text-transform:uppercase;letter-spacing:0.04em;">${escapeHTML(s.label)}</h5>
        <p style="margin:0;font-size:13.5px;line-height:1.6;color:#334155;">${renderTextToHTML(s.text)}</p>
      </div>
    </div>
  `).join('');
  return `<div style="margin:12px 0;">${items}</div>`;
};

// ---- Differentiation strategy cards (struggling / advanced / ELL) ----
const DIFFERENTIATION_GROUPS: [string, string, string][] = [
  ['forStrugglingLearners', 'Struggling Learners', '#2563eb'],
  ['forAdvancedLearners', 'Advanced Learners', '#7c3aed'],
  ['forEnglishLanguageLearners', 'English Language Learners', '#0d9488'],
];
const buildDifferentiationHTML = (diff: Record<string, unknown>): string => {
  const cards = DIFFERENTIATION_GROUPS
    .filter(([key]) => typeof diff[key] === 'string' && diff[key])
    .map(([key, label, color]) => `
      <div style="background:#ffffff;border:1.5px solid #e2e8f0;border-top:4px solid ${color};border-radius:12px;padding:14px;page-break-inside:avoid;">
        <h5 style="margin:0 0 6px 0;font-size:12.5px;font-weight:800;color:${color};text-transform:uppercase;letter-spacing:0.04em;">${escapeHTML(label)}</h5>
        <p style="margin:0;font-size:13px;line-height:1.6;color:#334155;">${renderTextToHTML(String(diff[key]))}</p>
      </div>
    `).join('');
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:12px 0;">${cards}</div>`;
};

// ---- Assessment method cards (formative / summative) ----
const buildAssessmentMethodsHTML = (methods: Record<string, unknown>): string => {
  const rows: [string, string, string][] = [
    ['formative', 'Formative — During the Lesson', '📊'],
    ['summative', 'Summative — Mastery Check', '🎯'],
  ];
  const cards = rows
    .filter(([key]) => typeof methods[key] === 'string' && methods[key])
    .map(([key, label, icon]) => `
      <div style="background:#f0fdfa;border:1.5px solid #99f6e4;border-radius:12px;padding:14px;page-break-inside:avoid;">
        <h5 style="margin:0 0 6px 0;font-size:12.5px;font-weight:800;color:#0f766e;display:flex;align-items:center;gap:6px;"><span>${icon}</span>${escapeHTML(label)}</h5>
        <p style="margin:0;font-size:13px;line-height:1.6;color:#134e4a;">${renderTextToHTML(String(methods[key]))}</p>
      </div>
    `).join('');
  return `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:12px 0;">${cards}</div>`;
};

// ---- Student handouts, each expandable to reveal its answer key ----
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
          <details data-teacher-only="true" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;">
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

// ---- Ensures each MCQ option shows a leading letter without double-prefixing model output that
// already includes one (worksheet-generator's schema asks for pre-prefixed options; assessment
// studio's doesn't say either way, so this normalizes both). ----
const ensureOptionLetter = (opt: string, idx: number): string => {
  const trimmed = opt.trim();
  if (/^[A-Za-z][).]\s/.test(trimmed)) return trimmed;
  return `${String.fromCharCode(65 + idx)}) ${trimmed}`;
};

const buildOptionsListHTML = (options: unknown[]): string => `
  <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px;">
    ${options.map((o, i) => `
      <div style="font-size:12.5px;color:#334155;background:#f8fafc;border:1px solid #e2e8f0;border-radius:7px;padding:5px 10px;">${renderTextToHTML(ensureOptionLetter(String(o), i))}</div>
    `).join('')}
  </div>
`;

// ---- Worksheet-generator's multipleChoiceQuestions / openEndedQuestions blocks ----
const buildQuizBlockHTML = (block: Record<string, unknown>): string => {
  const instructions = block.instructions ? String(block.instructions) : '';
  const questions = Array.isArray(block.questions) ? block.questions : [];
  const items = questions.map((q, i) => {
    const isMcq = q && typeof q === 'object' && 'question' in (q as object);
    const questionText = isMcq ? String((q as Record<string, unknown>).question || '') : String(q);
    const options = isMcq && Array.isArray((q as Record<string, unknown>).options) ? (q as Record<string, unknown>).options as unknown[] : [];
    return `
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px 14px;margin-bottom:8px;page-break-inside:avoid;">
        <p style="margin:0;font-size:13.5px;color:#1e3a8a;"><strong>${i + 1}.</strong> ${renderTextToHTML(questionText)}</p>
        ${options.length > 0 ? buildOptionsListHTML(options) : ''}
      </div>
    `;
  }).join('');
  return `
    <div style="margin:12px 0;">
      ${instructions ? `<p style="margin:0 0 10px 0;font-size:13px;font-style:italic;color:#64748b;">${renderTextToHTML(instructions)}</p>` : ''}
      ${items}
    </div>
  `;
};

// ---- Assessment Studio: exam-paper sections with per-question marks ----
const buildExamSectionsHTML = (sections: Record<string, unknown>[]): string => {
  const blocks = sections.map(section => {
    const questions = Array.isArray(section.questions) ? section.questions as Record<string, unknown>[] : [];
    const items = questions.map(q => `
      <div style="border-bottom:1px solid #e2e8f0;padding:12px 0;page-break-inside:avoid;">
        <div style="display:flex;justify-content:space-between;align-items:start;gap:10px;">
          <p style="margin:0;font-size:13.5px;color:#1e293b;flex:1;"><strong>${q.number ?? ''}.</strong> ${renderTextToHTML(String(q.questionText || ''))}</p>
          ${q.marks ? `<span style="flex-shrink:0;font-size:11px;font-weight:700;color:#92400e;background:#fef3c7;border:1px solid #fde68a;border-radius:9999px;padding:2px 9px;white-space:nowrap;">${q.marks} mark${q.marks === 1 ? '' : 's'}</span>` : ''}
        </div>
        ${Array.isArray(q.options) && q.options.length > 0 ? buildOptionsListHTML(q.options) : ''}
      </div>
    `).join('');
    return `
      <div style="margin-bottom:18px;page-break-inside:avoid;">
        <div style="display:flex;justify-content:space-between;align-items:center;background:#134e4a;color:#fff;padding:10px 14px;border-radius:10px 10px 0 0;">
          <h5 style="margin:0;font-size:13px;font-weight:800;">${escapeHTML(String(section.sectionTitle || ''))}</h5>
          ${section.sectionTotalMarks ? `<span style="font-size:11.5px;font-weight:700;opacity:0.9;">${section.sectionTotalMarks} marks</span>` : ''}
        </div>
        <div style="border:1px solid #e2e8f0;border-top:none;border-radius:0 0 10px 10px;padding:0 14px;">${items}</div>
      </div>
    `;
  }).join('');
  return `<div style="margin:12px 0;">${blocks}</div>`;
};

// ---- Assessment Studio: sectioned answer key ----
const buildExamAnswerKeyHTML = (answerKeySections: Record<string, unknown>[]): string => {
  const blocks = answerKeySections.map(section => {
    const answers = Array.isArray(section.answers) ? section.answers as Record<string, unknown>[] : [];
    const items = answers.map(a => `
      <div style="padding:8px 0;border-bottom:1px dashed #e2e8f0;">
        <p style="margin:0;font-size:13px;color:#134e4a;">
          <strong>${a.number ?? ''}.</strong>
          ${a.correctOptionNumber ? `<span style="font-weight:700;">Option ${a.correctOptionNumber}</span> — ` : ''}
          ${renderTextToHTML(String(a.answer || ''))}
        </p>
        ${a.howToSolve ? `<p style="margin:2px 0 0 0;font-size:12px;color:#64748b;">${renderTextToHTML(String(a.howToSolve))}</p>` : ''}
      </div>
    `).join('');
    return `
      <div style="margin-bottom:14px;background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:12px 16px;page-break-inside:avoid;">
        <h5 style="margin:0 0 6px 0;font-size:12.5px;font-weight:800;color:#0f766e;">${escapeHTML(String(section.sectionTitle || ''))}</h5>
        ${items}
      </div>
    `;
  }).join('');
  return `<div style="margin:12px 0;">${blocks}</div>`;
};

// ---- Text Proofreader: highlight the model's own <span class="proofread-correction"> markers ----
// The model returns raw HTML markers around every changed word; escapeHTML would otherwise turn
// them into visible literal tags instead of applying them, so they're pulled out before escaping
// and swapped back in afterward as trusted <mark> markup (only the text content is trusted, never
// any attributes the model might have added).
const PROOFREAD_SPAN_REGEX = /<span[^>]*class=["']proofread-correction["'][^>]*>([\s\S]*?)<\/span>/gi;
const buildProofreadHTML = (raw: string): string => {
  let correctionCount = 0;
  let html = '';
  let lastIndex = 0;
  PROOFREAD_SPAN_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = PROOFREAD_SPAN_REGEX.exec(raw)) !== null) {
    html += renderTextToHTML(raw.slice(lastIndex, match.index));
    correctionCount++;
    html += `<mark style="background:#fef08a;color:#713f12;padding:0 3px;border-radius:3px;font-weight:600;">${renderTextToHTML(match[1])}</mark>`;
    lastIndex = match.index + match[0].length;
  }
  html += renderTextToHTML(raw.slice(lastIndex));

  const legend = correctionCount > 0
    ? `<div style="display:inline-flex;align-items:center;gap:6px;background:#fefce8;border:1px solid #fef08a;border-radius:9999px;padding:4px 12px;font-size:11.5px;font-weight:700;color:#854d0e;margin-bottom:12px;">
        <span style="display:inline-block;width:10px;height:10px;background:#fef08a;border-radius:3px;"></span>
        ${correctionCount} correction${correctionCount === 1 ? '' : 's'} highlighted
      </div>`
    : '';
  return `
    <div>
      ${legend}
      <div style="background:#ffffff;border:1.5px solid #e2e8f0;border-radius:12px;padding:18px 20px;font-size:14.5px;line-height:1.8;color:#1e293b;">${html}</div>
    </div>
  `;
};

// ---- Academic Content: reading-passage article styling ----
const buildArticleHTML = (content: string): string => {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.round(words / 200));
  return `
    <div style="background:#fffdf7;border:1px solid #eee2c8;border-radius:14px;padding:26px 28px;">
      <div style="font-size:11px;font-weight:700;color:#92400e;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:14px;">📖 ${words} words · ~${readingMinutes} min read</div>
      <div style="font-family:Georgia,'Times New Roman',serif;font-size:15.5px;line-height:1.85;color:#292524;text-align:justify;">${renderTextToHTML(content)}</div>
    </div>
  `;
};

// ---- Letter of Recommendation: formal letterhead styling ----
const buildLetterHTML = (content: string): string => `
  <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:4px;padding:36px 40px;box-shadow:0 1px 4px rgba(0,0,0,0.05);">
    <div style="font-family:Georgia,'Times New Roman',serif;font-size:14.5px;line-height:1.9;color:#1c1917;">${renderTextToHTML(content)}</div>
  </div>
`;

// ---- Recursively convert JSON data to HTML string for contentEditable ----
// `key` is the field name this value was stored under in its parent object, when known — it lets
// specific fields (e.g. "hooks", "proofreadText") get a tailored representation by name, on top of
// the shape-based detection used for fields whose name varies but structure doesn't.
const buildValueHTML = (val: unknown, key?: string): string => {
  if (val === null || val === undefined || val === "") return "";
  if (typeof val === "string" || typeof val === "number") {
    const text = String(val);
    if (key === 'proofreadText') return buildProofreadHTML(text);
    if (key === 'content') return buildArticleHTML(text);
    if (key === 'letterContent') return buildLetterHTML(text);
    const html = renderTextToHTML(text);
    return `<div style="margin-bottom:10px;color:#334155;line-height:1.7;font-size:15px">${html}</div>`;
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return "";
    // Day-by-day unit plan: render as an expandable pacing flow chart instead of a bullet list.
    const isDailyLessonsArray = val.every(item => item && typeof item === 'object' && 'dayNumber' in item && 'lessonTitle' in item);
    if (isDailyLessonsArray) {
      return buildDailyLessonsFlowHTML(val as Record<string, unknown>[]);
    }
    // Lesson hooks: bolded-title strings the model was instructed to write, by field name.
    if (key === 'hooks' && val.every(item => typeof item === 'string')) {
      return buildHooksCardsHTML(val as string[]);
    }
    // Vocabulary term/definition pairs.
    const isVocabArray = val.every(item => item && typeof item === 'object' && 'term' in item && 'definition' in item);
    if (isVocabArray) {
      return buildVocabCardsHTML(val as { term: unknown; definition: unknown }[]);
    }
    // Lesson-forge's fixed-column analytic rubric (Exemplary/Proficient/Developing/Needs Improvement).
    const isAnalyticRubricArray = val.every(item => item && typeof item === 'object' && 'criteria' in item && 'exemplary' in item && 'proficient' in item);
    if (isAnalyticRubricArray) {
      const rows = (val as Record<string, unknown>[]).map(r => ({
        label: String(r.criteria || ''),
        cells: [String(r.exemplary || ''), String(r.proficient || ''), String(r.developing || ''), String(r.needsImprovement || '')],
      }));
      return buildMatrixTableHTML(['Exemplary (4)', 'Proficient (3)', 'Developing (2)', 'Needs Improvement (1)'], rows);
    }
    // Student handouts, each with its own expandable answer key.
    const isHandoutsArray = val.every(item => item && typeof item === 'object' && 'handoutTitle' in item);
    if (isHandoutsArray) {
      return buildHandoutsHTML(val as Record<string, unknown>[]);
    }
    // Assessment Studio: sections of numbered, marked questions.
    const isExamSectionsArray = val.every(item => item && typeof item === 'object' && 'sectionTitle' in item && 'questions' in item);
    if (isExamSectionsArray) {
      return buildExamSectionsHTML(val as Record<string, unknown>[]);
    }
    // Assessment Studio: sectioned answer key.
    const isExamAnswerKeyArray = val.every(item => item && typeof item === 'object' && 'sectionTitle' in item && 'answers' in item);
    if (isExamAnswerKeyArray) {
      return buildExamAnswerKeyHTML(val as Record<string, unknown>[]);
    }
    // If every item in this array is a visual diagram or image object, render directly without bullet points
    const isVisualArray = val.every(item => item && typeof item === 'object' && ('diagramTitle' in item || 'imagePrompt' in item || 'imageUrl' in item));
    if (isVisualArray) {
      return val.map(item => buildValueHTML(item)).join("");
    }
    const items = val.map(item => `<li style="padding-left:4px;margin-bottom:6px">${buildValueHTML(item)}</li>`).join("");
    return `<ul style="list-style-type:disc;padding-left:20px;margin:6px 0 14px 0;color:#334155;font-size:15px">${items}</ul>`;
  }
  if (typeof val === "object" && val !== null) {
    const obj = val as Record<string, unknown>;

    // 1. Board Work (Chalkboard / Whiteboard layout for teacher)
    if ('layout' in obj && ('keyPointsToWrite' in obj || 'diagrams' in obj)) {
      const layoutText = String(obj.layout || '');
      const keyPoints = Array.isArray(obj.keyPointsToWrite) ? obj.keyPointsToWrite : [];
      const diagramsText = String(obj.diagrams || '');
      return `
        <div style="background:#0f172a;color:#f8fafc;padding:20px;border-radius:14px;margin:18px 0;border:3px solid #334155;box-shadow:0 10px 30px rgba(0,0,0,0.15);page-break-inside:avoid;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:14px;border-bottom:1px solid #334155;padding-bottom:10px;">
            <span style="font-size:18px;">📋</span>
            <h4 style="margin:0;font-size:14px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#2dd4bf;">Teacher Whiteboard & Chalkboard Plan</h4>
          </div>
          ${layoutText ? `
            <div style="margin-bottom:14px;background:#1e293b;padding:12px;border-radius:8px;border-left:4px solid #0d9488;">
              <strong style="font-size:12px;text-transform:uppercase;letter-spacing:0.05em;color:#94a3b8;display:block;margin-bottom:4px;">Physical Board Layout & Organization</strong>
              <p style="margin:0;font-size:14px;color:#e2e8f0;line-height:1.6;">${renderTextToHTML(layoutText)}</p>
            </div>
          ` : ''}
          ${keyPoints.length > 0 ? `
            <div style="margin-bottom:14px;background:#1e293b;padding:12px;border-radius:8px;border-left:4px solid #f59e0b;">
              <strong style="font-size:12px;text-transform:uppercase;letter-spacing:0.05em;color:#94a3b8;display:block;margin-bottom:6px;">Key Points / Notes To Write on Board</strong>
              <ul style="margin:0;padding-left:20px;color:#f1f5f9;font-size:14px;line-height:1.6;">
                ${keyPoints.map(p => `<li style="margin-bottom:4px;">${renderTextToHTML(String(p))}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
          ${diagramsText ? `
            <div style="background:#1e293b;padding:12px;border-radius:8px;border-left:4px solid #38bdf8;">
              <strong style="font-size:12px;text-transform:uppercase;letter-spacing:0.05em;color:#94a3b8;display:block;margin-bottom:4px;">Drawings & Sketches to Draw on Board</strong>
              <p style="margin:0;font-size:14px;color:#e2e8f0;line-height:1.6;">${renderTextToHTML(diagramsText)}</p>
            </div>
          ` : ''}
        </div>
      `;
    }

    // 2. Matching Columns (Match Column A with Column B)
    if ('columnA' in obj && 'columnB' in obj) {
      const instructions = String(obj.instructions || 'Match each item in Column A with the correct definition or concept in Column B.');
      const colA = Array.isArray(obj.columnA) ? obj.columnA : [];
      const colB = Array.isArray(obj.columnB) ? obj.columnB : [];
      return `
        <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:16px;margin:16px 0;page-break-inside:avoid;">
          <p style="margin:0 0 12px 0;font-size:14px;font-style:italic;color:#64748b;">${instructions}</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
            <div style="background:#ffffff;padding:14px;border-radius:8px;border:1px solid #cbd5e1;">
              <h5 style="margin:0 0 10px 0;font-size:13px;font-weight:700;color:#0d9488;text-transform:uppercase;">Column A</h5>
              <ol style="margin:0;padding-left:20px;font-size:14px;line-height:1.8;color:#1e293b;">
                ${colA.map(item => `<li style="margin-bottom:6px;">${renderTextToHTML(String(item))}</li>`).join('')}
              </ol>
            </div>
            <div style="background:#ffffff;padding:14px;border-radius:8px;border:1px solid #cbd5e1;">
              <h5 style="margin:0 0 10px 0;font-size:13px;font-weight:700;color:#0d9488;text-transform:uppercase;">Column B</h5>
              <ul style="margin:0;padding-left:20px;list-style-type:upper-alpha;font-size:14px;line-height:1.8;color:#1e293b;">
                ${colB.map(item => `<li style="margin-bottom:6px;">${renderTextToHTML(String(item))}</li>`).join('')}
              </ul>
            </div>
          </div>
        </div>
      `;
    }

    // 3. Crossword Clues
    if ('acrossClues' in obj || 'downClues' in obj) {
      const instructions = String(obj.instructions || 'Solve the clues below:');
      const across = Array.isArray(obj.acrossClues) ? obj.acrossClues : [];
      const down = Array.isArray(obj.downClues) ? obj.downClues : [];
      return `
        <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:16px;margin:16px 0;page-break-inside:avoid;">
          <p style="margin:0 0 12px 0;font-size:14px;font-style:italic;color:#64748b;">${instructions}</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
            ${across.length > 0 ? `
              <div style="background:#ffffff;padding:14px;border-radius:8px;border:1px solid #cbd5e1;">
                <h5 style="margin:0 0 8px 0;font-size:13px;font-weight:700;color:#0d9488;text-transform:uppercase;">➡️ Across Clues</h5>
                <ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.7;color:#1e293b;">
                  ${across.map(c => `<li style="margin-bottom:6px;">${renderTextToHTML(String(c))}</li>`).join('')}
                </ul>
              </div>
            ` : ''}
            ${down.length > 0 ? `
              <div style="background:#ffffff;padding:14px;border-radius:8px;border:1px solid #cbd5e1;">
                <h5 style="margin:0 0 8px 0;font-size:13px;font-weight:700;color:#0d9488;text-transform:uppercase;">⬇️ Down Clues</h5>
                <ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.7;color:#1e293b;">
                  ${down.map(c => `<li style="margin-bottom:6px;">${renderTextToHTML(String(c))}</li>`).join('')}
                </ul>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    // 4. True/False Questions
    if ('statements' in obj && Array.isArray(obj.statements)) {
      const instructions = String(obj.instructions || 'Determine whether each statement is True (T) or False (F).');
      const statements = obj.statements;
      return `
        <div style="background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:16px;margin:16px 0;">
          <p style="margin:0 0 10px 0;font-size:14px;font-style:italic;color:#64748b;">${instructions}</p>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${statements.map((stmt, i) => `
              <div style="display:flex;align-items:center;justify-content:space-between;background:#ffffff;padding:10px 14px;border-radius:8px;border:1px solid #e2e8f0;">
                <span style="font-size:14px;color:#1e293b;"><strong style="color:#0d9488;">${i + 1}.</strong> ${renderTextToHTML(String(stmt))}</span>
                <span style="font-size:12px;font-weight:700;color:#64748b;background:#f1f5f9;padding:4px 10px;border-radius:6px;border:1px solid #cbd5e1;white-space:nowrap;margin-left:12px;">[ T / F ]</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    // 5. Case Study
    if ('scenarioTitle' in obj && 'scenarioText' in obj) {
      const title = String(obj.scenarioTitle || 'Case Study');
      const text = String(obj.scenarioText || '');
      const inquiryQuestions = Array.isArray(obj.inquiryQuestions) ? obj.inquiryQuestions : [];
      return `
        <div style="background:#f0fdfa;border:1.5px solid #99f6e4;border-radius:12px;padding:18px;margin:18px 0;">
          <h4 style="margin:0 0 10px 0;font-size:16px;font-weight:700;color:#0f766e;">📖 ${title}</h4>
          <div style="font-size:14.5px;line-height:1.7;color:#134e4a;background:#ffffff;padding:14px;border-radius:8px;border:1px solid #ccfbf1;margin-bottom:14px;">
            ${renderTextToHTML(text)}
          </div>
          ${inquiryQuestions.length > 0 ? `
            <strong style="font-size:13px;text-transform:uppercase;letter-spacing:0.05em;color:#0f766e;display:block;margin-bottom:6px;">Inquiry & Analysis Questions:</strong>
            <ol style="margin:0;padding-left:20px;font-size:14px;line-height:1.7;color:#134e4a;">
              ${inquiryQuestions.map(q => `<li style="margin-bottom:6px;">${renderTextToHTML(String(q))}</li>`).join('')}
            </ol>
          ` : ''}
        </div>
      `;
    }

    // 6. Worksheet-generator's MCQ / open-ended question blocks
    if ('questions' in obj && Array.isArray(obj.questions) && obj.questions.length > 0) {
      const qs = obj.questions;
      const isMcqBlock = qs.every(q => q && typeof q === 'object' && 'question' in q);
      const isOpenEndedBlock = qs.every(q => typeof q === 'string');
      if (isMcqBlock || isOpenEndedBlock) {
        return buildQuizBlockHTML(obj);
      }
    }

    // 7. Gradual Release of Responsibility instructional sequence (lesson-forge)
    if ('hookAndEngage' in obj || 'directInstruction' in obj || 'guidedPractice' in obj || 'independentPractice' in obj || 'closureAndExitTicket' in obj) {
      return buildGradualReleaseHTML(obj);
    }

    // 8. Differentiation strategies (lesson-forge)
    if ('forStrugglingLearners' in obj || 'forAdvancedLearners' in obj || 'forEnglishLanguageLearners' in obj) {
      return buildDifferentiationHTML(obj);
    }

    // 9. Formative/summative assessment methods (lesson-forge)
    if ('formative' in obj && 'summative' in obj) {
      return buildAssessmentMethodsHTML(obj);
    }

    // 10. Visual aids / diagram items
    if (isVisualAidItem(obj)) {
      return buildVisualAidHTML(obj);
    }

    const entries = Object.entries(obj);
    if (entries.length === 0) return "";
    const parts = entries.map(([k, v]) => {
      const content = buildValueHTML(v, k);
      if (!content) return "";
      return `<div style="margin-bottom:12px"><h4 style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;color:#0d9488;margin-bottom:6px">${formatKey(k)}</h4><div>${content}</div></div>`;
    }).filter(Boolean).join("");
    return `<div style="margin-top:10px">${parts}</div>`;
  }
  return "";
};

// ---- Standardized Section Order for Educational Uniformity ----
const SECTION_ORDER = [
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

// ---- Build full document HTML from data with uniform section ordering ----
const buildDocumentHTML = (docData: Record<string, unknown> | null | undefined, toolId?: string): string => {
  if (!docData) return "";

  // ── Strategy pattern: try dedicated renderer first ──
  if (toolId) {
    const renderer = getToolRenderer(toolId);
    if (renderer) {
      try {
        return renderer({ data: docData, toolId });
      } catch (err) {
        console.warn(`Dedicated renderer for ${toolId} failed, falling back to generic:`, err);
      }
    }
  }

  // ── Generic fallback: original buildValueHTML path ──
  let html = "";
  // Title
  if (docData.title) {
    const cleanTitle = extractCleanTitle(docData.title);
    html += `<h1 style="font-family:Georgia,'Times New Roman',serif;font-size:18pt;font-weight:bold;border-bottom:2px solid #222;padding-bottom:6px;margin-bottom:16px">${escapeHTML(cleanTitle)}</h1>`;
  }

  // Collect and sort keys for standardized template uniformity
  const dataKeys = Object.keys(docData).filter(k => k !== 'title');
  const sortedKeys = [...dataKeys].sort((a, b) => {
    const indexA = SECTION_ORDER.indexOf(a);
    const indexB = SECTION_ORDER.indexOf(b);
    if (indexA !== -1 && indexB !== -1) return indexA - indexB;
    if (indexA !== -1) return -1;
    if (indexB !== -1) return 1;
    return 0;
  });

  // Render all sorted sections
  const skipKeys = new Set<string>();
  for (const key of sortedKeys) {
    if (skipKeys.has(key)) continue;
    let content: string;
    let sectionLabel = formatKey(key);

    // Rubric-builder's pointScaleHeaders (column labels) and rubricCriteria (row data) are two
    // sibling fields that only make sense rendered together as one grading matrix.
    if (key === 'rubricCriteria' && Array.isArray(docData[key]) && Array.isArray(docData.pointScaleHeaders)) {
      const headers = (docData.pointScaleHeaders as unknown[]).map(String);
      const rows = (docData[key] as Record<string, unknown>[]).map(c => ({
        label: String(c.categoryName || ''),
        cells: Array.isArray(c.descriptors) ? (c.descriptors as unknown[]).map(String) : headers.map(() => ''),
      }));
      content = buildMatrixTableHTML(headers, rows);
      sectionLabel = 'Grading Rubric';
      skipKeys.add('pointScaleHeaders');
    } else {
      content = buildValueHTML(docData[key], key);
    }

    if (!content) continue;
    html += `<div id="section-${key}" style="margin-bottom:4px">`;
    html += `<h2 style="font-family:Georgia,'Times New Roman',serif;font-size:13pt;font-weight:bold;text-transform:capitalize;border-bottom:1px solid #bbb;padding-bottom:3px;margin-top:20px;margin-bottom:8px">${sectionLabel}</h2>`;
    html += `<div>${content}</div>`;
    html += `</div>`;
  }
  return html;
};

/**
 * Writes freshly-built document HTML into the live container one block at a time.
 *
 * Assigning `innerHTML` wholesale tore down and rebuilt every section on each repaint, which is
 * why a streaming document appeared to land in one jump: there was no moment at which one
 * section existed and the next did not. Comparing block by block means an unchanged section is
 * left untouched in the DOM, the section currently being written is swapped in place, and a
 * genuinely new section is appended — so it can be animated in on arrival.
 *
 * The comparison is positional and renderer-agnostic: it works for the generic builder and for
 * every dedicated per-tool renderer without either having to label its output.
 */
const applyProgressiveHTML = (container: HTMLElement, html: string, animate: boolean): void => {
  const staging = document.createElement("div");
  staging.innerHTML = html;
  const incoming = Array.from(staging.children) as HTMLElement[];

  for (let i = 0; i < incoming.length; i++) {
    const next = incoming[i];
    const existing = container.children[i] as HTMLElement | undefined;

    if (!existing) {
      // A section that did not exist a moment ago — fade it in.
      if (animate) next.classList.add("lf-stream-in");
      container.appendChild(next);
      continue;
    }

    if (existing.outerHTML === next.outerHTML) continue;
    // The section is still being written. Swap it without re-animating, or the block the reader
    // is currently watching would restart its entry animation on every chunk.
    container.replaceChild(next, existing);
  }

  // Sections removed by a refinement.
  while (container.children.length > incoming.length) {
    container.removeChild(container.children[container.children.length - 1]);
  }

  // Mark the block being written so it can carry a caret while the model is mid-sentence.
  Array.from(container.children).forEach(child => child.classList.remove("lf-stream-active"));
  if (animate && container.lastElementChild) {
    container.lastElementChild.classList.add("lf-stream-active");
  }
};

// ---- Shared clean stylesheet for Word/PDF exports (no Tailwind) ----
const BASE_EXPORT_STYLES = `
  @page {
    size: A4;
    margin: 18mm 16mm 20mm 16mm;
  }
  /* The title block both exports open with. */
  .lf-doc-head {
    border-bottom: 2.5px solid #0f766e;
    padding-bottom: 8px;
    margin-bottom: 18px;
  }
  .lf-doc-title {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 19pt;
    font-weight: bold;
    color: #0f172a;
    line-height: 1.25;
  }
  .lf-doc-meta {
    font-size: 9pt;
    color: #64748b;
    margin-top: 3px;
    letter-spacing: 0.02em;
  }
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
  img {
    max-width: 100%;
    max-height: 150mm;
    display: block;
    margin: 10px auto;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  details > *:not(summary) { display: block !important; }
  details summary { list-style: none; }
  .img-insert-btn, .add-block-bar, [data-no-export] { display: none !important; }
  /* Diagrams that never arrived are stripped before export; this is a belt-and-braces guard. */
  [data-lf-pending] { display: none !important; }
  .lf-stream-active::after { display: none !important; }
  .proofread-correction { color: #1a1a1a !important; font-weight: inherit !important; }

  /* A manual page break: the on-screen label is editor chrome, the break is the payload.
     The mso-special-character rule is what makes Word honour it rather than draw an empty box. */
  .lf-page-break {
    page-break-before: always;
    break-before: page;
    mso-special-character: line-break;
    border: none !important;
    height: 0;
    margin: 0;
  }
  .lf-page-break > span { display: none !important; }

  /* ── Wrapped media ──
     A resized diagram carries its width and float as inline styles. Two things have to hold in
     print that do not matter on screen: a float must never escape the section it belongs to, and
     a wrapped block must not be split across a page. */
  [data-lf-wrap] {
    max-width: 100%;
    page-break-inside: avoid;
    break-inside: avoid;
  }
  [data-lf-wrap] img { width: 100%; height: auto; max-height: none; }
  /* Clearfix: without it a float at the end of a section overlaps the next heading. */
  [id^="section-"]::after {
    content: "";
    display: table;
    clear: both;
  }
  h1, h2 { clear: both; }

  /* ── Pagination ──
     A heading marooned at the foot of a page, a rubric row split down the middle, or a
     one-line orphan carried onto the next page are the three things that make an otherwise
     good export look unprofessional when a teacher prints thirty copies. */
  h1, h2, h3 {
    page-break-after: avoid;
    break-after: avoid-page;
    page-break-inside: avoid;
  }
  p, li, blockquote {
    orphans: 3;
    widows: 3;
  }
  tr, th, td { page-break-inside: avoid; break-inside: avoid; }
  thead { display: table-header-group; }
  tfoot { display: table-footer-group; }
  ul, ol { page-break-inside: auto; }
`;

/** Build complete export stylesheet: base + per-tool overrides */
const buildExportStyles = (currentToolId?: string, mode: 'print' | 'word' = 'print'): string => {
  let css = BASE_EXPORT_STYLES;
  // Add tool-specific print/export styles
  css += getToolExportStyles(currentToolId);
  // For Word export, add compatibility overrides
  if (mode === 'word') {
    css += getWordCompatStyles();
  }
  return css;
};

// ---- Toolbar button component (defined outside of render) ----
const ToolbarBtn = ({ onClick, active, title, children }: {
  onClick: () => void;
  active?: boolean;
  title: string;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    onMouseDown={(e) => { e.preventDefault(); onClick(); }}
    title={title}
    className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors ${
      active ? "bg-slate-200 dark:bg-slate-700 text-indigo-600" : "text-slate-600 dark:text-slate-400"
    }`}
  >
    {children}
  </button>
);

interface SlideItem {
  slideTitle?: string;
  bulletPoints?: string[];
  speakerNotes?: string;
  imageUrl?: string;
  image?: string;
  [key: string]: unknown;
}

// ---- The OutputRenderer Component ----
export default function OutputRenderer({ data, onRefineSection: _onRefineSection, autoFactCheck = false, toolId, inputs, generationId, isStreaming = false, userProfile }: {
  data: Record<string, unknown> | null | undefined;
  onRefineSection?: (prompt: string) => void;
  autoFactCheck?: boolean;
  toolId?: string;
  inputs?: Record<string, unknown> | null;
  generationId?: string | null;
  /** True while the document is still arriving from the model. */
  isStreaming?: boolean;
  /** The signed-in teacher's profile, read for the exported letterhead. */
  userProfile?: Record<string, unknown> | null;
}) {
  const [localData, setLocalData] = useState<Record<string, unknown> | null>(data || null);
  const [isStudentMode, setIsStudentMode] = useState(false);
  const [isSmartBoardMode, setIsSmartBoardMode] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const [showAddBlockMenu, setShowAddBlockMenu] = useState<string | null>(null);
  const [activeFormats, setActiveFormats] = useState<Record<string, boolean>>({});
  const [isExportingPptx, setIsExportingPptx] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingWord, setIsExportingWord] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // ---- Fact check ----
  interface FactFinding {
    claim: string;
    section?: string;
    verdict: string;
    severity: string;
    correction: string;
    explanation: string;
  }
  interface FactReport {
    overallVerdict: string;
    summary: string;
    findings: FactFinding[];
    rawAnalysis?: string;
    sources?: { uri: string; title: string }[];
  }
  const [factReport, setFactReport] = useState<FactReport | null>(null);
  const [isFactChecking, setIsFactChecking] = useState(false);
  const [factCheckError, setFactCheckError] = useState<string | null>(null);
  const [pptxTemplate, setPptxTemplate] = useState('professional');
  const [customColors, setCustomColors] = useState({ bg: '', title: '', text: '' });
  const [includeImages, setIncludeImages] = useState(true);
  const lastInjectedRef = useRef<string>("");
  const prevDataPropRef = useRef(data);
  // Prompts already requested for this document. The image effect re-runs on every localData
  // change (each completed image is a state update), and markdown/in-text targets carry no
  // `isGenerating` marker, so without this guard the same prompt is re-requested — and re-billed —
  // once per completed image.
  const requestedImagePromptsRef = useRef<Set<string>>(new Set());
  // Diagram render progress, surfaced in the toolbar so the teacher knows visuals are still
  // arriving rather than wondering why a card says "Generating".
  const [imageProgress, setImageProgress] = useState({ done: 0, total: 0 });
  // Size and text-wrap chosen per diagram or table. The document body is rebuilt from the data
  // whenever a diagram lands or a section is rewritten, so without replaying these the teacher's
  // layout would silently snap back to full width.
  const mediaLayoutsRef = useRef<Map<string, MediaLayout>>(new Map());

  // AI Diagram Modal State
  const [isAiImageModalOpen, setIsAiImageModalOpen] = useState(false);
  const [aiImagePrompt, setAiImagePrompt] = useState("");
  const [aiImageStyle, setAiImageStyle] = useState("clear educational textbook illustration and labeled infographic");
  const [isGeneratingAiImage, setIsGeneratingAiImage] = useState(false);

  // Floating Selection Toolbar State
  interface SelectionToolbarState {
    visible: boolean;
    x: number;
    y: number;
    text: string;
    range: Range | null;
  }
  const [selectionToolbar, setSelectionToolbar] = useState<SelectionToolbarState>({
    visible: false,
    x: 0,
    y: 0,
    text: '',
    range: null,
  });
  const [activeSelectionDropdown, setActiveSelectionDropdown] = useState<'font' | 'size' | 'color' | 'insert' | null>(null);
  const [isGeneratingSelectedTextImage, setIsGeneratingSelectedTextImage] = useState(false);
  const selectionToolbarRef = useRef<HTMLDivElement>(null);

  const handleSelectionChange = () => {
    if (typeof window === 'undefined') return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !contentRef.current) {
      if (selectionToolbar.visible && !activeSelectionDropdown) {
        setSelectionToolbar(prev => ({ ...prev, visible: false, range: null }));
      }
      return;
    }

    const text = sel.toString().trim();
    if (!text || text.length === 0) {
      setSelectionToolbar(prev => ({ ...prev, visible: false, range: null }));
      return;
    }

    const anchorNode = sel.anchorNode;
    if (!anchorNode || !contentRef.current.contains(anchorNode)) {
      setSelectionToolbar(prev => ({ ...prev, visible: false, range: null }));
      return;
    }

    try {
      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;

      const toolbarWidth = Math.min(520, window.innerWidth - 32);
      let left = rect.left + rect.width / 2;
      let top = rect.top - 62;

      if (left - toolbarWidth / 2 < 16) {
        left = toolbarWidth / 2 + 16;
      } else if (left + toolbarWidth / 2 > window.innerWidth - 16) {
        left = window.innerWidth - toolbarWidth / 2 - 16;
      }

      left = Math.max(16 + toolbarWidth / 2, Math.min(window.innerWidth - 16 - toolbarWidth / 2, left));

      if (top < 16) {
        top = rect.bottom + 12;
      }

      setSelectionToolbar({
        visible: true,
        x: left,
        y: top,
        text,
        range: range.cloneRange(),
      });
    } catch {
      // Ignored
    }
  };

  useEffect(() => {
    const handleDocSelection = () => {
      setTimeout(handleSelectionChange, 10);
    };

    document.addEventListener('selectionchange', handleDocSelection);
    return () => {
      document.removeEventListener('selectionchange', handleDocSelection);
    };
  }, [activeSelectionDropdown]);

  useEffect(() => {
    if (prevDataPropRef.current !== data) {
      prevDataPropRef.current = data;
      // A new document gets a clean slate; otherwise its diagrams would be skipped as
      // "already requested" by the previous document's dedupe keys.
      requestedImagePromptsRef.current = new Set();
      setImageProgress({ done: 0, total: 0 });
      setLocalData(data || null);
    }
  }, [data]);

  // ---- Illustrate the document (server-orchestrated) ----
  // The server reads the image prompts out of the document itself and streams each finished
  // diagram back, so prompt selection, deduplication and rate limiting all live in one place
  // instead of being driven from the browser. One pass runs per finished document.
  useEffect(() => {
    // Nothing is illustrated until the model has finished writing. While the document streams
    // in, its object identity changes on every repaint — starting a pass per repaint fired
    // dozens of overlapping illustration streams for one generation and billed every one of
    // them, because the shared vault has not stored a result yet when the next pass starts.
    if (isStreaming) return;

    // Deliberately the incoming `data`, never `localData`. Every delivered diagram patches
    // `localData`, so keying this effect on it made each arriving image tear down the very
    // stream that was still delivering the rest of them. `data` is the freshly generated
    // document, which is exactly what needs illustrating.
    const document = data;
    if (!document) return;

    const targets = findImageTargets(document);
    if (targets.length === 0) return;

    const outstanding = targets
      .map(t => t.prompt)
      .filter(prompt => !requestedImagePromptsRef.current.has(prompt));
    if (outstanding.length === 0) return;
    // Claimed up front so two passes can never request the same diagram concurrently — the
    // vault cannot dedupe them, because neither has stored a result yet when the other starts.
    outstanding.forEach(prompt => requestedImagePromptsRef.current.add(prompt));

    const controller = new AbortController();
    const delivered = new Set<string>();
    let cancelled = false;

    setImageProgress({ done: 0, total: targets.length });

    const applyPatch = (path: (string | number)[], url: string | null, prompt?: string) => {
      if (prompt) delivered.add(prompt);
      setLocalData((prev) => {
        if (!prev) return prev;
        return patchImageAtPath(prev, path, url, prompt) as Record<string, unknown>;
      });
      setImageProgress(prev => ({ done: prev.done + 1, total: prev.total }));
    };

    (async () => {
      try {
        const response = await apiFetch('/api/generate-document-images', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ document }),
          signal: controller.signal
        });
        if (!response.ok || !response.body) return;

        await consumeImageStream(response.body, (event: StreamEvent) => {
          if (cancelled) return;
          // The server dedupes and caps the target list, so its count is the authority — the
          // local scan can over-count prompts the server merged.
          if (event.t === 'imgplan') setImageProgress({ done: 0, total: event.total });
          else if (event.t === 'img') applyPatch(event.path, event.url, event.prompt);
          else if (event.t === 'imgfail') applyPatch(event.path, null, event.prompt);
        });
      } catch (err) {
        if (!cancelled) console.error('Document illustration failed:', err);
      } finally {
        if (!cancelled) setImageProgress(prev => ({ ...prev, done: prev.total }));
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      // Hand back anything this pass claimed but never delivered, so the next run can retry it.
      // Without this, an aborted pass swallowed its diagrams permanently: React's development
      // double-invoke runs the effect, aborts it, then runs it again — and the second run found
      // every prompt already marked as requested and did nothing at all.
      for (const prompt of outstanding) {
        if (!delivered.has(prompt)) requestedImagePromptsRef.current.delete(prompt);
      }
    };
  }, [data, isStreaming]);


  // ---- Inject HTML into contentEditable div when data changes (non-slides only) ----
  useEffect(() => {
    if (!localData || !contentRef.current) return;
    // Don't inject if this is a slides-based output
    const hasSlides = localData?.slides || localData?.Slides || localData?.presentationSlides ||
      Object.values(localData).find((val: unknown) => 
        Array.isArray(val) && val.length > 0 && typeof val[0] === 'object' && val[0] !== null && 
        ('slideTitle' in val[0] || 'bulletPoints' in val[0] || 'speakerNotes' in val[0])
      );
    if (hasSlides) return;

    const html = buildDocumentHTML(localData, toolId);
    // Only inject if the data actually changed (prevents wiping user edits)
    if (html && html !== lastInjectedRef.current) {
      applyProgressiveHTML(contentRef.current, html, isStreaming);
      lastInjectedRef.current = html;

      if (mediaLayoutsRef.current.size > 0) {
        contentRef.current
          .querySelectorAll<HTMLElement>('figure, table, img:not(figure img), [data-lf-block]')
          .forEach(el => {
            const layout = mediaLayoutsRef.current.get(mediaKey(el));
            if (layout) applyMediaLayout(el, layout);
          });
      }
    }
  }, [localData, toolId, isStreaming]);

  // ---- Fact check the generated document against grounded web sources ----
  const handleFactCheck = async () => {
    if (!localData || isFactChecking) return;
    setIsFactChecking(true);
    setFactCheckError(null);
    setFactReport(null);
    try {
      const res = await apiFetch("/api/fact-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ document: localData })
      });
      const result = await res.json();
      if (!res.ok) {
        setFactCheckError(result.error || "Fact check failed. Please try again.");
      } else {
        setFactReport(result as FactReport);
      }
    } catch (err) {
      console.error("Fact check error:", err);
      setFactCheckError("Could not reach the fact-check service.");
    } finally {
      setIsFactChecking(false);
    }
  };

  // Tools flagged `autoFactCheck` produce material students read verbatim, so the grounded
  // check runs once per document without waiting for the teacher to ask.
  const autoCheckedRef = useRef<Record<string, unknown> | null | undefined>(null);
  useEffect(() => {
    if (!autoFactCheck || !localData) return;
    if (autoCheckedRef.current === data) return;
    autoCheckedRef.current = data;
    void handleFactCheck();
    // handleFactCheck is stable for a given document; re-running on its identity would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFactCheck, data, localData]);

  if (!localData) return (
    <div className="flex flex-col items-center justify-center h-full text-slate-400">
      <p>Fill out the form and click Generate to see the magic happen.</p>
    </div>
  );

  // ---- Formatting commands ----
  const execCmd = (cmd: string, value: string | undefined = undefined) => {
    document.execCommand(cmd, false, value);
    contentRef.current?.focus();
    updateActiveFormats();
  };

  const updateActiveFormats = () => {
    setActiveFormats({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      underline: document.queryCommandState("underline"),
      strikeThrough: document.queryCommandState("strikeThrough"),
      justifyLeft: document.queryCommandState("justifyLeft"),
      justifyCenter: document.queryCommandState("justifyCenter"),
      justifyRight: document.queryCommandState("justifyRight"),
      justifyFull: document.queryCommandState("justifyFull"),
      insertUnorderedList: document.queryCommandState("insertUnorderedList"),
      insertOrderedList: document.queryCommandState("insertOrderedList"),
    });
  };

  const setBlockType = (tag: string) => {
    if (tag === "p") {
      document.execCommand("formatBlock", false, "<p>");
    } else if (tag.startsWith("h")) {
      document.execCommand("formatBlock", false, `<${tag}>`);
    } else if (tag === "blockquote") {
      document.execCommand("formatBlock", false, "<blockquote>");
    }
    contentRef.current?.focus();
  };

  // ---- Copy to clipboard ----
  const handleCopy = () => {
    if (contentRef.current) {
      const text = getExpandedInnerText(contentRef.current);
      navigator.clipboard.writeText(text);
      alert("Document text copied to clipboard!");
    }
  };

  // The tool's display name, for the subtitle line on exported documents. `formatKey(toolId)`
  // rendered the raw id ("Lesson-forge") on the front page of every export.
  const exportSubtitle = (toolId && getToolConfig(toolId)?.name) || undefined;
  const studentHidden = (toolId && getToolConfig(toolId)?.studentHidden) || [];

  // School name and crest for the exported letterhead. The page owns the profile, so it is
  // passed in rather than fetched again here.
  const branding = readBranding(userProfile);

  // ---- Retry a single failed diagram ----
  // A diagram that fails leaves a card with its prompt attached. The document body is injected
  // as raw HTML, so there is no React tree to hang a handler on; the click is caught here on the
  // container and matched by attribute.
  const handleRetryImage = async (button: HTMLButtonElement) => {
    const prompt = button.getAttribute('data-lf-retry-image');
    if (!prompt || button.disabled) return;

    const card = button.closest('[data-lf-pending]') as HTMLElement | null;
    const originalLabel = button.textContent;
    button.disabled = true;
    button.textContent = 'Generating…';

    try {
      const res = await apiFetch('/api/generate-slide-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          artStyle: 'clear educational textbook illustration, labeled scientific infographic, clean white background',
          // The first attempt failed, so the vault has nothing worth reusing for this prompt.
          forceNew: true
        })
      });
      const result = await res.json();
      if (!res.ok || !result.imageUrl) throw new Error(result.error || 'Image generation failed');

      if (card) {
        card.removeAttribute('data-lf-pending');
        card.outerHTML = buildVisualAidHTML({
          diagramTitle: card.querySelector('h4')?.textContent?.trim() || '',
          imagePrompt: prompt,
          imageUrl: String(result.imageUrl)
        });
        // The document changed outside React; keep the injection cache in step so the next data
        // update does not overwrite the recovered diagram.
        lastInjectedRef.current = contentRef.current?.innerHTML || '';
      }
    } catch (err) {
      console.error('Diagram retry failed:', err);
      button.disabled = false;
      button.textContent = originalLabel;
      alert(err instanceof Error ? err.message : 'Could not generate that diagram.');
    }
  };

  // ---- Print / Export to PDF ----
  const handlePrint = async () => {
    if (!contentRef.current || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      await exportToPdf({
        source: contentRef.current,
        title: extractCleanTitle(localData.title),
        subtitle: exportSubtitle,
        styles: buildExportStyles(toolId, 'print'),
        studentMode: isStudentMode,
        studentHidden,
        branding
      });
    } catch (err) {
      console.error('PDF export failed:', err);
      alert(err instanceof Error ? err.message : 'Could not open the print view.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  // ---- Export to Word (.doc) ----
  const handleExportWord = async () => {
    if (!contentRef.current || isExportingWord) return;
    setIsExportingWord(true);
    try {
      const { inlined, total } = await exportToWord({
        source: contentRef.current,
        title: extractCleanTitle(localData.title),
        subtitle: exportSubtitle,
        styles: buildExportStyles(toolId, 'word'),
        studentMode: isStudentMode,
        studentHidden,
        branding
      });
      // Say so rather than letting the teacher discover empty boxes after emailing the file.
      if (total > 0 && inlined < total) {
        alert(
          `Word file downloaded. ${total - inlined} of ${total} diagram(s) could not be embedded ` +
          `and will appear only while you are online.`
        );
      }
    } catch (err) {
      console.error('Word export failed:', err);
      alert(err instanceof Error ? err.message : 'Could not build the Word document.');
    } finally {
      setIsExportingWord(false);
    }
  };

  // ---- Export to TXT ----
  const handleExportTxt = () => {
    if (!contentRef.current) return;
    const text = getExpandedInnerText(contentRef.current);
    const cleanTitle = extractCleanTitle(localData.title);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${cleanTitle.replace(/[^a-zA-Z0-9_-]/g, "_")}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // ---- Save Document to History / Library ----
  const handleSaveDocument = async () => {
    setIsSaving(true);
    try {
      const editedHTML = contentRef.current?.innerHTML;
      const updatedOutput = {
        ...(localData || {}),
        rawHTML: editedHTML || '',
        lastModified: new Date().toISOString()
      };

      if (generationId) {
        try {
          await updateGeneration(generationId, { output: updatedOutput });
        } catch (e) {
          console.warn('Firestore update fallback:', e);
        }
      }

      try {
        const localList = JSON.parse(localStorage.getItem('lessonforge_local_generations') || '[]');
        const updatedList = localList.map((item: any) => {
          if (item.id === generationId || (item.toolId === toolId && item.output?.title === localData?.title)) {
            return { ...item, output: updatedOutput, lastModified: new Date().toISOString() };
          }
          return item;
        });
        localStorage.setItem('lessonforge_local_generations', JSON.stringify(updatedList));
      } catch {}

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      console.error('Error saving document:', err);
      alert('Failed to save document. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // ---- Interactive PPTX Generation ----
  const slidesArray = (
    localData?.slides ||
    localData?.Slides ||
    localData?.presentationSlides ||
    Object.values(localData).find((val: unknown) => 
      Array.isArray(val) && val.length > 0 && typeof val[0] === 'object' && val[0] !== null &&
      ('slideTitle' in val[0] || 'bulletPoints' in val[0] || 'speakerNotes' in val[0])
    )
  ) as SlideItem[] | undefined;

  const handleExportPptx = async () => {
    if (!slidesArray) return;
    setIsExportingPptx(true);
    try {
      const pptxgen = (await import("pptxgenjs")).default;
      const pptx = new pptxgen();
      pptx.layout = "LAYOUT_16x9";

      // pptxgenjs does not download anything when `addImage` is called — it queues the URL and
      // fetches it with XMLHttpRequest inside `writeFile()`. That fetch is CORS-gated, so a
      // remote diagram either vanished from the deck or threw late enough to fail the whole
      // export with a generic error. Resolving the bytes up front, through the same server-side
      // proxy the Word export uses, removes the browser from the equation entirely.
      const slideImageUrls = includeImages
        ? slidesArray
            .map(slide => String(slide.imageUrl || slide.image || ''))
            .filter(url => /^https?:\/\//i.test(url))
        : [];
      const slideImages = slideImageUrls.length ? await fetchInlineAssets(slideImageUrls) : {};
      let missingImages = 0;
      
      const cleanDocTitle = extractCleanTitle(localData.title);
      pptx.title = cleanDocTitle;
      
      const stripHtml = (html: unknown) => {
        if (typeof html !== 'string') return '';
        return html.replace(/<[^>]*>?/gm, '').replace(/\*\*/g, '').replace(/\*/g, '').replace(/&nbsp;/g, ' ').trim();
      };

      const titleFontSize = 24;
      let bgColor = 'FFFFFF';
      let titleColor = '1E293B';
      let textColor = '475569';

      if (pptxTemplate === 'colorful') {
        bgColor = 'F8FAFC'; titleColor = '4F46E5'; textColor = '334155';
      } else if (pptxTemplate === 'kids') {
        bgColor = 'FEF3C7'; titleColor = 'D97706'; textColor = '78350F';
      } else if (pptxTemplate === 'dark') {
        bgColor = '0F172A'; titleColor = '38BDF8'; textColor = '94A3B8';
      } else if (pptxTemplate === 'minimalist') {
        bgColor = 'FFFFFF'; titleColor = '000000'; textColor = '404040';
      } else if (pptxTemplate === 'creative') {
        bgColor = 'FAF5FF'; titleColor = '9333EA'; textColor = '581C87';
      } else if (pptxTemplate === 'modern-business') {
        bgColor = 'F0FDFA'; titleColor = '0F766E'; textColor = '134E4A';
      } else if (pptxTemplate === 'medical') {
        bgColor = 'F0F9FF'; titleColor = '0284C7'; textColor = '0C4A6E';
      } else if (pptxTemplate === 'corporate') {
        bgColor = '171717'; titleColor = 'EF4444'; textColor = 'F8FAFC';
      } else if (pptxTemplate === 'creative-agency') {
        bgColor = 'FDF4FF'; titleColor = 'D946EF'; textColor = '4A044E';
      }

      if (customColors.bg) bgColor = customColors.bg.replace('#', '');
      if (customColors.title) titleColor = customColors.title.replace('#', '');
      if (customColors.text) textColor = customColors.text.replace('#', '');

      for (const slideData of slidesArray) {
        const slide = pptx.addSlide();
        slide.background = { color: bgColor };

        // Background / decorative graphics
        if (pptxTemplate === 'colorful') {
          slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '100%', h: '2%', fill: { color: '4F46E5' } });
        } else if (pptxTemplate === 'kids') {
          slide.addShape(pptx.ShapeType.ellipse, { x: '-5%', y: '-10%', w: '25%', h: '40%', fill: { color: 'FDE68A' } });
        } else if (pptxTemplate === 'modern-business') {
          slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '20%', h: '100%', fill: { color: '0F766E' } });
          slide.addShape(pptx.ShapeType.rect, { x: '20%', y: 0, w: '2%', h: '100%', fill: { color: '14B8A6' } });
        } else if (pptxTemplate === 'medical') {
          slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '100%', h: '15%', fill: { color: '0284C7' } });
          slide.addShape(pptx.ShapeType.rect, { x: 0, y: '90%', w: '100%', h: '10%', fill: { color: '0C4A6E' } });
        } else if (pptxTemplate === 'corporate') {
          slide.addShape(pptx.ShapeType.rect, { x: '5%', y: '5%', w: '90%', h: '90%', fill: { color: '262626' } });
          slide.addShape(pptx.ShapeType.rect, { x: 0, y: '95%', w: '100%', h: '5%', fill: { color: 'EF4444' } });
        } else if (pptxTemplate === 'creative-agency') {
          slide.addShape(pptx.ShapeType.ellipse, { x: '-10%', y: '-10%', w: '40%', h: '60%', fill: { color: 'F0ABFC' } });
          slide.addShape(pptx.ShapeType.rect, { x: '85%', y: 0, w: '15%', h: '100%', fill: { color: 'D946EF' } });
        }

        // Add AI Image for slide if available
        const imgUrl = (slideData.imageUrl || slideData.image || '') as string;
        
        let textX: string | number = '10%';
        let textW: string | number = '80%';
        let titleY: string | number = '10%';
        let bodyY: string | number = '25%';
        let imgX: string | number = '65%';
        let imgY: string | number = '10%';
        let imgW: string | number = '30%';
        let imgH: string | number = '50%';
        
        if (pptxTemplate === 'creative') {
          imgX = '55%'; imgY = '10%'; imgW = '40%'; imgH = '80%';
          textX = '5%'; textW = '45%'; titleY = '15%'; bodyY = '30%';
        } else if (pptxTemplate === 'modern-business') {
          imgX = '65%'; imgY = '10%'; imgW = '30%'; imgH = '60%';
          textX = '30%'; textW = '30%'; titleY = '15%'; bodyY = '30%';
        } else if (pptxTemplate === 'medical') {
          imgX = '65%'; imgY = '30%'; imgW = '30%'; imgH = '50%';
          textX = '10%'; textW = '50%'; titleY = '30%'; bodyY = '45%';
        } else if (pptxTemplate === 'corporate') {
          imgX = '60%'; imgY = '20%'; imgW = '30%'; imgH = '60%';
          textX = '10%'; textW = '45%'; titleY = '20%'; bodyY = '35%';
        } else if (pptxTemplate === 'creative-agency') {
          imgX = '50%'; imgY = '20%'; imgW = '30%'; imgH = '60%';
          textX = '10%'; textW = '35%'; titleY = '15%'; bodyY = '30%';
        } else if (pptxTemplate === 'professional' || pptxTemplate === 'dark') {
          imgX = '65%'; imgY = '20%'; imgW = '30%'; imgH = '60%';
          textX = '10%'; textW = '50%'; titleY = '20%'; bodyY = '35%';
        } else {
          imgX = '65%'; imgY = '10%'; imgW = '30%'; imgH = '50%';
          textX = '10%'; textW = '50%'; titleY = '10%'; bodyY = '25%';
        }

        if (includeImages && imgUrl) {
          // `data` takes the bytes directly; only an already-inline image can use `path`
          // safely, because anything remote would be re-fetched at write time.
          const inline = slideImages[imgUrl] || (imgUrl.startsWith('data:') ? imgUrl : '');
          if (inline) {
            slide.addImage({
              data: inline,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              x: imgX as any, y: imgY as any, w: imgW as any, h: imgH as any,
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              sizing: { type: 'cover', w: imgW as any, h: imgH as any }
            });
          } else {
            // The slide keeps its layout rather than reflowing around a hole.
            missingImages++;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            slide.addShape(pptx.ShapeType.rect, { x: imgX as any, y: imgY as any, w: imgW as any, h: imgH as any, fill: { color: 'E2E8F0' } });
            slide.addText('Diagram unavailable', {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              x: imgX as any, y: imgY as any, w: imgW as any, h: imgH as any,
              color: '64748B', align: 'center', valign: 'middle', fontSize: 12
            });
          }
        }

        // Title
        if (slideData.slideTitle) {
          slide.addText(stripHtml(slideData.slideTitle), {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            x: textX as any, y: titleY as any, w: textW as any, h: '15%', 
            fontSize: titleFontSize, bold: true, color: titleColor, align: 'left', fontFace: 'Segoe UI',
            valign: 'middle', breakLine: true
          });
        }
        
        // Bullet points
        if (slideData.bulletPoints && Array.isArray(slideData.bulletPoints)) {
          slide.addText(slideData.bulletPoints.map(stripHtml).join('\n'), {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            x: textX as any, y: bodyY as any, w: textW as any, h: '60%',
            fontSize: 16, color: textColor, bullet: { code: '2022' }, align: 'left', valign: 'top', fontFace: 'Segoe UI',
            breakLine: true, lineSpacing: 24
          });
        }
        
        // Speaker notes
        if (slideData.speakerNotes) {
          slide.addNotes(stripHtml(slideData.speakerNotes));
        }
      }
      
      await pptx.writeFile({ fileName: cleanDocTitle + ".pptx" });
      if (missingImages > 0) {
        alert(
          `Deck downloaded. ${missingImages} diagram(s) could not be embedded and appear as ` +
          `placeholders — regenerate them in the document, then export again.`
        );
      }
    } catch (err) {
      console.error(err);
      alert("Error generating PowerPoint file. Please try again.");
    } finally {
      setIsExportingPptx(false);
    }
  };

  // ---- Insert blocks ----
  const handleInsertImage = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e: Event) => {
      const target = e.target as HTMLInputElement;
      const file = target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        document.execCommand("insertHTML", false,
          `<img src="${reader.result}" style="max-width:100%;display:block;margin:12px auto;border-radius:4px;" />`
        );
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  const handleInsertTable = () => {
    const tableHTML = `<table style="border-collapse:collapse;width:100%;margin:12px 0;">
      <tr><th style="border:1px solid #999;padding:6px 10px;background:#f0f0f0;">Header 1</th><th style="border:1px solid #999;padding:6px 10px;background:#f0f0f0;">Header 2</th><th style="border:1px solid #999;padding:6px 10px;background:#f0f0f0;">Header 3</th></tr>
      <tr><td style="border:1px solid #999;padding:6px 10px;">Cell 1</td><td style="border:1px solid #999;padding:6px 10px;">Cell 2</td><td style="border:1px solid #999;padding:6px 10px;">Cell 3</td></tr>
      <tr><td style="border:1px solid #999;padding:6px 10px;">Cell 4</td><td style="border:1px solid #999;padding:6px 10px;">Cell 5</td><td style="border:1px solid #999;padding:6px 10px;">Cell 6</td></tr>
    </table>`;
    document.execCommand("insertHTML", false, tableHTML);
    contentRef.current?.focus();
  };

  const handleInsertDivider = () => {
    document.execCommand("insertHTML", false, '<hr style="border:none;border-top:1px solid #ccc;margin:16px 0;"/>');
    contentRef.current?.focus();
  };

  // ---- Insert a manual page break ----
  // Worksheets almost always want the answer key — or each new exercise — to start on a fresh
  // sheet. On screen it renders as a labelled rule so the teacher can see where the page will
  // end; in print and in Word the rule disappears and only the break survives.
  const handleInsertPageBreak = () => {
    document.execCommand(
      "insertHTML",
      false,
      '<div class="lf-page-break" contenteditable="false" aria-label="Page break">' +
      '<span>Page break</span></div><p><br/></p>'
    );
    contentRef.current?.focus();
  };

  // ---- Insert HTML right after selected range while keeping selected text intact ----
  const insertHTMLAfterRange = (htmlContent: string) => {
    if (!selectionToolbar.range || !contentRef.current) {
      document.execCommand("insertHTML", false, htmlContent);
      return;
    }
    try {
      const range = selectionToolbar.range.cloneRange();
      range.collapse(false); // Move to end of selection to preserve text!
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = htmlContent;
      const frag = document.createDocumentFragment();
      let node: ChildNode | null;
      while ((node = tempDiv.firstChild)) {
        frag.appendChild(node);
      }
      range.insertNode(frag);
      contentRef.current.focus();
    } catch (e) {
      console.warn("Range insertion error:", e);
      document.execCommand("insertHTML", false, htmlContent);
    }
  };

  // ---- Generate AI Image from Selected Text (Keeping both text and image) ----
  const handleGenerateImageFromSelection = async () => {
    const textToIllustrate = selectionToolbar.text.trim();
    if (!textToIllustrate || !selectionToolbar.range) return;

    setIsGeneratingSelectedTextImage(true);
    const diagramId = `sel-diag-${Date.now()}`;

    // Insert placeholder diagram right after the selected text
    const placeholderHTML = `
      <div id="${diagramId}" style="margin:20px 0;background:#f0fdfa;padding:20px;border-radius:14px;border:2px dashed #0d9488;text-align:center;page-break-inside:avoid;">
        <div style="display:inline-flex;align-items:center;gap:8px;background:#0d9488;color:#ffffff;padding:6px 16px;border-radius:9999px;font-size:12px;font-weight:700;">
          <span style="font-size:14px;">🎨</span>
          <span>Generating Visual Diagram with Gemini AI...</span>
        </div>
        <p style="margin:10px 0 0 0;font-size:13px;color:#134e4a;font-style:italic;line-height:1.5;">"${escapeHTML(textToIllustrate.slice(0, 140))}${textToIllustrate.length > 140 ? '...' : ''}"</p>
      </div><p><br/></p>
    `;

    insertHTMLAfterRange(placeholderHTML);
    setSelectionToolbar(prev => ({ ...prev, visible: false }));
    setActiveSelectionDropdown(null);

    try {
      const res = await apiFetch('/api/generate-slide-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Detailed textbook educational illustration and labeled infographic diagram of: ${textToIllustrate}`,
          artStyle: 'clear educational textbook illustration, labeled scientific infographic, clean white background'
        })
      });

      if (res.ok) {
        const result = await res.json();
        if (result.imageUrl) {
          const targetEl = document.getElementById(diagramId);
          if (targetEl) {
            targetEl.outerHTML = `
              <div style="margin:22px 0;background:#ffffff;padding:18px;border-radius:14px;border:1.5px solid #e2e8f0;box-shadow:0 4px 16px rgba(0,0,0,0.05);page-break-inside:avoid;">
                <div style="text-align:center;margin-bottom:12px;">
                  <h4 style="font-size:15px;font-weight:700;color:#0f172a;margin:0 0 10px 0;">📊 Visual: ${escapeHTML(textToIllustrate.slice(0, 60))}${textToIllustrate.length > 60 ? '...' : ''}</h4>
                  <img src="${encodeURI(String(result.imageUrl))}" alt="${escapeHTML(textToIllustrate.slice(0, 80))}" style="max-width:100%;max-height:480px;border-radius:10px;margin:0 auto;display:block;box-shadow:0 4px 14px rgba(0,0,0,0.08);border:1px solid #cbd5e1;" />
                </div>
                <div style="font-size:13px;color:#334155;line-height:1.6;background:#f8fafc;padding:10px 14px;border-radius:8px;border-left:3px solid #0d9488;">
                  <strong style="color:#0f766e;">Key Concept:</strong> ${renderTextToHTML(textToIllustrate)}
                </div>
              </div><p><br/></p>
            `;
          }
        }
      } else {
        const targetEl = document.getElementById(diagramId);
        if (targetEl) {
          targetEl.outerHTML = `<div style="margin:12px 0;padding:10px;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;color:#991b1b;font-size:12px;">Image generation could not complete.</div>`;
        }
      }
    } catch (err) {
      console.error('Selection image generation error:', err);
    } finally {
      setIsGeneratingSelectedTextImage(false);
    }
  };

  const handleInsertTableFromSelection = () => {
    const tableHTML = `<table style="border-collapse:collapse;width:100%;margin:14px 0;page-break-inside:avoid;">
      <thead>
        <tr>
          <th style="border:1px solid #cbd5e1;padding:8px 12px;background:#0d9488;color:#fff;font-size:12px;font-weight:700;">Column 1</th>
          <th style="border:1px solid #cbd5e1;padding:8px 12px;background:#0d9488;color:#fff;font-size:12px;font-weight:700;">Column 2</th>
          <th style="border:1px solid #cbd5e1;padding:8px 12px;background:#0d9488;color:#fff;font-size:12px;font-weight:700;">Column 3</th>
        </tr>
      </thead>
      <tbody>
        <tr style="background:#ffffff;"><td style="border:1px solid #cbd5e1;padding:8px 12px;font-size:13px;color:#334155;">Data 1</td><td style="border:1px solid #cbd5e1;padding:8px 12px;font-size:13px;color:#334155;">Data 2</td><td style="border:1px solid #cbd5e1;padding:8px 12px;font-size:13px;color:#334155;">Data 3</td></tr>
        <tr style="background:#f8fafc;"><td style="border:1px solid #cbd5e1;padding:8px 12px;font-size:13px;color:#334155;">Data 4</td><td style="border:1px solid #cbd5e1;padding:8px 12px;font-size:13px;color:#334155;">Data 5</td><td style="border:1px solid #cbd5e1;padding:8px 12px;font-size:13px;color:#334155;">Data 6</td></tr>
      </tbody>
    </table><p><br/></p>`;
    insertHTMLAfterRange(tableHTML);
    setActiveSelectionDropdown(null);
  };

  const handleInsertChartFromSelection = () => {
    const chartHTML = `<div style="margin:16px 0;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:12px;padding:16px;page-break-inside:avoid;">
      <h4 style="margin:0 0 12px 0;font-size:13px;font-weight:700;color:#0f172a;text-transform:uppercase;letter-spacing:0.04em;">📊 Concept Breakdown Chart</h4>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <div><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:600;color:#334155;margin-bottom:3px;"><span>Phase A (Core Concepts)</span><span>85%</span></div><div style="height:8px;background:#e2e8f0;border-radius:4px;overflow:hidden;"><div style="width:85%;height:100%;background:#0d9488;border-radius:4px;"></div></div></div>
        <div><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:600;color:#334155;margin-bottom:3px;"><span>Phase B (Applied Practice)</span><span>65%</span></div><div style="height:8px;background:#e2e8f0;border-radius:4px;overflow:hidden;"><div style="width:65%;height:100%;background:#3b82f6;border-radius:4px;"></div></div></div>
        <div><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:600;color:#334155;margin-bottom:3px;"><span>Phase C (Mastery Assessment)</span><span>45%</span></div><div style="height:8px;background:#e2e8f0;border-radius:4px;overflow:hidden;"><div style="width:45%;height:100%;background:#8b5cf6;border-radius:4px;"></div></div></div>
      </div>
    </div><p><br/></p>`;
    insertHTMLAfterRange(chartHTML);
    setActiveSelectionDropdown(null);
  };

  // ---- Generate AI Visual Diagram via Modal ----
  const handleGenerateCustomVisual = async () => {
    if (!aiImagePrompt.trim()) return;
    setIsGeneratingAiImage(true);
    try {
      const res = await apiFetch('/api/generate-slide-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: aiImagePrompt.trim(),
          artStyle: aiImageStyle
        })
      });

      if (res.ok) {
        const result = await res.json();
        if (result.imageUrl) {
          const imgHtml = `
            <div style="margin:24px 0;text-align:center;background:#f8fafc;padding:20px;border-radius:14px;border:1px solid #e2e8f0;box-shadow:0 4px 16px rgba(0,0,0,0.04);page-break-inside:avoid;">
              <div style="display:inline-block;padding:4px 12px;background:#e0e7ff;color:#4338ca;border-radius:9999px;font-size:11px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:10px;">✨ Educational Visual & Diagram</div>
              <h4 style="font-size:16px;font-weight:700;color:#0f172a;margin:0 0 12px 0;">${escapeHTML(aiImagePrompt.trim())}</h4>
              <img src="${encodeURI(String(result.imageUrl))}" alt="${escapeHTML(aiImagePrompt.trim())}" style="max-width:100%;max-height:480px;border-radius:10px;margin:0 auto 12px auto;display:block;box-shadow:0 6px 20px rgba(0,0,0,0.08);border:1px solid #cbd5e1;" />
              <p style="font-size:13.5px;color:#475569;margin:0;line-height:1.6;font-style:italic;">Visual diagram generated with Gemini 3.1</p>
            </div>
          `;
          document.execCommand("insertHTML", false, imgHtml);
          contentRef.current?.focus();
          setIsAiImageModalOpen(false);
          setAiImagePrompt("");
        }
      } else {
        alert("Failed to generate image. Please try a different prompt.");
      }
    } catch (err) {
      console.error("AI image generation error:", err);
      alert("Error generating image.");
    } finally {
      setIsGeneratingAiImage(false);
    }
  };

  const cleanHeaderTitle = extractCleanTitle(localData.title);

  return (
    <div className={`h-full flex flex-col ${isSmartBoardMode ? 'lf-smartboard-mode' : ''}`}>

      {/* ═══ Top bar: document title + export actions ═══ */}
      <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center px-3 sm:px-4 py-2.5 sm:py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 gap-2 sm:gap-3 shrink-0">
        <div className="flex items-center justify-between sm:justify-start gap-3 min-w-0">
          <h3 className="font-semibold text-sm text-slate-700 dark:text-slate-300 truncate max-w-[200px] sm:max-w-xs md:max-w-sm" title={cleanHeaderTitle}>
            {cleanHeaderTitle}
          </h3>
          {toolId && <FeedbackButtons toolId={toolId} inputs={inputs} generationId={generationId} />}
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1 sm:pb-0 flex-nowrap sm:flex-wrap">
          {/* Smart Board / Interactive Whiteboard Mode Toggle */}
          <Button
            variant={isSmartBoardMode ? "default" : "outline"}
            size="sm"
            onClick={() => setIsSmartBoardMode(!isSmartBoardMode)}
            className={`text-xs h-8 font-bold shrink-0 transition-all ${
              isSmartBoardMode
                ? "bg-purple-600 text-white hover:bg-purple-700 shadow-md ring-2 ring-purple-400/40"
                : "text-purple-700 border-purple-200 hover:bg-purple-50 dark:border-purple-800 dark:text-purple-300"
            }`}
            title="Smart Board / Classroom Display Mode: Enlarges text and maximizes layout width for interactive whiteboards"
          >
            <Tv className="w-3.5 h-3.5 mr-1.5" />
            {isSmartBoardMode ? "Smart Board: ON" : "Smart Board"}
          </Button>

          {/* Save Document Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleSaveDocument}
            disabled={isSaving}
            className={`text-xs h-8 font-bold transition-all shadow-2xs ${
              saveSuccess
                ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700"
                : "bg-teal-50 text-[var(--lf-primary)] border-teal-200 hover:bg-teal-100 hover:border-teal-300 dark:bg-teal-950/50 dark:border-teal-800 dark:text-teal-300"
            }`}
            title="Save document changes to history and your library"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
            ) : saveSuccess ? (
              <Check className="w-3.5 h-3.5 mr-1.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Save className="w-3.5 h-3.5 mr-1.5 text-teal-600 dark:text-teal-400" />
            )}
            {isSaving ? "Saving..." : saveSuccess ? "Saved!" : "Save"}
          </Button>

          {/* AI Diagram Generator Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setAiImagePrompt(cleanHeaderTitle !== 'Generated Document' ? `Educational infographic diagram of ${cleanHeaderTitle} with clear labeled steps on a clean background` : '');
              setIsAiImageModalOpen(true);
            }}
            className="text-xs h-8 text-indigo-600 border-indigo-200 hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-400 font-semibold"
            title="Generate custom visual diagram with Gemini 3.1"
          >
            <Sparkles className="w-3.5 h-3.5 mr-1.5 text-indigo-600" />
            AI Diagram / Visual
          </Button>

          <Button
            variant={isStudentMode ? "default" : "outline"}
            size="sm"
            onClick={() => setIsStudentMode(!isStudentMode)}
            className={`text-xs h-8 ${isStudentMode ? "bg-emerald-600 text-white hover:bg-emerald-700 font-semibold" : "text-slate-600 border-slate-200 hover:bg-slate-50"}`}
            title="Hide Answer Keys for Student Handout Printing"
          >
            <EyeOff className="w-3.5 h-3.5 mr-1.5" />
            {isStudentMode ? "Student Mode (Active)" : "Student Mode"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleFactCheck}
            disabled={isFactChecking}
            className="text-xs h-8 text-amber-700 border-amber-300 hover:bg-amber-50 no-print"
            title="Verify the factual claims in this document against live web sources"
          >
            {isFactChecking
              ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
              : <ShieldCheck className="w-3.5 h-3.5 mr-1.5" />}
            {isFactChecking ? "Checking..." : "Fact Check"}
          </Button>
          {imageProgress.total > 0 && imageProgress.done < imageProgress.total && (
            <span
              className="no-print inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 text-[11px] font-bold text-teal-700 dark:text-teal-300 tabular-nums"
              title="Diagrams are still rendering. Exports wait for them automatically."
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              {imageProgress.done}/{imageProgress.total} diagrams
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            disabled={isExportingPdf}
            className="text-xs h-8 text-rose-600 border-rose-200 hover:bg-rose-50 no-print"
            title="Open the print dialog once every diagram has loaded"
          >
            {isExportingPdf
              ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
              : <Printer className="w-3.5 h-3.5 mr-1.5" />}
            {isExportingPdf ? "Preparing..." : "PDF"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportWord}
            disabled={isExportingWord}
            className="text-xs h-8 text-blue-600 border-blue-200 hover:bg-blue-50 no-print"
            title="Download a Word document with the diagrams embedded"
          >
            {isExportingWord
              ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
              : <Download className="w-3.5 h-3.5 mr-1.5" />}
            {isExportingWord ? "Building..." : "Word"}
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportTxt} className="text-xs h-8 text-emerald-600 border-emerald-200 hover:bg-emerald-50">
            <FileText className="w-3.5 h-3.5 mr-1.5" /> TXT
          </Button>
          {slidesArray && (
            <div className="flex items-center shadow-sm rounded-md">
              <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 mr-3 cursor-pointer">
                <input type="checkbox" checked={includeImages} onChange={(e) => setIncludeImages(e.target.checked)} className="rounded border-slate-300" />
                Include AI Images
              </label>
              <select
                value={pptxTemplate}
                onChange={(e) => {
                  setPptxTemplate(e.target.value);
                  setCustomColors({ bg: '', title: '', text: '' });
                }}
                disabled={isExportingPptx}
                className="text-xs h-8 pl-2 pr-6 rounded-l-md border border-orange-200 bg-orange-50 text-orange-800 focus:outline-none appearance-none disabled:opacity-50"
                style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'currentColor\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'%3E%3C/polyline%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 6px center' }}
              >
                <option value="professional">Professional</option>
                <option value="colorful">Colorful</option>
                <option value="kids">Kids Friendly</option>
                <option value="dark">Dark Mode</option>
                <option value="minimalist">Minimalist</option>
                <option value="creative">Creative</option>
                <option value="modern-business">Modern Business (Teal)</option>
                <option value="medical">Medical / Health (Cyan)</option>
                <option value="corporate">Corporate (Dark/Red)</option>
                <option value="creative-agency">Creative Agency (Pink)</option>
              </select>
              <Button 
                variant="outline" 
                size="sm" 
                disabled={isExportingPptx}
                onClick={handleExportPptx} 
                className="text-xs h-8 text-orange-600 border-orange-200 border-l-0 rounded-l-none hover:bg-orange-100 font-semibold bg-orange-50/50 disabled:opacity-50"
              >
                {isExportingPptx ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Download className="w-3.5 h-3.5 mr-1.5" />}
                {isExportingPptx ? "Exporting..." : "PPTX"}
              </Button>
            </div>
          )}
          <Button variant="outline" size="sm" onClick={handleCopy} className="text-xs h-8 text-slate-600 border-slate-200">
            <Copy className="w-3.5 h-3.5 mr-1.5" /> Copy
          </Button>
        </div>
      </div>

      {/* ═══ Fact Check Report ═══ */}
      {(factCheckError || factReport) && (
        <div className="no-print border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 shrink-0 max-h-80 overflow-y-auto">
          {factCheckError ? (
            <div className="flex items-start gap-2 text-sm text-rose-700 dark:text-rose-400">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{factCheckError}</span>
              <button onClick={() => setFactCheckError(null)} className="ml-auto text-slate-400 hover:text-slate-600" aria-label="Dismiss">
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : factReport ? (
            <>
              <div className="flex items-start gap-2 mb-3">
                {factReport.findings?.length ? (
                  <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0 text-amber-500" />
                ) : (
                  <CheckCircle2 className="w-5 h-5 mt-0.5 shrink-0 text-emerald-500" />
                )}
                <div className="min-w-0">
                  <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {factReport.findings?.length
                      ? `${factReport.findings.length} item${factReport.findings.length === 1 ? "" : "s"} to review`
                      : "No factual issues found"}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{factReport.summary}</p>
                </div>
                <button onClick={() => setFactReport(null)} className="ml-auto text-slate-400 hover:text-slate-600 shrink-0" aria-label="Dismiss">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ul className="space-y-2">
                {factReport.findings?.map((finding, i) => (
                  <li
                    key={i}
                    className={`rounded-lg border p-3 text-xs ${
                      finding.severity === "high"
                        ? "border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/30"
                        : finding.severity === "medium"
                        ? "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30"
                        : "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      <span className="uppercase tracking-wide font-bold text-[10px] text-slate-500 dark:text-slate-400">
                        {finding.verdict}
                      </span>
                      {finding.section && (
                        <span className="text-[10px] text-slate-400">· {finding.section}</span>
                      )}
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 line-through decoration-rose-400/60">{finding.claim}</p>
                    <p className="text-slate-900 dark:text-slate-100 font-medium mt-1">{finding.correction}</p>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">{finding.explanation}</p>
                  </li>
                ))}
              </ul>

              {factReport.rawAnalysis && (
                <p className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-wrap mt-2">{factReport.rawAnalysis}</p>
              )}

              {factReport.sources && factReport.sources.length > 0 && (
                <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-[10px] uppercase tracking-wide font-bold text-slate-400 mb-1">Sources consulted</p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    {factReport.sources.map((source) => (
                      <a
                        key={source.uri}
                        href={source.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-teal-700 dark:text-teal-400 hover:underline inline-flex items-center gap-1 max-w-xs truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{source.title}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      )}

      {/* ═══ Formatting Toolbar ═══ */}
      <div className="flex items-center gap-0.5 px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 overflow-x-auto shrink-0" onMouseDown={(e) => e.preventDefault()}>

        {/* Block type selector */}
        <select
          className="text-xs h-7 px-2 pr-6 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 mr-1 cursor-pointer"
          onMouseDown={(e) => e.stopPropagation()}
          onChange={(e) => { setBlockType(e.target.value); e.target.value = ""; }}
          defaultValue=""
        >
          <option value="" disabled>¶ Paragraph</option>
          <option value="p">Normal Text</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
          <option value="blockquote">Quote</option>
        </select>

        <div className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        {/* Text formatting */}
        <ToolbarBtn onClick={() => execCmd("bold")} active={activeFormats.bold} title="Bold">
          <Bold className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("italic")} active={activeFormats.italic} title="Italic">
          <Italic className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("underline")} active={activeFormats.underline} title="Underline">
          <Underline className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("strikeThrough")} active={activeFormats.strikeThrough} title="Strikethrough">
          <Strikethrough className="w-4 h-4" />
        </ToolbarBtn>

        <div className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        {/* Text color */}
        <div className="relative">
          <label title="Text Color" onMouseDown={(e) => e.stopPropagation()} className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer flex items-center text-slate-600 dark:text-slate-400">
            <span className="text-sm font-bold mr-0.5">A</span>
            <ChevronDown className="w-3 h-3" />
            <input
              type="color"
              className="absolute opacity-0 w-0 h-0"
              onChange={(e) => execCmd("foreColor", e.target.value)}
            />
          </label>
        </div>

        <div className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        {/* Alignment */}
        <ToolbarBtn onClick={() => execCmd("justifyLeft")} active={activeFormats.justifyLeft} title="Align Left">
          <AlignLeft className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("justifyCenter")} active={activeFormats.justifyCenter} title="Align Center">
          <AlignCenter className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("justifyRight")} active={activeFormats.justifyRight} title="Align Right">
          <AlignRight className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("justifyFull")} active={activeFormats.justifyFull} title="Justify">
          <AlignJustify className="w-4 h-4" />
        </ToolbarBtn>

        <div className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        {/* Lists */}
        <ToolbarBtn onClick={() => execCmd("insertUnorderedList")} active={activeFormats.insertUnorderedList} title="Bullet List">
          <List className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("insertOrderedList")} active={activeFormats.insertOrderedList} title="Numbered List">
          <ListOrdered className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("indent")} title="Indent">
          <span className="text-xs font-mono">→</span>
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("outdent")} title="Outdent">
          <span className="text-xs font-mono">←</span>
        </ToolbarBtn>

        <div className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        {/* Add block dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowAddBlockMenu(showAddBlockMenu ? null : "toolbar")}
            className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950 border border-indigo-200 dark:border-indigo-800"
          >
            <Plus className="w-3.5 h-3.5" /> Add Block
          </button>
          {showAddBlockMenu === "toolbar" && (
            <div className="fixed mt-1 w-56 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl py-1" style={{ zIndex: 9999 }}>
              <button type="button" onClick={() => {
                setAiImagePrompt(cleanHeaderTitle !== 'Generated Document' ? `Educational visual diagram of ${cleanHeaderTitle}` : '');
                setIsAiImageModalOpen(true);
                setShowAddBlockMenu(null);
              }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950 font-medium">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <div className="text-left"><div className="font-semibold">AI Visual Diagram</div><div className="text-xs text-indigo-400">Generate with Gemini 3.1</div></div>
              </button>
              <button type="button" onClick={() => { handleInsertImage(); setShowAddBlockMenu(null); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                <ImagePlus className="w-4 h-4 text-indigo-500" />
                <div className="text-left"><div className="font-medium">Upload Image</div><div className="text-xs text-slate-400">Embed local picture</div></div>
              </button>
              <button type="button" onClick={() => { handleInsertTable(); setShowAddBlockMenu(null); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                <Table className="w-4 h-4 text-indigo-500" />
                <div className="text-left"><div className="font-medium">Table</div><div className="text-xs text-slate-400">Table with editable cells</div></div>
              </button>
              <button type="button" onClick={() => { handleInsertDivider(); setShowAddBlockMenu(null); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                <Minus className="w-4 h-4 text-indigo-500" />
                <div className="text-left"><div className="font-medium">Divider</div><div className="text-xs text-slate-400">Horizontal separator line</div></div>
              </button>
              <button type="button" onClick={() => { handleInsertPageBreak(); setShowAddBlockMenu(null); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                <Scissors className="w-4 h-4 text-indigo-500" />
                <div className="text-left"><div className="font-medium">Page Break</div><div className="text-xs text-slate-400">Start the next part on a new page</div></div>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ═══ Editable Document Content ═══
           The document renders as white paper on a dark "desk" rather than inverting with the
           theme. The renderers bake print colours straight into the HTML they emit (13 near-black
           text rules, 9 light background rules), so a dark surface underneath left whole sections
           black-on-black. A white sheet fixes that and makes the editor a true preview of the
           PDF, which is what this document eventually becomes. */}
      <div
        className={`relative flex-1 overflow-y-auto ${
          slidesArray
            ? 'bg-slate-50 dark:bg-slate-900 px-12 py-10'
            : 'bg-slate-100 dark:bg-slate-950 px-4 py-6 md:px-8 md:py-8'
        }`}
      >
      {!slidesArray && <DocumentOutline documentRef={contentRef} revision={localData} />}
      {!slidesArray && (
        <MediaLayoutEditor
          documentRef={contentRef}
          disabled={isStreaming}
          onLayoutChange={(key, layout) => {
            mediaLayoutsRef.current.set(key, layout);
            // The body changed outside React; keep the injection cache in step so the next data
            // update does not treat this as stale and rebuild over it.
            lastInjectedRef.current = contentRef.current?.innerHTML || lastInjectedRef.current;
          }}
        />
      )}
      {!slidesArray && (
        <SectionRefiner
          documentRef={contentRef}
          toolId={toolId}
          documentTitle={cleanHeaderTitle}
          data={localData}
          disabled={isStreaming}
          board={(inputs?.board as string) ?? (userProfile?.board as string) ?? null}
          inputs={inputs}
          onSectionUpdated={(sectionKey, value) => {
            setLocalData(prev => (prev ? { ...prev, [sectionKey]: value } : prev));
          }}
        />
      )}
      <div
        id="document-content"
        ref={contentRef}
        className={`outline-none relative ${
          slidesArray
            ? ''
            : `lf-paper relative mx-auto w-full ${
                isSmartBoardMode
                  ? 'max-w-5xl lg:max-w-6xl px-6 py-8 md:px-14 md:py-12'
                  : 'max-w-[210mm] px-3.5 py-6 sm:px-8 sm:py-10 md:px-14 md:py-14'
              } bg-white text-slate-800 rounded-xl sm:rounded-2xl shadow-[0_1px_3px_rgba(0,0,0,0.08),0_12px_32px_-8px_rgba(0,0,0,0.18)] ring-1 ring-slate-900/5 transition-all duration-300`
        }`}
        contentEditable={!slidesArray}
        suppressContentEditableWarning={true}
        role={slidesArray ? undefined : 'article'}
        aria-label={slidesArray ? undefined : `${cleanHeaderTitle} — editable document`}
        onKeyUp={updateActiveFormats}
        onMouseUp={updateActiveFormats}
        onClick={(e) => {
          const retry = (e.target as HTMLElement).closest?.('[data-lf-retry-image]');
          if (retry) {
            e.preventDefault();
            void handleRetryImage(retry as HTMLButtonElement);
            return;
          }
          setShowAddBlockMenu(null);
        }}
        style={{ fontFamily: "'Segoe UI', Calibri, Arial, sans-serif", fontSize: "11pt", lineHeight: "1.7" }}
      >
        {slidesArray ? (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="grid grid-cols-1 gap-6">
              {slidesArray.map((slide: SlideItem, index: number) => {
                const handleUpdateSlide = (field: string, val: unknown) => {
                  const updatedSlides = [...slidesArray];
                  updatedSlides[index] = { ...updatedSlides[index], [field]: val };
                  const updatedData: Record<string, unknown> = { ...localData };
                  if (localData.slides) updatedData.slides = updatedSlides;
                  else if (localData.Slides) updatedData.Slides = updatedSlides;
                  else if (localData.presentationSlides) updatedData.presentationSlides = updatedSlides;
                  else {
                    const arrayKey = Object.keys(localData).find(k => Array.isArray(localData[k]) && (localData[k] as unknown[]).length > 0 && typeof (localData[k] as unknown[])[0] === 'object');
                    if (arrayKey) updatedData[arrayKey] = updatedSlides;
                  }
                  setLocalData(updatedData);
                };

                const handleDeleteSlide = () => {
                  const updatedSlides = slidesArray.filter((_, i) => i !== index);
                  const updatedData: Record<string, unknown> = { ...localData };
                  if (localData.slides) updatedData.slides = updatedSlides;
                  else if (localData.Slides) updatedData.Slides = updatedSlides;
                  else if (localData.presentationSlides) updatedData.presentationSlides = updatedSlides;
                  else {
                    const arrayKey = Object.keys(localData).find(k => Array.isArray(localData[k]) && (localData[k] as unknown[]).length > 0 && typeof (localData[k] as unknown[])[0] === 'object');
                    if (arrayKey) updatedData[arrayKey] = updatedSlides;
                  }
                  setLocalData(updatedData);
                };

                return (
                  <div key={index} className="bg-white dark:bg-slate-800 rounded-xl shadow-md border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col md:flex-row">
                    {/* Visual Slide Representation */}
                    <div className="w-full md:w-1/2 aspect-video bg-slate-900 border-r border-slate-200 dark:border-slate-700 relative p-6 flex flex-col justify-between" style={{
                      backgroundColor: customColors.bg || (pptxTemplate === 'dark' ? '#0F172A' : (pptxTemplate === 'colorful' ? '#F8FAFC' : (pptxTemplate === 'kids' ? '#FEF3C7' : '#FFFFFF'))),
                      color: customColors.text || (pptxTemplate === 'dark' ? '#94A3B8' : (pptxTemplate === 'kids' ? '#78350F' : '#475569'))
                    }}>
                      <div className="flex justify-between items-start gap-4">
                        <input 
                          type="text" 
                          value={slide.slideTitle || ''} 
                          onChange={(e) => handleUpdateSlide('slideTitle', e.target.value)}
                          placeholder="Slide Title"
                          className="w-full bg-transparent text-lg font-bold border-none outline-none focus:ring-1 ring-indigo-500 rounded p-1"
                          style={{ color: customColors.title || (pptxTemplate === 'colorful' ? '#4F46E5' : (pptxTemplate === 'kids' ? '#D97706' : (pptxTemplate === 'dark' ? '#38BDF8' : '#1E293B'))) }}
                        />
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0 font-medium">#{index + 1}</span>
                      </div>

                      <div className="my-auto space-y-2 overflow-y-auto max-h-36 pr-1">
                        {slide.bulletPoints?.map((bp: string, bpIdx: number) => (
                          <div key={bpIdx} className="flex items-start gap-2 group">
                            <span className="text-indigo-500 font-bold leading-none select-none">•</span>
                            <textarea
                              rows={1}
                              value={bp}
                              onChange={(e) => {
                                const newBullets = [...(slide.bulletPoints || [])];
                                newBullets[bpIdx] = e.target.value;
                                handleUpdateSlide('bulletPoints', newBullets);
                              }}
                              className="w-full bg-transparent resize-none border-none outline-none focus:ring-1 ring-indigo-500 rounded p-0.5 text-xs text-inherit"
                            />
                            <button 
                              onClick={() => {
                                const newBullets = (slide.bulletPoints || []).filter((_, i) => i !== bpIdx);
                                handleUpdateSlide('bulletPoints', newBullets);
                              }}
                              className="opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 p-0.5"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                        <button
                          onClick={() => {
                            const newBullets = [...(slide.bulletPoints || []), "New bullet point"];
                            handleUpdateSlide('bulletPoints', newBullets);
                          }}
                          className="text-[10px] text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 font-medium flex items-center gap-1 mt-1"
                        >
                          <Plus className="w-3 h-3" /> Add bullet
                        </button>
                      </div>

                      <div className="flex justify-between items-center text-[10px] opacity-70 border-t border-slate-200 dark:border-slate-700/50 pt-2 mt-2">
                        <span>LessonForge Slides</span>
                        <span>{cleanHeaderTitle}</span>
                      </div>
                    </div>

                    {/* Editor Panel & Speaker Notes */}
                    <div className="w-full md:w-1/2 p-4 flex flex-col justify-between bg-white dark:bg-slate-800">
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Speaker Notes & Meta</span>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={handleDeleteSlide}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 h-7 text-xs px-2"
                        >
                          <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete Slide
                        </Button>
                      </div>
                      <textarea 
                        value={slide.speakerNotes || ''}
                        onChange={(e) => handleUpdateSlide('speakerNotes', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-900 rounded resize-none border-none outline-none focus:ring-1 ring-indigo-500 p-3 text-sm text-slate-700 dark:text-slate-300 h-24"
                        placeholder="Write your speaker notes here..."
                      />
                    </div>
                  </div>
                );
              })}
              
              <Button 
                variant="outline" 
                className="w-full h-14 border-dashed border-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20"
                onClick={() => {
                  const newSlides = [...slidesArray, { slideTitle: "New Slide", bulletPoints: ["New Point"], speakerNotes: "" }];
                  const updatedData: Record<string, unknown> = { ...localData };
                  if (localData.slides) updatedData.slides = newSlides;
                  else if (localData.Slides) updatedData.Slides = newSlides;
                  else if (localData.presentationSlides) updatedData.presentationSlides = newSlides;
                  else {
                    const arrayKey = Object.keys(localData).find(k => Array.isArray(localData[k]) && (localData[k] as unknown[]).length > 0 && typeof (localData[k] as unknown[])[0] === 'object');
                    if (arrayKey) updatedData[arrayKey] = newSlides;
                  }
                  setLocalData(updatedData);
                }}
              >
                <Plus className="w-5 h-5 mr-2" /> Add New Slide
              </Button>
            </div>
          </div>
        ) : (
          null /* Content is injected via ref in useEffect — see buildDocumentHTML */
        )}
      </div>
      </div>

      {/* ═══ AI Diagram / Visual Generator Modal ═══ */}
      {isAiImageModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-9999 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center text-indigo-600">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-200 text-base">Generate AI Educational Diagram</h3>
                  <p className="text-xs text-slate-500">Powered by Gemini 3.1 Flash Image Engine</p>
                </div>
              </div>
              <button 
                onClick={() => !isGeneratingAiImage && setIsAiImageModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Visual Diagram / Illustration Prompt:
                </label>
                <textarea
                  value={aiImagePrompt}
                  onChange={(e) => setAiImagePrompt(e.target.value)}
                  placeholder="e.g. Detailed cross-section diagram of a roller coaster with kinetic energy, potential energy, and acceleration vectors on clean white background..."
                  rows={4}
                  className="w-full text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-200"
                  disabled={isGeneratingAiImage}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Visual Style:
                </label>
                <select
                  value={aiImageStyle}
                  onChange={(e) => setAiImageStyle(e.target.value)}
                  className="w-full appearance-none cursor-pointer text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-3 pr-9 py-2.5 outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-200 disabled:cursor-not-allowed"
                  style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2394a3b8\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'%3E%3C/polyline%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}
                  disabled={isGeneratingAiImage}
                >
                  <option value="clear educational textbook illustration and labeled infographic">Textbook Scientific Infographic (Clean White Background)</option>
                  <option value="classroom anchor chart with clear educational diagrams">Classroom Anchor Chart & Concept Map</option>
                  <option value="realistic 3D educational model on neutral background">Realistic 3D Educational Concept Model</option>
                  <option value="friendly colorful illustrated cartoon style for elementary students">Elementary Friendly Illustrated Diagram</option>
                  <option value="minimalist clean technical engineering diagram">Minimalist Technical Blueprint Diagram</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsAiImageModalOpen(false)}
                  disabled={isGeneratingAiImage}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button 
                  size="sm" 
                  onClick={handleGenerateCustomVisual}
                  disabled={isGeneratingAiImage || !aiImagePrompt.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold gap-1.5"
                >
                  {isGeneratingAiImage ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Rendering HD Visual with Gemini 3.1...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      Generate & Insert Diagram
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ Floating Selection Toolbar (MS Word Style + AI Image Generator) ═══ */}
      {selectionToolbar.visible && (
        <div
          ref={selectionToolbarRef}
          className="fixed z-50 flex items-center gap-1 bg-slate-900/95 dark:bg-slate-800/95 backdrop-blur-md text-white border border-slate-700/80 shadow-2xl rounded-2xl p-1.5 animate-in fade-in zoom-in-95 duration-150 select-none"
          style={{
            left: `${selectionToolbar.x}px`,
            top: `${selectionToolbar.y}px`,
            transform: 'translateX(-50%)',
          }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {/* Font Family Dropdown */}
          <div className="relative">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setActiveSelectionDropdown(activeSelectionDropdown === 'font' ? null : 'font')}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg hover:bg-slate-800 dark:hover:bg-slate-700 text-slate-200 transition-colors"
              title="Font Style"
            >
              <Type className="w-3.5 h-3.5 text-teal-400" />
              <span>Font</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>
            {activeSelectionDropdown === 'font' && (
              <div className="absolute top-full mt-1.5 left-0 w-36 bg-slate-900 border border-slate-700 rounded-xl shadow-xl py-1 z-50">
                {[
                  { label: 'Sans-Serif', font: 'Segoe UI, Arial, sans-serif' },
                  { label: 'Serif (Georgia)', font: "Georgia, 'Times New Roman', serif" },
                  { label: 'Monospace', font: 'Consolas, monospace' },
                  { label: 'Comic Sans', font: "'Comic Sans MS', cursive" },
                  { label: 'Trebuchet', font: "'Trebuchet MS', sans-serif" },
                ].map((f) => (
                  <button
                    key={f.label}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      document.execCommand('fontName', false, f.font);
                      setActiveSelectionDropdown(null);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-800 text-slate-200 hover:text-white"
                    style={{ fontFamily: f.font }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Font Size / Heading Dropdown */}
          <div className="relative">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setActiveSelectionDropdown(activeSelectionDropdown === 'size' ? null : 'size')}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg hover:bg-slate-800 dark:hover:bg-slate-700 text-slate-200 transition-colors"
              title="Heading & Size"
            >
              <span>Size</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>
            {activeSelectionDropdown === 'size' && (
              <div className="absolute top-full mt-1.5 left-0 w-36 bg-slate-900 border border-slate-700 rounded-xl shadow-xl py-1 z-50">
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { document.execCommand('formatBlock', false, '<h1>'); setActiveSelectionDropdown(null); }} className="w-full text-left px-3 py-1.5 text-sm font-bold hover:bg-slate-800 text-slate-100">Heading 1</button>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { document.execCommand('formatBlock', false, '<h2>'); setActiveSelectionDropdown(null); }} className="w-full text-left px-3 py-1.5 text-xs font-bold hover:bg-slate-800 text-slate-200">Heading 2</button>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { document.execCommand('formatBlock', false, '<h3>'); setActiveSelectionDropdown(null); }} className="w-full text-left px-3 py-1.5 text-xs font-semibold hover:bg-slate-800 text-slate-300">Heading 3</button>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { document.execCommand('formatBlock', false, '<p>'); setActiveSelectionDropdown(null); }} className="w-full text-left px-3 py-1.5 text-xs hover:bg-slate-800 text-slate-300">Normal (Paragraph)</button>
              </div>
            )}
          </div>

          <div className="w-px h-4 bg-slate-700 mx-0.5" />

          {/* Basic Format Buttons */}
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execCmd('bold')} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-200 hover:text-white transition-colors" title="Bold"><Bold className="w-3.5 h-3.5" /></button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execCmd('italic')} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-200 hover:text-white transition-colors" title="Italic"><Italic className="w-3.5 h-3.5" /></button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execCmd('underline')} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-200 hover:text-white transition-colors" title="Underline"><Underline className="w-3.5 h-3.5" /></button>
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => execCmd('strikeThrough')} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-200 hover:text-white transition-colors" title="Strikethrough"><Strikethrough className="w-3.5 h-3.5" /></button>

          {/* Text Color Dropdown */}
          <div className="relative">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setActiveSelectionDropdown(activeSelectionDropdown === 'color' ? null : 'color')}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-200 hover:text-white transition-colors flex items-center"
              title="Color & Highlight"
            >
              <Palette className="w-3.5 h-3.5 text-amber-400" />
            </button>
            {activeSelectionDropdown === 'color' && (
              <div className="absolute top-full mt-1.5 left-0 p-2.5 bg-slate-900 border border-slate-700 rounded-xl shadow-xl z-50 w-36">
                <div className="text-[10px] text-slate-400 uppercase font-semibold mb-1">Font Color</div>
                <div className="grid grid-cols-4 gap-1.5 mb-2">
                  {['#0f172a', '#0d9488', '#2563eb', '#7c3aed', '#dc2626', '#d97706', '#059669', '#ffffff'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        document.execCommand('foreColor', false, c);
                        setActiveSelectionDropdown(null);
                      }}
                      className="w-5 h-5 rounded-full border border-slate-600 hover:scale-110 transition-transform"
                      style={{ backgroundColor: c }}
                      title={c}
                    />
                  ))}
                </div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold mb-1">Highlight</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {['#fef08a', '#bbf7d0', '#bfdbfe', '#fbcfe8'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        document.execCommand('hiliteColor', false, c);
                        setActiveSelectionDropdown(null);
                      }}
                      className="w-5 h-5 rounded-md border border-slate-600 hover:scale-110 transition-transform"
                      style={{ backgroundColor: c }}
                      title="Highlight"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="w-px h-4 bg-slate-700 mx-0.5" />

          {/* Insert Dropdown (Table, Graph, Lists) */}
          <div className="relative">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setActiveSelectionDropdown(activeSelectionDropdown === 'insert' ? null : 'insert')}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg hover:bg-slate-800 text-slate-200 transition-colors"
              title="Insert Table / Graph / Lists"
            >
              <Plus className="w-3.5 h-3.5 text-blue-400" />
              <span>Insert</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>
            {activeSelectionDropdown === 'insert' && (
              <div className="absolute top-full mt-1.5 left-0 w-44 bg-slate-900 border border-slate-700 rounded-xl shadow-xl py-1 z-50">
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={handleInsertTableFromSelection} className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-slate-800 text-slate-200 hover:text-white"><Table className="w-3.5 h-3.5 text-teal-400" /> Insert Table</button>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={handleInsertChartFromSelection} className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-slate-800 text-slate-200 hover:text-white"><BarChart className="w-3.5 h-3.5 text-blue-400" /> Insert Graph/Chart</button>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { execCmd('insertUnorderedList'); setActiveSelectionDropdown(null); }} className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-slate-800 text-slate-200 hover:text-white"><List className="w-3.5 h-3.5 text-amber-400" /> Bullet List</button>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { execCmd('insertOrderedList'); setActiveSelectionDropdown(null); }} className="w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-slate-800 text-slate-200 hover:text-white"><ListOrdered className="w-3.5 h-3.5 text-purple-400" /> Numbered List</button>
              </div>
            )}
          </div>

          <div className="w-px h-4 bg-slate-700 mx-0.5" />

          {/* ✨ Generate Image from Selected Text Button */}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleGenerateImageFromSelection}
            disabled={isGeneratingSelectedTextImage}
            className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all hover:shadow-md cursor-pointer shrink-0 disabled:opacity-50"
            title="Generate AI image of selected text (keeps both text & image)"
          >
            {isGeneratingSelectedTextImage ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Generating...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-amber-200" />
                <span>Generate Image</span>
              </>
            )}
          </button>
        </div>
      )}

    </div>
  );
}

// ═══════════════════════════════════════════════════
// SectionBlock — wraps each section with hover controls
// ═══════════════════════════════════════════════════
export function SectionBlock({ sectionKey, className, children, onRefineSection }: {
  sectionKey: string;
  className?: string;
  children: React.ReactNode;
  onInsertImage?: () => void;
  onInsertTable?: () => void;
  onInsertDivider?: () => void;
  onRefineSection?: (prompt: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  const handleMoveUp = () => {
    if (sectionRef.current && sectionRef.current.previousElementSibling) {
      sectionRef.current.parentNode?.insertBefore(sectionRef.current, sectionRef.current.previousElementSibling);
    }
  };

  const handleMoveDown = () => {
    if (sectionRef.current && sectionRef.current.nextElementSibling) {
      sectionRef.current.parentNode?.insertBefore(sectionRef.current.nextElementSibling, sectionRef.current);
    }
  };

  return (
    <div
      ref={sectionRef}
      id={`section-${sectionKey}`}
      className={className}
      style={{ marginBottom: "4px", position: "relative" }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {children}

      {/* ─── Hover bar between sections ─── */}
      <div
        data-no-export="true"
        contentEditable={false}
        className={`transition-opacity duration-150 ${hovered ? "opacity-100" : "opacity-0"}`}
        style={{ position: "relative", height: "32px", display: "flex", alignItems: "center", justifyContent: "center", margin: "4px 0", userSelect: "none" }}
      >
        {/* Faint line */}
        <div style={{ position: "absolute", left: 0, right: 0, top: "50%", height: "1px", background: "#e2e8f0" }} />

        {/* Controls */}
        <div style={{ position: "relative", zIndex: 10, display: "flex", gap: "6px", background: "#fff", padding: "0 8px" }} className="items-center">
          {/* AI Quick Actions */}
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onRefineSection?.(`Make the section '${formatKey(sectionKey)}' 20% simpler for students to read.`); }}
            title="Make section 20% simpler"
            className="px-2 py-1 rounded border border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100 transition-all text-xs flex items-center gap-1 shadow-sm font-medium"
          >
            <Wand2 className="w-3 h-3 text-purple-600" /> Simplify 20%
          </button>
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onRefineSection?.(`Add 2 more detailed items/questions to the section '${formatKey(sectionKey)}'.`); }}
            title="Add 2 more items to section"
            className="px-2 py-1 rounded border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-all text-xs flex items-center gap-1 shadow-sm font-medium"
          >
            <PlusCircle className="w-3 h-3 text-blue-600" /> +2 Items
          </button>
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onRefineSection?.(`Regenerate the section '${formatKey(sectionKey)}' with fresh creative ideas.`); }}
            title="Regenerate this section"
            className="px-2 py-1 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-all text-xs flex items-center gap-1 shadow-sm font-medium"
          >
            <RefreshCw className="w-3 h-3 text-emerald-600" /> Regenerate
          </button>

          <div className="w-px h-4 bg-slate-200 mx-1" />

          {/* Move Up / Down */}
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleMoveUp(); }}
            title="Move Section Up"
            className="w-6 h-6 flex items-center justify-center rounded border border-slate-300 bg-white text-slate-500 hover:bg-slate-100 transition-all text-xs shadow-sm"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleMoveDown(); }}
            title="Move Section Down"
            className="w-6 h-6 flex items-center justify-center rounded border border-slate-300 bg-white text-slate-500 hover:bg-slate-100 transition-all text-xs shadow-sm"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
