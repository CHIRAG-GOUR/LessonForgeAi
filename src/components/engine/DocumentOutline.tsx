"use client";

import React, { useEffect, useState } from 'react';
import { List, X } from 'lucide-react';
import { humanizeKey } from './GenerationProgress';

interface Props {
  /** The rendered document node. Sections are read from the DOM, not the data. */
  documentRef: React.RefObject<HTMLDivElement | null>;
  /** Changes whenever the document is rebuilt, so the outline can be re-read. */
  revision: unknown;
}

interface Entry {
  id: string;
  label: string;
}

/**
 * A jump list for the rendered document.
 *
 * A LessonForge plan runs to seventeen sections and the only way to reach the rubric was to
 * scroll past everything above it. The outline is read out of the DOM rather than the data
 * because the per-tool renderers decide what actually becomes a section — several merge or
 * skip fields, so the schema's key list would not match what is on screen.
 */
export default function DocumentOutline({ documentRef, revision }: Props) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const root = documentRef.current;
    if (!root) return;
    const found = Array.from(root.querySelectorAll('[id^="section-"]')).map(el => {
      const heading = el.querySelector('h2, h3, h4');
      return {
        id: el.id,
        label: heading?.textContent?.trim() || humanizeKey(el.id.replace(/^section-/, ''))
      };
    });
    setEntries(found);
  }, [documentRef, revision]);

  // Highlight whichever section is currently in view.
  useEffect(() => {
    const root = documentRef.current;
    if (!root || entries.length === 0) return;

    const observer = new IntersectionObserver(
      observed => {
        const visible = observed
          .filter(entry => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActiveId(visible.target.id);
      },
      // Bias towards the top of the viewport so the highlight matches what is being read.
      { rootMargin: '-10% 0px -70% 0px', threshold: 0 }
    );

    entries.forEach(entry => {
      const el = root.querySelector(`#${CSS.escape(entry.id)}`);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [documentRef, entries]);

  if (entries.length < 3) return null;

  const jump = (id: string) => {
    const el = documentRef.current?.querySelector(`#${CSS.escape(id)}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveId(id);
    setOpen(false);
  };

  const list = (
    <nav aria-label="Document sections" className="min-w-0">
      <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
        {entries.length} sections
      </p>
      <ul className="space-y-0.5">
        {entries.map(entry => (
          <li key={entry.id}>
            <button
              type="button"
              onClick={() => jump(entry.id)}
              aria-current={activeId === entry.id ? 'true' : undefined}
              className={`w-full truncate rounded-lg px-3 py-1.5 text-left text-[11px] transition-colors ${
                activeId === entry.id
                  ? 'bg-teal-50 font-bold text-teal-700 dark:bg-teal-950/50 dark:text-teal-300'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {entry.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <>
      {/* Wide screens: a rail beside the page. */}
      <div className="no-print pointer-events-none absolute inset-y-0 left-0 hidden xl:block">
        <div className="pointer-events-auto sticky top-4 max-h-[calc(100vh-8rem)] w-52 overflow-y-auto py-2">
          {list}
        </div>
      </div>

      {/* Narrow screens: a button that opens the same list. */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Jump to a section"
        className="no-print fixed bottom-24 right-5 z-30 inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-lg transition-colors hover:text-teal-600 xl:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
      >
        <List className="h-5 w-5" />
      </button>

      {open && (
        <div className="no-print fixed inset-0 z-40 flex justify-end bg-black/40 xl:hidden" onClick={() => setOpen(false)}>
          <div
            className="h-full w-64 overflow-y-auto bg-white p-3 shadow-2xl dark:bg-slate-900"
            onClick={event => event.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between px-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Sections</span>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close section list">
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            {list}
          </div>
        </div>
      )}
    </>
  );
}
