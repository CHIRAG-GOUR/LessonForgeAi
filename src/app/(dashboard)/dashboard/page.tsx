"use client";

import { useEffect, useState, useMemo } from 'react';
import { toolsConfig } from '@/config/tools';
import Link from 'next/link';
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import { useAuth } from '@/lib/firebase/AuthContext';
import { getUserProfile } from '@/data/users';
import { apiFetch } from '@/lib/api-client';
import {
  BookOpen,
  FileText,
  Table,
  Magnet,
  Edit3,
  MonitorPlay,
  CalendarDays,
  Users,
  Projector,
  LayoutDashboard,
  Search,
  Sparkles,
  ArrowRight,
  Copy,
  Check,
  Zap,
  HelpCircle,
  History as HistoryIcon,
  Layers,
  ChevronRight,
  Filter,
  Star
} from 'lucide-react';

interface ToolCategoryGroup {
  id: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  ids: string[];
}

const CATEGORIES: ToolCategoryGroup[] = [
  {
    id: 'lesson-planning',
    label: 'Lesson Planning',
    description: 'Structured curricula, daily pacing, objectives, and interactive PBL modules',
    icon: BookOpen,
    ids: ['lesson-forge', 'unit-plan-generator', 'project-based-learning'],
  },
  {
    id: 'assessment-worksheets',
    label: 'Assessments & Worksheets',
    description: 'Auto-graded tests, customized practice sheets, and multi-tier grading rubrics',
    icon: FileText,
    ids: ['assessment-studio', 'worksheet-generator', 'rubric-builder'],
  },
  {
    id: 'content-writing',
    label: 'Content & Writing',
    description: 'Pedagogical hooks, academic reading passages, and professional proofreading',
    icon: Edit3,
    ids: ['academic-content', 'lesson-hook', 'text-proofreader', 'letter-of-recommendation'],
  },
  {
    id: 'presentations',
    label: 'Presentations & Slides',
    description: 'AI-generated classroom slide decks with dynamic visual layouts and notes',
    icon: MonitorPlay,
    ids: ['presentation-generator', 'presentation-pro'],
  },
];

const SPOTLIGHT_TOOLS = [
  {
    id: 'lesson-forge',
    badge: '⭐ Most Popular',
    badgeColor: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
    tagline: 'End-to-end lesson plans with board work, rubrics & diagrams',
    gradient: 'from-teal-500/10 via-emerald-500/5 to-transparent dark:from-teal-500/20 dark:via-transparent',
  },
  {
    id: 'presentation-pro',
    badge: '✨ AI Deck Builder',
    badgeColor: 'bg-purple-100 text-purple-800 dark:bg-purple-950/50 dark:text-purple-300 border-purple-200 dark:border-purple-800/60',
    tagline: 'Multi-theme visual presentations with interactive slide outlines',
    gradient: 'from-purple-500/10 via-indigo-500/5 to-transparent dark:from-purple-500/20 dark:via-transparent',
  },
  {
    id: 'assessment-studio',
    badge: '🎯 Rigorous & Fast',
    badgeColor: 'bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-800/60',
    tagline: 'Quizzes, multi-tier tests, and complete answer keys in seconds',
    gradient: 'from-blue-500/10 via-cyan-500/5 to-transparent dark:from-blue-500/20 dark:via-transparent',
  },
];

const getToolIcon = (name: string, cls = "w-5 h-5") => {
  switch (name) {
    case 'book-open': return <BookOpen className={cls} />;
    case 'file-text': return <FileText className={cls} />;
    case 'table': return <Table className={cls} />;
    case 'magnet': return <Magnet className={cls} />;
    case 'edit-3': return <Edit3 className={cls} />;
    case 'monitor-play': return <MonitorPlay className={cls} />;
    case 'calendar-days': return <CalendarDays className={cls} />;
    case 'users': return <Users className={cls} />;
    case 'projector': return <Projector className={cls} />;
    default: return <LayoutDashboard className={cls} />;
  }
};

