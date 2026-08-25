"use client";

import React from 'react';
import { Check, Loader2, Sparkles, ImageIcon, Square } from 'lucide-react';

export interface GenerationProgressProps {
  /** Every section this tool will produce, in schema order. */
  sections: string[];
  /** Sections the model has finished writing, in arrival order. */
  completed: string[];
  /** Characters received so far — drives the live "words written" readout. */
  charCount: number;
  /** Set once the document is written and only the diagrams are still rendering. */
  illustrating?: boolean;
  imagesDone?: number;
  imagesTotal?: number;
  label?: string;
  /** Abandons the run. Whatever has streamed in so far stays on screen and stays editable. */
  onCancel?: () => void;
}

/** `lessonPhases` → `Lesson Phases`, `analyticRubric` → `Analytic Rubric`. */
export function humanizeKey(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, c => c.toUpperCase());
}

/**
 * The live build-out panel shown while a document streams in.
 *
 * The model emits the document top-level field by top-level field, so the schema's property
 * order is the running order of the build. Showing it as a checklist turns a blank spinner into
 * visible progress — the teacher can see that objectives are done and the worksheet is being
 * written right now.
 */
export default function GenerationProgress({
  sections,
  completed,
  charCount,
  illustrating = false,
  imagesDone = 0,
  imagesTotal = 0,
  label = 'Forging your document',
  onCancel
}: GenerationProgressProps) {
  const completedSet = new Set(completed);
  // The active section is the first one still outstanding — the model writes them in order.
  const activeIndex = sections.findIndex(s => !completedSet.has(s));
  const doneCount = sections.filter(s => completedSet.has(s)).length;

  // Reserve the last stretch of the bar for illustration so it never sits at 100% while
  // diagrams are still arriving.
  const writeRatio = sections.length ? doneCount / sections.length : 0;
  const imageRatio = imagesTotal ? imagesDone / imagesTotal : 0;
  const percent = Math.round((illustrating ? 0.75 + 0.25 * imageRatio : 0.75 * writeRatio) * 100);

  const words = Math.round(charCount / 6);

  return (
    <div className="w-full max-w-lg mx-auto" aria-live="polite" aria-busy="true">
      {/* Headline + live counter */}
      <div className="flex items-center gap-3 mb-4">
        <div className="relative shrink-0">
          <div className="w-11 h-11 rounded-2xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200/70 dark:border-teal-800/70 flex items-center justify-center">
            {illustrating
              ? <ImageIcon className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              : <Sparkles className="w-5 h-5 text-teal-600 dark:text-teal-400 animate-pulse" />}
          </div>
          <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-teal-500" />
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
            {illustrating ? 'Rendering diagrams' : label}
          </p>
          <p className="text-[11px] text-slate-400 tabular-nums">
            {illustrating
              ? `${imagesDone} of ${imagesTotal} visuals rendered`
              : `${words.toLocaleString()} words written · ${doneCount}/${sections.length} sections`}
          </p>
        </div>
        <span className="text-xs font-mono font-extrabold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 px-2 py-0.5 rounded-full border border-teal-200/70 dark:border-teal-800/70 tabular-nums shrink-0">
          {percent}%
        </span>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            title="Stop generating and keep what has been written so far"
            className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:text-slate-300 transition-colors hover:border-rose-300 hover:text-rose-600 dark:hover:border-rose-800 dark:hover:text-rose-400"
          >
            <Square className="h-3 w-3 fill-current" />
            Stop
          </button>
        )}
      </div>

      {/* Overall bar */}
      <div className="w-full bg-slate-200/80 dark:bg-slate-800 h-2 rounded-full overflow-hidden mb-5">
        <div
          className="h-full rounded-full bg-linear-to-r from-teal-500 via-emerald-500 to-teal-600 transition-[width] duration-500 ease-out"
          style={{ width: `${Math.max(4, percent)}%` }}
        />
      </div>

      {/* Section checklist */}
      <ol className="space-y-1.5">
        {sections.map((section, i) => {
          const done = completedSet.has(section);
          const active = !done && i === activeIndex;
          return (
            <li
              key={section}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border transition-all duration-300 ${
                done
                  ? 'border-teal-200/70 dark:border-teal-900/70 bg-teal-50/60 dark:bg-teal-950/30'
                  : active
                    ? 'border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 shadow-2xs'
                    : 'border-transparent bg-slate-100/60 dark:bg-slate-900/40'
              }`}
            >
              <span className="shrink-0">
                {done ? (
                  <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                ) : active ? (
                  <Loader2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 animate-spin" />
                ) : (
                  <span className="block w-3.5 h-3.5 rounded-full border-2 border-slate-300 dark:border-slate-700" />
                )}
              </span>
              <span
                className={`text-xs truncate ${
                  done
                    ? 'text-slate-600 dark:text-slate-400 font-medium'
                    : active
                      ? 'text-slate-900 dark:text-white font-bold'
                      : 'text-slate-400 dark:text-slate-600'
                }`}
              >
                {humanizeKey(section)}
              </span>
              {active && (
                <span className="ml-auto text-[10px] font-bold text-teal-600 dark:text-teal-400 shrink-0">
                  writing…
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
