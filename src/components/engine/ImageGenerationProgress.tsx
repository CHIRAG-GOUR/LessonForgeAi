import React from 'react';
import { Sparkles, Database, Image as ImageIcon } from 'lucide-react';

interface Props {
  progress: number;
  stage?: string;
  isCached?: boolean;
  className?: string;
}

export const ImageGenerationProgress: React.FC<Props> = ({
  progress,
  stage = 'Synthesizing visual...',
  isCached = false,
  className = ''
}) => {
  const boundedProgress = Math.min(100, Math.max(0, Math.round(progress)));

  return (
    <div className={`flex flex-col items-center justify-center p-6 w-full max-w-md mx-auto text-center z-20 ${className}`}>
      {/* Icon with pulsing glow */}
      <div className="relative mb-4">
        <div className="w-14 h-14 rounded-2xl bg-indigo-600/10 dark:bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shadow-lg">
          {isCached ? (
            <Database className="w-7 h-7 animate-pulse text-emerald-500" />
          ) : (
            <Sparkles className="w-7 h-7 animate-spin [animation-duration:4s] text-indigo-600 dark:text-indigo-400" />
          )}
        </div>
        <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-4 w-4 bg-indigo-500 text-[9px] text-white font-bold items-center justify-center">
            AI
          </span>
        </span>
      </div>

      {/* Stage Status and Percentage */}
      <div className="w-full flex justify-between items-center mb-2 px-1">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 truncate max-w-[70%]">
          <ImageIcon className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          {stage}
        </span>
        <span className="text-xs font-mono font-extrabold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/80 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
          {boundedProgress}%
        </span>
      </div>

      {/* Dynamic Animated Progress Bar */}
      <div className="w-full bg-slate-200/80 dark:bg-slate-700/80 h-3 rounded-full overflow-hidden p-0.5 border border-slate-300 dark:border-slate-600 shadow-inner">
        <div
          className="h-full rounded-full transition-all duration-300 ease-out relative overflow-hidden bg-linear-to-r from-indigo-500 via-purple-500 to-indigo-600"
          style={{ width: `${boundedProgress}%` }}
        >
          {/* Shimmer light pass */}
          <div className="absolute inset-0 bg-linear-to-r from-transparent via-white/40 to-transparent animate-[shimmer_1.5s_infinite]"
               style={{ backgroundSize: '200% 100%' }}></div>
        </div>
      </div>

      {/* Micro Step Indicators */}
      <div className="flex justify-between w-full mt-3 px-1 text-[10px] text-slate-400 font-medium">
        <span className={boundedProgress >= 20 ? 'text-indigo-600 dark:text-indigo-400 font-bold' : ''}>1. Vault Check</span>
        <span className={boundedProgress >= 50 ? 'text-indigo-600 dark:text-indigo-400 font-bold' : ''}>2. Concept</span>
        <span className={boundedProgress >= 80 ? 'text-indigo-600 dark:text-indigo-400 font-bold' : ''}>3. Render</span>
        <span className={boundedProgress >= 95 ? 'text-indigo-600 dark:text-indigo-400 font-bold' : ''}>4. Cloud Save</span>
      </div>
    </div>
  );
};
