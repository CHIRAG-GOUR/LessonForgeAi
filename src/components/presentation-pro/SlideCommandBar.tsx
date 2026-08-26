"use client";

import React, { useState } from 'react';
import { Loader2, Wand2, Undo2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SLIDE_COMMAND_PRESETS } from '@/lib/presentation-pro/slide-prompt';

interface Props {
  onRun: (command: string) => Promise<void>;
  onUndo: () => void;
  canUndo: boolean;
  disabled?: boolean;
  error?: string | null;
}

/**
 * Where a teacher tells the slide what to change, in their own words.
 *
 * The presets exist because an empty box is not discoverable — a teacher who has never used one
 * of these does not know whether it takes a topic, a keyword or a sentence. Clicking a preset both
 * runs the common case and shows what the box accepts.
 */
export default function SlideCommandBar({ onRun, onUndo, canUndo, disabled, error }: Props) {
  const [command, setCommand] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy || disabled) return;
    setBusy(true);
    try {
      await onRun(trimmed);
      setCommand('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="border-t border-slate-200 dark:border-slate-800 px-4 py-2.5 bg-slate-50/70 dark:bg-slate-900/60">
      <div className="flex items-center gap-2">
        <Wand2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
        <input
          type="text"
          value={command}
          disabled={disabled || busy}
          onChange={e => setCommand(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') run(command); }}
          placeholder="Tell this slide what to change — simplify it, add an example, break it into steps…"
          className="flex-1 min-w-0 bg-transparent text-xs text-slate-700 dark:text-slate-200 placeholder:text-slate-400 outline-none"
        />
        {busy && <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500 shrink-0" />}
        {canUndo && !busy && (
          <button
            type="button"
            onClick={onUndo}
            title="Put the slide back as it was"
            className="shrink-0 flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          >
            <Undo2 className="w-3 h-3" />
            Undo
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 mt-2">
        {SLIDE_COMMAND_PRESETS.map(preset => (
          <button
            key={preset.label}
            type="button"
            disabled={disabled || busy}
            onClick={() => run(preset.command)}
            className={cn(
              'px-2 py-0.5 rounded-full text-[11px] font-medium border transition-colors',
              'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300',
              'hover:border-indigo-300 hover:text-indigo-700 dark:hover:text-indigo-300',
              (disabled || busy) && 'opacity-50 cursor-not-allowed'
            )}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {error && <p className="mt-1.5 text-[11px] text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