export default function DashboardPage() {
  const { user, userData } = useAuth();
  const [userName, setUserName] = useState<string>('Educator');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [toolScores, setToolScores] = useState<Record<string, number>>({});
  const [isPersonalized, setIsPersonalized] = useState(false);

  // Fetch this educator's personalized tool ranking, built from their like/dislike history.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    apiFetch('/api/tool-recommendations')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.recommendations) return;
        const scores: Record<string, number> = {};
        for (const rec of data.recommendations as { toolId: string; score: number }[]) {
          scores[rec.toolId] = rec.score;
        }
        setToolScores(scores);
        setIsPersonalized(!!data.personalized);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Stable sort: preserves original ordering for tools with equal (e.g. zero) score, only
  // reshuffling when there's an actual preference signal to act on.
  const byPersonalizedScore = (a: { id: string }, b: { id: string }) =>
    (toolScores[b.id] || 0) - (toolScores[a.id] || 0);

  // Fetch educator's actual name
  useEffect(() => {
    if (!user) return;

    // 1. Check verified userData name
    if (userData?.teacherName?.trim()) {
      // Mount-time sync of external state (storage / auth / props) — the effect runs once and settles.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUserName(userData.teacherName.trim().split(' ')[0]);
      return;
    }
    if (userData?.name?.trim() && !userData.name.toLowerCase().startsWith('skillizee') && userData.name.toLowerCase() !== 'admin') {
      setUserName(userData.name.trim().split(' ')[0]);
      return;
    }

    // 2. Try local settings
    try {
      const mockSettings = localStorage.getItem('mock_admin_settings');
      if (mockSettings) {
        const parsed = JSON.parse(mockSettings);
        if (parsed.teacherName && parsed.teacherName.trim()) {
          setUserName(parsed.teacherName.trim().split(' ')[0]);
          return;
        }
      }
    } catch {}

    // 3. Fetch Firestore profile
    if (user.uid && user.uid !== 'hardcoded-admin') {
      getUserProfile(user.uid).then(profile => {
        if (profile?.teacherName && profile.teacherName.trim()) {
          setUserName(profile.teacherName.trim().split(' ')[0]);
          return;
        }
        if (profile?.name && profile.name.trim() && !profile.name.toLowerCase().startsWith('skillizee') && profile.name.toLowerCase() !== 'admin') {
          setUserName(profile.name.trim().split(' ')[0]);
          return;
        }
        if (profile?.displayName && profile.displayName.trim() && !profile.displayName.toLowerCase().startsWith('skillizee') && profile.displayName.toLowerCase() !== 'admin') {
          setUserName(profile.displayName.trim().split(' ')[0]);
          return;
        }
      }).catch(() => {});
    }

    // 4. Clean user displayName (remove generic company name)
    if (user.displayName) {
      const cleaned = user.displayName
        .replace(/\b(skillizee|admin|products)\b/gi, '')
        .trim();
      if (cleaned) {
        setUserName(cleaned.split(' ')[0]);
        return;
      }
    }

    // 5. If user email has a formal name (e.g., "john.doe@..."), format nicely
    if (user.email) {
      const prefix = user.email.split('@')[0];
      if (prefix.includes('.')) {
        const first = prefix.split('.')[0];
        setUserName(first.charAt(0).toUpperCase() + first.slice(1).toLowerCase());
        return;
      }
    }

    setUserName('Educator');
  }, [user, userData]);

  // Initialize tutorial on first visit
  useEffect(() => {
    const hasSeenTutorial = localStorage.getItem('lessonforge_tutorial_seen');
    if (!hasSeenTutorial) {
      const driverObj = driver({
        showProgress: true,
        allowClose: false,
        smoothScroll: false,
        doneBtnText: 'Start Building',
        nextBtnText: 'Next',
        prevBtnText: 'Previous',
        steps: [
          {
            element: '#welcome-header',
            popover: {
              title: 'Welcome to LessonForge! 👋',
              description: 'This is your educator workspace. Let us show you how to generate high quality materials in seconds.',
              side: "bottom",
              align: 'start'
            }
          },
          {
            element: '#tool-card-0',
            popover: {
              title: '1. Select a Forge',
              description: 'Click any tool card to launch the AI generator. For example, LessonForge for complete structured lessons.',
              side: "bottom",
              align: 'start'
            }
          },
          {
            element: '#how-to-use',
            popover: {
              title: '2. Check Exemplar Blueprints',
              description: 'Explore the blueprint section to copy high-yield prompts and learn best practices for standard-aligned outputs.',
              side: "top",
              align: 'start'
            }
          },
        ],
        onDestroyStarted: () => {
          const scrollContainer = document.getElementById('dashboard-scroll');
          if (scrollContainer) scrollContainer.removeEventListener('scroll', handleScroll);
          localStorage.setItem('lessonforge_tutorial_seen', 'true');
          driverObj.destroy();
        }
      });

      const handleScroll = () => {
        if (driverObj.isActive()) {
          driverObj.refresh();
        }
      };

      setTimeout(() => {
        driverObj.drive();
        const scrollContainer = document.getElementById('dashboard-scroll');
        if (scrollContainer) {
          scrollContainer.addEventListener('scroll', handleScroll, { passive: true });
        }
      }, 500);
    }
  }, []);

  const triggerTutorial = () => {
    localStorage.removeItem('lessonforge_tutorial_seen');
    window.location.reload();
  };

  const isToolAllowed = (toolId: string) => {
    const isRootAdmin = user?.email && ['pa1@skillizee.io', 'pa2@skillizee.io', 'aarna@cambridgecourtgroup.com', 'tech@skillizee.io', 'pm@skillizee.io'].includes(user.email.toLowerCase());
    if (isRootAdmin || userData?.role === 'superadmin') return true;
    if (toolId === 'presentation-pro') {
      const allowedEmails = ['pa1@skillizee.io', 'pa2@skillizee.io', 'aarna@cambridgecourtgroup.com', 'tech@skillizee.io', 'pm@skillizee.io'];
      if (user?.email && allowedEmails.includes(user.email.toLowerCase())) return true;
    }
    if (userData?.allowedTools) {
      return userData.allowedTools.includes(toolId);
    }
    return userData?.role === 'admin';
  };

  const toolMap = useMemo(() => new Map(toolsConfig.map(t => [t.id, t])), []);

  // Filter tools based on query & category
  const filteredTools = useMemo(() => {
    return toolsConfig.filter(tool => {
      if (!isToolAllowed(tool.id)) return false;
      if (tool.hidden) return false;

      const matchesSearch = searchQuery.trim() === '' ||
        tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.id.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (selectedCategory === 'all') return true;

      const cat = CATEGORIES.find(c => c.id === selectedCategory);
      return cat ? cat.ids.includes(tool.id) : true;
    }).sort(byPersonalizedScore);
  }, [searchQuery, selectedCategory, userData, user, toolScores]);

  const copyPromptToClipboard = (promptText: string, id: string) => {
    navigator.clipboard.writeText(promptText);
    setCopiedPromptId(id);
    setTimeout(() => {
      setCopiedPromptId(null);
    }, 2000);
  };

  let globalCardIndex = 0;

  return (
    <div
      id="dashboard-scroll"
      className="h-full overflow-y-auto bg-slate-50/50 dark:bg-[#0F1117] text-slate-900 dark:text-slate-100 flex flex-col"
    >
      <div className="max-w-7xl mx-auto w-full p-6 md:p-8 lg:p-10 space-y-8">
        {/* Top Hero Banner */}
        <div className="relative rounded-3xl bg-gradient-to-br from-teal-900 via-teal-800 to-slate-900 text-white p-8 md:p-10 overflow-hidden shadow-xl border border-teal-700/30">
          {/* Background Ambient Elements */}
          <div className="absolute top-0 right-0 -mt-8 -mr-8 w-80 h-80 bg-teal-400/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 -mb-12 w-64 h-64 bg-amber-400/10 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div id="welcome-header" className="space-y-2.5 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-medium text-teal-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                <span>Next-Gen Educator AI Suite</span>
              </div>
              <h1 className="text-3xl md:text-4xl font-bold font-[var(--font-heading)] tracking-tight text-white">
                Welcome back, {userName || 'Educator'} 👋
              </h1>
              <p className="text-sm md:text-base text-teal-100/85 leading-relaxed">
                Design engaging curriculum, instant assessments, rubrics, and interactive presentations with standard-aligned intelligence.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                onClick={triggerTutorial}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold backdrop-blur-md border border-white/20 transition-all shadow-sm"
              >
                <HelpCircle className="w-4 h-4 text-teal-300" />
                <span>Replay Tutorial</span>
              </button>
              <Link
                href="/history"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-white text-xs font-semibold transition-all shadow-md hover:shadow-teal-500/25"
              >
                <HistoryIcon className="w-4 h-4" />
                <span>My History</span>
              </Link>
            </div>
          </div>

          {/* Quick Stat Badges */}
          <div className="relative z-10 mt-8 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-3 border border-white/5">
              <p className="text-[11px] text-teal-200/70 uppercase tracking-wider font-semibold">Available Tools</p>
              <p className="text-lg font-bold text-white mt-0.5">{toolsConfig.length} Specialized AI Forges</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-3 border border-white/5">
              <p className="text-[11px] text-teal-200/70 uppercase tracking-wider font-semibold">Curriculum Standards</p>
              <p className="text-lg font-bold text-white mt-0.5">CBSE, ICSE, NGSS, CCSS</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-3 border border-white/5">
              <p className="text-[11px] text-teal-200/70 uppercase tracking-wider font-semibold">Supported Languages</p>
              <p className="text-lg font-bold text-white mt-0.5">English, Hindi & 5+ more</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm rounded-xl p-3 border border-white/5">
              <p className="text-[11px] text-teal-200/70 uppercase tracking-wider font-semibold">Export Ready</p>
              <p className="text-lg font-bold text-white mt-0.5">PDF, DOCX, PPTX & Print</p>
            </div>
          </div>
        </div>

        {/* Flagship Spotlight Cards */}
        <div className="space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 tracking-tight">
                Flagship Forges
              </h2>
            </div>
            <span className="text-xs text-slate-400 font-medium">Quick-launch top teaching tools</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SPOTLIGHT_TOOLS.map(spotlight => {
              const tool = toolMap.get(spotlight.id);
              if (!tool || !isToolAllowed(tool.id)) return null;

              return (
                <Link
                  key={spotlight.id}
                  href={`/tools/${tool.id}`}
                  className="group relative rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 overflow-hidden flex flex-col justify-between"
                >
                  <div className={`absolute inset-0 bg-gradient-to-br ${spotlight.gradient} opacity-70 group-hover:opacity-100 transition-opacity`} />
                  
                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-[var(--lf-primary)] flex items-center justify-center group-hover:scale-110 group-hover:bg-[var(--lf-primary)] group-hover:text-white transition-all shadow-sm">
                        {getToolIcon(tool.iconName, "w-5 h-5")}
                      </div>
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${spotlight.badgeColor}`}>
                        {spotlight.badge}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-[var(--lf-primary)] transition-colors">
                        {tool.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {spotlight.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="relative z-10 pt-4 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300">
                      Launch Generator
                    </span>
                    <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 group-hover:bg-[var(--lf-primary)] group-hover:text-white flex items-center justify-center text-slate-600 dark:text-slate-300 transition-colors">
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Command Search & Category Filters */}
        <div className="space-y-4 pt-2">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            {/* Search Input */}
            <div className="relative flex-1 max-w-lg">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search tools by name, topic, or format..."
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs md:text-sm text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--lf-primary)] focus:border-transparent transition-all shadow-sm"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 custom-scrollbar">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 ${
                  selectedCategory === 'all'
                    ? 'bg-[var(--lf-primary)] text-white shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                All Tools ({toolsConfig.filter(t => isToolAllowed(t.id)).length})
              </button>

              {CATEGORIES.map(category => {
                const count = category.ids.filter(id => {
                  const t = toolMap.get(id);
                  return t && isToolAllowed(t.id) && !t.hidden;
                }).length;

                if (count === 0) return null;

                const isSelected = selectedCategory === category.id;
                return (
                  <button
                    key={category.id}
                    onClick={() => setSelectedCategory(category.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all shrink-0 flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-[var(--lf-primary)] text-white shadow-sm'
                        : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{category.label}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tools Section Grouped or Filtered */}
        {selectedCategory === 'all' && searchQuery.trim() === '' ? (
          // Grouped by categories when viewing all
          <div className="space-y-10">
            {CATEGORIES.map(category => {
              const visibleTools = category.ids
                .map(id => toolMap.get(id))
                .filter(t => t && isToolAllowed(t.id) && !t.hidden)
                .sort((a, b) => (toolScores[b?.id || ''] || 0) - (toolScores[a?.id || ''] || 0));

              if (visibleTools.length === 0) return null;

              const topRecommendedId =
                isPersonalized && visibleTools.length > 1 && (toolScores[visibleTools[0]?.id || ''] || 0) > 0.05
                  ? visibleTools[0]?.id
                  : null;

              return (
                <div key={category.id} className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-[var(--lf-primary)] flex items-center justify-center">
                        <category.icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 tracking-tight">
                          {category.label}
                        </h2>
                        <p className="text-xs text-slate-400 hidden sm:block">
                          {category.description}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-full">
                      {visibleTools.length} {visibleTools.length === 1 ? 'tool' : 'tools'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {visibleTools.map(tool => {
                      if (!tool) return null;
                      const cardIndex = globalCardIndex++;
                      return (
                        <Link
                          id={`tool-card-${cardIndex}`}
                          key={tool.id}
                          href={`/tools/${tool.id}`}
                          className="group relative bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm hover:shadow-lg hover:border-[var(--lf-primary)]/50 dark:hover:border-teal-600/50 transition-all duration-200 flex flex-col justify-between"
                        >
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-900/20 text-[var(--lf-primary)] group-hover:bg-[var(--lf-primary)] group-hover:text-white flex items-center justify-center transition-colors">
                                {getToolIcon(tool.iconName, "w-5 h-5")}
                              </div>
                              {tool.id === topRecommendedId ? (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 flex items-center gap-1">
                                  <Star className="w-2.5 h-2.5 fill-current" /> For You
                                </span>
                              ) : (
                                <span className="text-[11px] font-medium text-slate-400 group-hover:text-[var(--lf-primary)] flex items-center gap-1 transition-colors">
                                  Launch <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                                </span>
                              )}
                            </div>

                            <div>
                              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm md:text-base leading-snug group-hover:text-[var(--lf-primary)] transition-colors">
                                {tool.name}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed line-clamp-2 font-normal">
                                {tool.description}
                              </p>
                            </div>
                          </div>

                          {tool.exemplarInputs && (
                            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                              <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium truncate">
                                <Zap className="w-3 h-3 text-amber-500 shrink-0" />
                                <span className="truncate">
                                  {tool.exemplarInputs.grade || tool.exemplarInputs.gradeLevel ? `${tool.exemplarInputs.grade || tool.exemplarInputs.gradeLevel} • ` : ''}
                                  {tool.exemplarInputs.topic ? `${String(tool.exemplarInputs.topic).substring(0, 35)}...` : 'Ready to customize'}
                                </span>
                              </div>
                            </div>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          // Filtered list view
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400 font-medium px-1">
              <span>Showing {filteredTools.length} matching tools</span>
            </div>

            {filteredTools.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
                <Search className="w-8 h-8 text-slate-400 mx-auto" />
                <h3 className="font-bold text-slate-700 dark:text-slate-200">No tools found</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  Try searching for general keywords like &quot;lesson&quot;, &quot;rubric&quot;, &quot;worksheet&quot;, or &quot;presentation&quot;.
                </p>
                <button
                  onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }}
                  className="mt-2 text-xs font-bold text-[var(--lf-primary)] hover:underline"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredTools.map(tool => {
                  const cardIndex = globalCardIndex++;
                  return (
                    <Link
                      id={`tool-card-${cardIndex}`}
                      key={tool.id}
                      href={`/tools/${tool.id}`}
                      className="group relative bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm hover:shadow-lg hover:border-[var(--lf-primary)]/50 dark:hover:border-teal-600/50 transition-all duration-200 flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-900/20 text-[var(--lf-primary)] group-hover:bg-[var(--lf-primary)] group-hover:text-white flex items-center justify-center transition-colors">
                            {getToolIcon(tool.iconName, "w-5 h-5")}
                          </div>
                          <span className="text-[11px] font-medium text-slate-400 group-hover:text-[var(--lf-primary)] flex items-center gap-1 transition-colors">
                            Launch <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                          </span>
                        </div>

                        <div>
                          <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm md:text-base leading-snug group-hover:text-[var(--lf-primary)] transition-colors">
                            {tool.name}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed line-clamp-2 font-normal">
                            {tool.description}
                          </p>
                        </div>
                      </div>

                      {tool.exemplarInputs && (
                        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium truncate">
                            <Zap className="w-3 h-3 text-amber-500 shrink-0" />
                            <span className="truncate">
                              {tool.exemplarInputs.grade || tool.exemplarInputs.gradeLevel ? `${tool.exemplarInputs.grade || tool.exemplarInputs.gradeLevel} • ` : ''}
                              {tool.exemplarInputs.topic ? `${String(tool.exemplarInputs.topic).substring(0, 35)}...` : 'Ready to customize'}
                            </span>
                          </div>
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* How to Use / Prompt Blueprints Showcase */}
        <div id="how-to-use" className="mt-12 pt-8 border-t border-slate-200 dark:border-slate-800 space-y-6 pb-12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--lf-primary)] uppercase tracking-wider mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Quality Blueprints</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                How to Get 10x Better Results 🚀
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
              High quality prompts yield rigorous, curriculum-aligned outputs. Click copy on any blueprint to try it instantly.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {toolsConfig.slice(0, 6).map((tool, index) => {
              const inputs = tool.exemplarInputs || {};
              let promptText = "";
              if (inputs.grade || inputs.gradeLevel) promptText += `Grade: ${inputs.grade || inputs.gradeLevel}. `;
              if (inputs.topic) promptText += `Topic: ${inputs.topic}. `;
              if (inputs.standardObjective) promptText += `Objective: ${inputs.standardObjective}. `;
              if (inputs.additionalCriteria) promptText += `Criteria: ${inputs.additionalCriteria}. `;
              if (!promptText) {
                const vals = Object.values(inputs).filter(v => typeof v === 'string');
                promptText = vals.join(' | ').substring(0, 120);
              }

              const isCopied = copiedPromptId === tool.id;

              return (
                <div
                  key={`blueprint-${tool.id}`}
                  className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-[var(--lf-primary)] text-white flex items-center justify-center text-[10px] font-bold">
                          {index + 1}
                        </span>
                        <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                          {tool.name}
                        </h3>
                      </div>
                      <Link
                        href={`/tools/${tool.id}`}
                        className="text-[11px] font-semibold text-[var(--lf-primary)] hover:underline flex items-center gap-0.5"
                      >
                        Try Forge →
                      </Link>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {tool.description}
                    </p>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3.5 border border-slate-100 dark:border-slate-800/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Exemplar Blueprint
                      </span>
                      <button
                        onClick={() => copyPromptToClipboard(promptText.trim(), tool.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-[var(--lf-primary)] dark:text-slate-400 transition-colors"
                        title="Copy blueprint prompt"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" />
                            <span className="text-emerald-500">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 italic leading-relaxed line-clamp-3">
                      &quot;{promptText.trim()}&quot;
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
