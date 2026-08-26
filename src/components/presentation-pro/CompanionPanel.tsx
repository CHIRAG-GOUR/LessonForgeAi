"use client";

import React, { useState } from 'react';
import { Loader2, Printer, X, FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { apiFetch } from '@/lib/api-client';
import {
  COMPANION_KINDS, buildDeckDigest, printCompanion,
  type CompanionKind, type CompanionMaterial,
} from '@/lib/presentation-pro/companion';
import type { DifferentiationLevel, PresentationV2 } from '@/types/presentation-v2';

interface Props {
  presentation: PresentationV2;
  level: DifferentiationLevel;
  inputs?: Record<string, unknown> | null;
  onClose: () => void;
}

/**
 * Writes practice material from the deck on screen.
 *
 * Deliberately not a link to the worksheet tool. That tool generates from a topic, which produces
 * questions about photosynthesis in general rather than about the four stages this deck named in
 * the order it named them — and a question on something the class did not cover only surfaces
 * when the answers come back.
 */
export default function CompanionPanel({ presentation, level, inputs, onClose }: Props) {
  const [kind, setKind] = useState<CompanionKind>('exit-ticket');
  const [material, setMaterial] = useState<CompanionMaterial | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finishedSlides = presentation.slides.filter(s => s.status === 'completed').length;

  const generate = async () => {
    setBusy(true);
    setError(null);
    setMaterial(null);
    try {
      const res = await apiFetch('/api/presentation-pro/companion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind,
          digest: buildDeckDigest(presentation, level),
          presentationTitle: presentation.title,
          audience: (inputs?.targetAudience as string) ?? null,
          level,
          glossaryLanguage: (inputs?.glossaryLanguage as string) || null,
          board: (inputs?.board as string) ?? null,
          gradeLevel: (inputs?.gradeLevel as string) ?? (inputs?.grade as string) ?? null,
          subject: (inputs?.subject as string) ?? null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not write the material.');
      setMaterial(data as CompanionMaterial);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not write the material.');
    } finally {
      setBusy(false);
    }
  };

  const print = (includeAnswers: boolean) => {
    if (!material) return;
    const opened = printCompanion(material, { includeAnswers, lessonTitle: presentation.title });
    if (!opened) setError('Your browser blocked the print window. Allow pop-ups for this site and try again.');
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <FileQuestion className="w-4 h-4 text-emerald-600" />
            <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">Practice from this lesson</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-3 overflow-y-auto">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Questions are written from the {finishedSlides} finished slide{finishedSlides === 1 ? '' : 's'} in this deck,
            at the <strong>{level}</strong> pitch, so everything asked was actually covered.
          </p>

          <div className="flex flex-wrap gap-1.5">
            {COMPANION_KINDS.map(option => (
              <button
                key={option.value}
                type="button"
                title={option.hint}
                onClick={() => { setKind(option.value); setMaterial(null); }}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors',
                  kind === option.value
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          {error && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 rounded-lg px-3 py-2">{error}</p>
          )}

          {material && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <div>
                <h4 className="font-bold text-sm text-slate-800 dark:text-slate-100">{material.title}</h4>
                <p className="text-xs italic text-slate-500">{material.instructions}</p>
              </div>
              <ol className="list-decimal pl-5 space-y-2.5">
                {material.questions.map((q, i) => (
                  <li key={i} className="text-xs text-slate-700 dark:text-slate-300">
                    <span>{q.prompt}</span>
                    {q.fromSlide ? <span className="ml-1.5 text-[10px] text-slate-400">slide {q.fromSlide}</span> : null}
                    {q.type === 'mcq' && q.options?.length ? (
                      <ol className="list-[upper-alpha] pl-5 mt-1 text-slate-500">
                        {q.options.map((o, j) => <li key={j}>{o}</li>)}
                      </ol>
                    ) : null}
                    {/* The answer is shown to the teacher here on screen; the student's printed
                        copy is rendered from a branch that never emits it at all. */}
                    <div className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                      <strong>Answer:</strong> {q.answer}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-slate-200 dark:border-slate-800">
          <Button size="sm" onClick={generate} disabled={busy || finishedSlides === 0} className="gap-2 text-xs bg-emerald-600 hover:bg-emerald-700 text-white">
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileQuestion className="w-3.5 h-3.5" />}
            {material ? 'Write again' : 'Write it'}
          </Button>

          {material && (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => print(false)}>
                <Printer className="w-3.5 h-3.5" />
                Student copy
              </Button>
              <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => print(true)}>
                <Printer className="w-3.5 h-3.5" />
                With answers
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
