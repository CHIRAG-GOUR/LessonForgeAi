"use client";

import React, { useEffect, useRef, useState } from 'react';
import { Wand2, Loader2, X } from 'lucide-react';
import { apiFetch } from '@/lib/api-client';
import { humanizeKey } from './GenerationProgress';

interface Props {
  documentRef: React.RefObject<HTMLDivElement | null>;
  toolId?: string;
  documentTitle: string;
  /** Current document, read for the section's existing value. */
  data: Record<string, unknown> | null;
  /** Called with the rewritten value for one key. */
  onSectionUpdated: (sectionKey: string, value: unknown) => void;
  /** Suppressed while the document is still arriving. */
  disabled?: boolean;
  /** Board and original inputs, so a rewritten section stays in the same curriculum. */
  board?: string | null;
  inputs?: Record<string, unknown> | null;
}

interface Anchor {
  key: string;
  top: number;
  label: string;
}

/** Quick instructions covering most of what teachers ask for. */
const PRESETS = [
  'Make this simpler to read',
  'Add more detail and examples',
  'Make this more concise',
  'Lower the reading level'
];

/**
 * Per-section rewriting.
 *
 * The refinement box at the foot of the page sends the whole document back to the model, so a
 * change to one paragraph regenerates all seventeen sections — slow, re-billed in full, and
 * quietly free to reword parts the teacher had already accepted. This asks for one section and
 * writes back one section, so nothing else *can* change.
 *
 * The control lives here rather than being injected into the document body: that body is raw
 * HTML inside a `contentEditable`, so anything added there becomes editable content and would
 * need stripping again on export.
 */
export default function SectionRefiner({
  documentRef,
  toolId,
  documentTitle,
  data,
  onSectionUpdated,
  disabled,
  board,
  inputs
}: Props) {
  const [anchor, setAnchor] = useState<Anchor | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [instruction, setInstruction] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Track which section the pointer is over.
  useEffect(() => {
    const root = documentRef.current;
    if (!root || disabled) return;

    const onMove = (event: MouseEvent) => {
      if (openKey) return;
      const section = (event.target as HTMLElement)?.closest?.('[id^="section-"]') as HTMLElement | null;
      if (!section) return;
      const key = section.id.replace(/^section-/, '');
      const heading = section.querySelector('h2, h3, h4');

      // The control is a sibling of the page sheet, positioned against the scrolling desk that
      // contains both. `offsetTop` would be measured against the sheet instead, which is inset
      // from the desk by its padding — so the button would drift by that much on every section.
      const desk = root.parentElement;
      if (!desk) return;
      const top =
        section.getBoundingClientRect().top - desk.getBoundingClientRect().top + desk.scrollTop;

      setAnchor({
        key,
        top: Math.max(0, Math.round(top)),
        label: heading?.textContent?.trim() || humanizeKey(key)
      });
    };
    const onLeave = () => {
      if (!openKey) setAnchor(null);
    };

    root.addEventListener('mousemove', onMove);
    root.addEventListener('mouseleave', onLeave);
    return () => {
      root.removeEventListener('mousemove', onMove);
      root.removeEventListener('mouseleave', onLeave);
    };
  }, [documentRef, openKey, disabled]);

  // Close the panel on an outside click.
  useEffect(() => {
    if (!openKey) return;
    const onDown = (event: MouseEvent) => {
      if (!panelRef.current?.contains(event.target as Node)) {
        setOpenKey(null);
        setInstruction('');
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [openKey]);

  const run = async (key: string, text: string) => {
    if (!text.trim() || !toolId) return;
    setBusyKey(key);
    try {
      const res = await apiFetch('/api/refine-section', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId,
          sectionKey: key,
          sectionValue: data?.[key] ?? null,
          instruction: text,
          documentTitle,
          board,
          inputs
        })
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Could not rewrite that section');
      onSectionUpdated(key, result.value);
      setOpenKey(null);
      setInstruction('');
    } catch (err) {
      console.error('Section refine failed:', err);
      alert(err instanceof Error ? err.message : 'Could not rewrite that section.');
    } finally {
      setBusyKey(null);
    }
  };

  if (disabled || !anchor || !toolId) return null;
  const busy = busyKey === anchor.key;

  return (
    <div className="no-print absolute right-2 z-20" style={{ top: anchor.top }} data-no-export="true">
      {openKey === anchor.key ? (
        <div
          ref={panelRef}
          className="w-72 rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-800 dark:text-slate-100">{anchor.label}</p>
              <p className="text-[10px] text-slate-400">Only this section will change</p>
            </div>
            <button type="button" onClick={() => setOpenKey(null)} aria-label="Close">
              <X className="h-3.5 w-3.5 text-slate-400" />
            </button>
          </div>

          <div className="mb-2 flex flex-wrap gap-1">
            {PRESETS.map(preset => (
              <button
                key={preset}
                type="button"
                disabled={busy}
                onClick={() => run(anchor.key, preset)}
                className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-medium text-slate-600 transition-colors hover:border-teal-400 hover:text-teal-700 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300"
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <input
              value={instruction}
              onChange={event => setInstruction(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter') run(anchor.key, instruction);
              }}
              placeholder="Or describe the change…"
              disabled={busy}
              className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-800 outline-none focus:ring-2 focus:ring-teal-500/30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="button"
              disabled={busy || !instruction.trim()}
              onClick={() => run(anchor.key, instruction)}
              className="shrink-0 rounded-xl bg-teal-600 px-2.5 py-1.5 text-[11px] font-bold text-white disabled:opacity-40"
            >
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Go'}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            setOpenKey(anchor.key);
            setInstruction('');
          }}
          title={`Rewrite just "${anchor.label}"`}
          className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1.5 text-[11px] font-bold text-slate-500 shadow-sm backdrop-blur transition-colors hover:border-teal-400 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-400"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
          Refine
        </button>
      )}
    </div>
  );
}
