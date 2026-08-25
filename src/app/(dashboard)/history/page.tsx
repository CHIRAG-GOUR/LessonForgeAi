"use client";

import type { LucideIcon } from 'lucide-react';
import { useEffect, useState, useMemo } from 'react';
import { useAuth } from '@/lib/firebase/AuthContext';
import { getUserGenerations, getAllGenerations, GenerationDoc } from '@/lib/firebase/firestore';
import { toolsConfig } from '@/config/tools';
import Link from 'next/link';
import { 
  Clock, FileText, BookOpen, CalendarDays, Rocket, CheckSquare, 
  FileSpreadsheet, LayoutGrid, GraduationCap, Flame, SpellCheck, 
  Award, Presentation, Wand2, ArrowRight, Sparkles, Search,
  Calendar, Users, User, Filter, Layers
} from 'lucide-react';

const ADMIN_EMAILS = [
  'pa1@skillizee.io',
  'pa2@skillizee.io',
  'aarna@cambridgecourtgroup.com',
  'tech@skillizee.io',
  'pm@skillizee.io'
];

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
  } else if (typeof value === 'object' && value && typeof (value as any).toDate === 'function') {
    date = (value as any).toDate();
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
  const { user, userData } = useAuth();
  const [generations, setGenerations] = useState<GenerationDoc[]>([]);
  const [allSchoolGenerations, setAllSchoolGenerations] = useState<GenerationDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [scope, setScope] = useState<'my' | 'all'>('my');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const isSuperAdmin = user?.email && ADMIN_EMAILS.includes(user.email.toLowerCase());
  const isAdminOrSuper = isSuperAdmin || userData?.role === 'superadmin' || userData?.role === 'admin' || userData?.role === 'subadmin';

  useEffect(() => {
    let isMounted = true;
    const fetchHistory = async () => {
      setLoading(true);
      const userId = user?.uid || 'hardcoded-admin';
      
      // 1. Fetch user's own generations
      let myDbDocs: GenerationDoc[] = [];
      try {
        myDbDocs = await getUserGenerations(userId);
      } catch (err) {
        console.warn('Failed to fetch user generations from firestore', err);
      }

      // Merge with local storage generations
      let localDocs: GenerationDoc[] = [];
      try {
        localDocs = JSON.parse(localStorage.getItem('lessonforge_local_generations') || '[]');
      } catch {}

      const myCombined = [...myDbDocs];
      for (const item of localDocs) {
        if (!myCombined.some(d => d.id === item.id || (d.toolId === item.toolId && String(d.createdAt) === String(item.createdAt)))) {
          myCombined.push(item);
        }
      }

      myCombined.sort((a, b) => {
        const timeA = new Date(typeof a.createdAt === 'object' && a.createdAt && 'toDate' in a.createdAt ? (a.createdAt as any).toDate() : a.createdAt).getTime() || 0;
        const timeB = new Date(typeof b.createdAt === 'object' && b.createdAt && 'toDate' in b.createdAt ? (b.createdAt as any).toDate() : b.createdAt).getTime() || 0;
        return timeB - timeA;
      });

      // 2. If Admin, also fetch all school generations
      let schoolDocs: GenerationDoc[] = [];
      if (isAdminOrSuper) {
        try {
          schoolDocs = await getAllGenerations(200);
        } catch (err) {
          console.warn('Failed to fetch school-wide generations', err);
        }
      }

      if (isMounted) {
        setGenerations(myCombined);
        setAllSchoolGenerations(schoolDocs);
        setLoading(false);
      }
    };

    fetchHistory();
    return () => { isMounted = false; };
  }, [user, isAdminOrSuper]);

  const currentList = scope === 'all' && isAdminOrSuper ? allSchoolGenerations : generations;

  // Compute available tool types and counts
  const availableTypes = useMemo(() => {
    const counts: Record<string, number> = {};
    currentList.forEach(gen => {
      const toolKey = gen.toolId;
      counts[toolKey] = (counts[toolKey] || 0) + 1;
    });
    return counts;
  }, [currentList]);

  const filteredGenerations = currentList.filter(gen => {
    const matchesType = typeFilter === 'all' || gen.toolId === typeFilter;
    if (!matchesType) return false;

    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      (gen.toolName && gen.toolName.toLowerCase().includes(query)) ||
      gen.toolId.toLowerCase().includes(query) ||
      (gen.userEmail && gen.userEmail.toLowerCase().includes(query)) ||
      (gen.teacherName && gen.teacherName.toLowerCase().includes(query)) ||
      (gen.inputs && JSON.stringify(gen.inputs).toLowerCase().includes(query))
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
            Review, reopen, and export all generated lesson materials, unit guides, and assessments.
          </p>
        </div>

        {/* Search */}
        <div className="relative max-w-xs w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by topic, tool, or teacher..."
            className="w-full pl-9 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-2xs"
          />
        </div>
      </div>

      {/* Admin Scope Filter Tabs */}
      {isAdminOrSuper && (
        <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-2">
          <button
            onClick={() => {
              setScope('my');
              setTypeFilter('all');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              scope === 'my'
                ? 'bg-teal-50 dark:bg-teal-950/50 text-[var(--lf-primary)] shadow-2xs border border-teal-200/80 dark:border-teal-800/80'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>My Generations ({generations.length})</span>
          </button>

          <button
            onClick={() => {
              setScope('all');
              setTypeFilter('all');
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              scope === 'all'
                ? 'bg-teal-50 dark:bg-teal-950/50 text-[var(--lf-primary)] shadow-2xs border border-teal-200/80 dark:border-teal-800/80'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>All School Teachers ({allSchoolGenerations.length})</span>
          </button>
        </div>
      )}

      {/* Content Type Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto custom-scrollbar pb-1 pt-0.5">
        <button
          onClick={() => setTypeFilter('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
            typeFilter === 'all'
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-2xs'
              : 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
          }`}
        >
          All Content ({currentList.length})
        </button>

        {Object.entries(availableTypes).map(([tId, count]) => {
          const meta = TOOL_ICONS[tId] || { icon: FileText, color: 'text-teal-600', bg: 'bg-teal-50' };
          const toolConfig = toolsConfig.find(t => t.id === tId);
          const toolName = toolConfig?.name || tId.replace(/-/g, ' ');

          return (
            <button
              key={tId}
              onClick={() => setTypeFilter(tId)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-all ${
                typeFilter === tId
                  ? 'bg-teal-600 text-white shadow-2xs font-bold'
                  : 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <meta.icon className="w-3.5 h-3.5" />
              <span className="capitalize">{toolName}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${typeFilter === tId ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Generations List */}
      {filteredGenerations.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl bg-white/40 dark:bg-slate-900/40 p-8 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 mx-auto flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">No Generations Found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {typeFilter !== 'all'
              ? 'No generations match the selected content filter.'
              : scope === 'all' 
                ? 'No teacher generations recorded yet in the school repository.' 
                : 'When you create lesson plans, assessments, rubrics, or presentations, they will be preserved here for easy access.'}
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
            const topic = (gen.inputs as any)?.topic || (gen.inputs as any)?.prompt || (gen.inputs as any)?.topicOrStandard || (gen.inputs as any)?.unitTopic || '';

            return (
              <Link
                key={gen.id || `${gen.toolId}_${gen.createdAt}`}
                href={`/tools/${gen.toolId}?historyId=${gen.id}`}
                className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-teal-500/50 dark:hover:border-teal-500/50 hover:shadow-md transition-all group"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className={`w-10 h-10 rounded-xl ${meta.bg} flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 shadow-2xs`}>
                    <ToolIcon className={`w-5 h-5 ${meta.color}`} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-xs md:text-sm text-slate-800 dark:text-slate-100 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors truncate">
                        {gen.toolName || gen.toolId}
                      </p>
                      {topic && (
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-xs bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                          {topic}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1 flex-wrap">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>{formatGeneratedAt(gen.createdAt)}</span>
                      </div>
                      
                      {(gen.userEmail || gen.teacherName) && (
                        <div className="flex items-center gap-1 text-teal-700 dark:text-teal-300 font-medium">
                          <User className="w-3 h-3 text-teal-600" />
                          <span>{gen.teacherName || gen.userEmail}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors shrink-0 ml-4">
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
