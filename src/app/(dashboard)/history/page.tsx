"use client";

import type { LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/firebase/AuthContext';
import { getUserGenerations, GenerationDoc } from '@/lib/firebase/firestore';
import Link from 'next/link';
import { 
  Clock, FileText, BookOpen, CalendarDays, Rocket, CheckSquare, 
  FileSpreadsheet, LayoutGrid, GraduationCap, Flame, SpellCheck, 
  Award, Presentation, Wand2, ArrowRight, Sparkles, Search,
  Filter, Calendar
} from 'lucide-react';

const TOOL_ICONS: Record<string, { icon: LucideIcon; color: string; bg: string }> = {
  'lesson-forge': { icon: BookOpen, color: 'text-teal-600 dark:text-teal-400', bg: 'bg-teal-50 dark:bg-teal-950/40' },
  'unit-plan-generator': { icon: CalendarDays, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/40' },
  'project-based-learning': { icon: Rocket, color: 'text-cyan-600 dark:text-cyan-400', bg: 'bg-cyan-50 dark:bg-cyan-950/40' },
  'assessment-studio': { icon: CheckSquare, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-950/40' },
  'worksheet-generator': { icon: FileSpreadsheet, color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-950/40' },
  'rubric-builder': { icon: LayoutGrid, color: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-50 dark:bg-violet-950/40' },
  'academic-content': { icon: GraduationCap, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/40' },
  'lesson-hook': { icon: Flame, color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-50 dark:bg-orange-950/40' },
  'text-proofreader': { icon: SpellCheck, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-950/40' },
  'letter-of-recommendation': { icon: Award, color: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-50 dark:bg-yellow-950/40' },
  'presentation-generator': { icon: Presentation, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-950/40' },
  'presentation-pro': { icon: Wand2, color: 'text-amber-500 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/40' },
};

function formatGeneratedAt(value: GenerationDoc['createdAt']): string {
  if (!value) return 'Recent';
  let date: Date;
  if (typeof value === 'string' || typeof value === 'number') {
    date = new Date(value);
  } else if (typeof value.toDate === 'function') {
    date = value.toDate();
  } else {
    return 'Recent';
  }
  return Number.isNaN(date.getTime()) ? 'Recent' : date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export default function HistoryPage() {
  const { user } = useAuth();
  const [generations, setGenerations] = useState<GenerationDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let isMounted = true;
    const fetchHistory = async () => {
      setLoading(true);
      const userId = user?.uid || 'hardcoded-admin';
      let dbDocs: GenerationDoc[] = [];
      try {
        dbDocs = await getUserGenerations(userId);
      } catch (err) {
        console.warn('Failed to fetch from firestore', err);
      }

      // Merge with local storage generations
      let localDocs: GenerationDoc[] = [];
      try {
        localDocs = JSON.parse(localStorage.getItem('lessonforge_local_generations') || '[]');
      } catch {}

      const combined = [...dbDocs];
      for (const item of localDocs) {
        if (!combined.some(d => d.id === item.id || (d.toolId === item.toolId && String(d.createdAt) === String(item.createdAt)))) {
          combined.push(item);
        }
      }

      combined.sort((a, b) => {
        const timeA = new Date(typeof a.createdAt === 'object' && a.createdAt && 'toDate' in a.createdAt ? (a.createdAt as any).toDate() : a.createdAt).getTime() || 0;
        const timeB = new Date(typeof b.createdAt === 'object' && b.createdAt && 'toDate' in b.createdAt ? (b.createdAt as any).toDate() : b.createdAt).getTime() || 0;
        return timeB - timeA;
      });

      if (isMounted) {
        setGenerations(combined);
        setLoading(false);
      }
    };

    fetchHistory();
    return () => { isMounted = false; };
  }, [user]);

  const filteredGenerations = generations.filter(gen => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      (gen.toolName && gen.toolName.toLowerCase().includes(query)) ||
      gen.toolId.toLowerCase().includes(query)
    );
  });

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-full">
        <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-8 text-center max-w-md mx-auto my-auto">
        <p className="text-slate-500">Please sign in to view your lesson history.</p>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto h-full overflow-y-auto custom-scrollbar space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-teal-600" />
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Generation History
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Review, reopen, and export your previous lesson materials and generated resources.
          </p>
        </div>

        {/* Search */}
        <div className="relative max-w-xs w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search generated lessons..."
            className="w-full pl-9 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs"
          />
        </div>
      </div>

      {/* Generations List */}
      {filteredGenerations.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-white/40 dark:bg-slate-900/40 p-8 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 mx-auto flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">No Generations Recorded</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            When you create lesson plans, assessments, rubrics, or presentations, they will be preserved here for easy access.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
          >
            Explore AI Forges
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredGenerations.map((gen) => {
            const meta = TOOL_ICONS[gen.toolId] || { icon: FileText, color: 'text-teal-600', bg: 'bg-teal-50 dark:bg-teal-950/40' };
            const ToolIcon = meta.icon;

            return (
              <Link
                key={gen.id}
                href={`/tools/${gen.toolId}?historyId=${gen.id}`}
                className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-500/50 dark:hover:border-teal-500/50 hover:shadow-md transition-all group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`w-10 h-10 rounded-xl ${meta.bg} flex items-center justify-center shrink-0 transition-transform group-hover:scale-105`}>
                    <ToolIcon className={`w-5 h-5 ${meta.color}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-xs md:text-sm text-slate-800 dark:text-slate-100 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors truncate">
                      {gen.toolName || gen.toolId}
                    </p>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>{formatGeneratedAt(gen.createdAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors shrink-0">
                  <span className="text-xs font-semibold hidden sm:inline">Open</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
