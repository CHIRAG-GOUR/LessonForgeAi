"use client";

import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { toolsConfig } from '@/config/tools';
import { useAuth } from '@/lib/firebase/AuthContext';
import {
  BookOpen,
  FileText,
  LayoutDashboard,
  Settings,
  History, Images,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  CalendarDays,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Rocket,
  CheckSquare,
  FileSpreadsheet,
  LayoutGrid,
  GraduationCap,
  SpellCheck,
  Award,
  Presentation,
  Wand2,
  PenTool,
  Flame,
  ArrowUpRight
} from 'lucide-react';
import { useState, useEffect, useRef } from 'react';

interface ToolCategory {
  id: string;
  label: string;
  icon: LucideIcon;
  accentColor: string;
  accentBg: string;
  ids: string[];
}

const CATEGORIES: ToolCategory[] = [
  {
    id: 'lesson-planning',
    label: 'Lesson Planning',
    icon: BookOpen,
    accentColor: 'text-teal-600 dark:text-teal-400',
    accentBg: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
    ids: ['lesson-forge', 'unit-plan-generator', 'project-based-learning'],
  },
  {
    id: 'assessment-worksheets',
    label: 'Assessments',
    icon: CheckSquare,
    accentColor: 'text-blue-600 dark:text-blue-400',
    accentBg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    ids: ['assessment-studio', 'worksheet-generator', 'rubric-builder'],
  },
  {
    id: 'content-writing',
    label: 'Content & Writing',
    icon: PenTool,
    accentColor: 'text-amber-600 dark:text-amber-400',
    accentBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    ids: ['academic-content', 'lesson-hook', 'text-proofreader', 'letter-of-recommendation'],
  },
  {
    id: 'presentations',
    label: 'Presentations',
    icon: Presentation,
    accentColor: 'text-purple-600 dark:text-purple-400',
    accentBg: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
    ids: ['presentation-generator', 'presentation-pro'],
  },
];

const TOOL_META: Record<string, { icon: LucideIcon; color: string; bg: string; shortName: string; isPro?: boolean }> = {
  'lesson-forge': {
    icon: BookOpen,
    color: 'text-teal-600 dark:text-teal-400',
    bg: 'bg-teal-50 dark:bg-teal-950/40',
    shortName: 'LessonForge'
  },
  'unit-plan-generator': {
    icon: CalendarDays,
    color: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    shortName: 'Unit Plan Generator'
  },
  'project-based-learning': {
    icon: Rocket,
    color: 'text-cyan-600 dark:text-cyan-400',
    bg: 'bg-cyan-50 dark:bg-cyan-950/40',
    shortName: 'Project-Based Learning'
  },
  'assessment-studio': {
    icon: CheckSquare,
    color: 'text-blue-600 dark:text-blue-400',
    bg: 'bg-blue-50 dark:bg-blue-950/40',
    shortName: 'Assessment Studio'
  },
  'worksheet-generator': {
    icon: FileSpreadsheet,
    color: 'text-indigo-600 dark:text-indigo-400',
    bg: 'bg-indigo-50 dark:bg-indigo-950/40',
    shortName: 'Worksheet Generator'
  },
  'rubric-builder': {
    icon: LayoutGrid,
    color: 'text-violet-600 dark:text-violet-400',
    bg: 'bg-violet-50 dark:bg-violet-950/40',
    shortName: 'Rubric Builder'
  },
  'academic-content': {
    icon: GraduationCap,
    color: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    shortName: 'Academic Content'
  },
  'lesson-hook': {
    icon: Flame,
    color: 'text-orange-600 dark:text-orange-400',
    bg: 'bg-orange-50 dark:bg-orange-950/40',
    shortName: 'Lesson Hook'
  },
  'text-proofreader': {
    icon: SpellCheck,
    color: 'text-rose-600 dark:text-rose-400',
    bg: 'bg-rose-50 dark:bg-rose-950/40',
    shortName: 'Text Proofreader'
  },
  'letter-of-recommendation': {
    icon: Award,
    color: 'text-yellow-600 dark:text-yellow-400',
    bg: 'bg-yellow-50 dark:bg-yellow-950/40',
    shortName: 'Letter of Recommendation'
  },
  'presentation-generator': {
    icon: Presentation,
    color: 'text-purple-600 dark:text-purple-400',
    bg: 'bg-purple-50 dark:bg-purple-950/40',
    shortName: 'Presentation Generator'
  },
  'presentation-pro': {
    icon: Wand2,
    color: 'text-amber-500 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    shortName: 'Presentation Builder',
    isPro: true
  }
};

export default function Sidebar() {
  const pathname = usePathname();
  const { user, userData, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    // Seeded from storage in the initializer so the sidebar never renders expanded for a frame
    // before snapping closed.
    if (typeof window === 'undefined') return false;
    try {
      return localStorage.getItem('lessonforge_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
    'lesson-planning': true,
    'assessment-worksheets': true,
    'content-writing': true,
    'presentations': true,
  });
  const [activeFlyout, setActiveFlyout] = useState<string | null>(null);
  const flyoutTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Restore collapsed preference


  // Auto-expand category containing active tool
  useEffect(() => {
    CATEGORIES.forEach(cat => {
      const hasActiveChild = cat.ids.some(id => pathname.startsWith(`/tools/${id}`));
      if (hasActiveChild) {
        setOpenCategories(prev => ({ ...prev, [cat.id]: true }));
      }
    });
  }, [pathname]);

  const isSuperAdmin = user?.email && ['pa1@skillizee.io', 'pa2@skillizee.io', 'aarna@cambridgecourtgroup.com', 'tech@skillizee.io', 'pm@skillizee.io'].includes(user.email.toLowerCase());
  const isAdminOrSuper = isSuperAdmin || userData?.role === 'superadmin' || userData?.role === 'admin' || userData?.role === 'subadmin';

  const toggleCollapse = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('lessonforge_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
    setActiveFlyout(null);
  };

  const toggleCategory = (catId: string) => {
    setOpenCategories(prev => ({
      ...prev,
      [catId]: !prev[catId],
    }));
  };

  const handleFlyoutEnter = (catId: string) => {
    if (!isCollapsed) return;
    if (flyoutTimeoutRef.current) clearTimeout(flyoutTimeoutRef.current);
    setActiveFlyout(catId);
  };

  const handleFlyoutLeave = () => {
    if (!isCollapsed) return;
    flyoutTimeoutRef.current = setTimeout(() => {
      setActiveFlyout(null);
    }, 150);
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  const isToolAllowed = (toolId: string) => {
    if (isSuperAdmin || userData?.role === 'superadmin') return true;
    if (toolId === 'presentation-pro') {
      const allowedEmails = ['pa1@skillizee.io', 'pa2@skillizee.io', 'aarna@cambridgecourtgroup.com', 'tech@skillizee.io', 'pm@skillizee.io'];
      if (user?.email && allowedEmails.includes(user.email.toLowerCase())) return true;
    }
    if (userData?.allowedTools) {
      return userData.allowedTools.includes(toolId);
    }
    return userData?.role === 'admin';
  };

  const toolMap = new Map(toolsConfig.map(t => [t.id, t]));

  // Display educator name
  const displayName = userData?.teacherName || userData?.name || user?.displayName || 'Educator';

  // Collapsed Sidebar View
  const renderCollapsedSidebar = () => (
    <div className="flex flex-col h-full items-center py-3 select-none justify-between">
      {/* Top Section */}
      <div className="flex flex-col items-center space-y-3 w-full">
        {/* Expand / Logo Button */}
        <button
          onClick={toggleCollapse}
          className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white flex items-center justify-center font-bold shadow-sm hover:shadow-md hover:scale-105 transition-all group relative"
          title="Expand sidebar"
        >
          <span className="text-xs font-black tracking-tighter">LF</span>
          <div className="absolute inset-0 rounded-xl bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
            <PanelLeftOpen className="w-4 h-4 text-white" />
          </div>
        </button>

        <div className="w-8 h-px bg-slate-200 dark:bg-slate-800 my-1" />

        {/* Dashboard Icon */}
        <Link
          href="/dashboard"
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
            isActive('/dashboard') && pathname === '/dashboard'
              ? 'bg-teal-500/15 text-[var(--lf-primary)] font-bold shadow-xs'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
          }`}
          title="Dashboard"
        >
          <LayoutDashboard className="w-4 h-4" />
        </Link>

        {/* Categories Icon List with Hover Flyout */}
        <div className="flex flex-col items-center space-y-2 w-full pt-1">
          {CATEGORIES.map(category => {
            const visibleTools = category.ids
              .map(id => toolMap.get(id))
              .filter(t => t && isToolAllowed(t.id) && !t.hidden);

            if (visibleTools.length === 0) return null;
            const hasActiveTool = visibleTools.some(t => t && isActive(`/tools/${t.id}`));
            const isFlyoutOpen = activeFlyout === category.id;
            const CategoryIcon = category.icon;

            return (
              <div
                key={category.id}
                className="relative flex justify-center w-full"
                // Ref is read inside an event handler, not during render.
                // eslint-disable-next-line react-hooks/refs
                onMouseEnter={() => handleFlyoutEnter(category.id)}
                onMouseLeave={handleFlyoutLeave}
              >
                <button
                  onClick={() => toggleCollapse()}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all relative ${
                    hasActiveTool
                      ? 'bg-teal-50 dark:bg-teal-950/40 text-[var(--lf-primary)] ring-1 ring-teal-500/30'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                  }`}
                  title={category.label}
                >
                  <CategoryIcon className="w-4 h-4" />
                  {hasActiveTool && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--lf-primary)] absolute top-2 right-2" />
                  )}
                </button>

                {/* Floating Flyout Menu */}
                {isFlyoutOpen && (
                  <div className="absolute left-full ml-3 top-0 z-50 w-60 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-2 animate-in fade-in zoom-in-95 duration-150">
                    <div className="px-2.5 py-1.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200">{category.label}</span>
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                        {visibleTools.length}
                      </span>
                    </div>
                    <div className="py-1 space-y-0.5">
                      {visibleTools.map(tool => {
                        if (!tool) return null;
                        const meta = TOOL_META[tool.id] || { icon: FileText, color: 'text-slate-500', bg: 'bg-slate-50', shortName: tool.name };
                        const ToolIcon = meta.icon;
                        const isToolActive = isActive(`/tools/${tool.id}`);

                        return (
                          <Link
                            key={tool.id}
                            href={`/tools/${tool.id}`}
                            onClick={() => setActiveFlyout(null)}
                            className={`flex items-center justify-between px-2.5 py-1.5 text-xs rounded-xl transition-all ${
                              isToolActive
                                ? 'bg-teal-50 dark:bg-teal-950/40 text-[var(--lf-primary)] font-bold'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <ToolIcon className={`w-3.5 h-3.5 ${meta.color} shrink-0`} />
                              <span className="truncate text-[11px]">{meta.shortName}</span>
                            </div>
                            {meta.isPro && (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white shrink-0 shadow-2xs">
                                PRO
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Section */}
      <div className="flex flex-col items-center space-y-2 w-full pt-3 border-t border-slate-200 dark:border-slate-800">
        <Link
          href="/vault"
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
            isActive('/vault')
              ? 'bg-teal-500/15 text-[var(--lf-primary)]'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
          }`}
          title="Shared Diagram Vault"
        >
          <Images className="w-4 h-4" />
        </Link>

        <Link
          href="/history"
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
            isActive('/history')
              ? 'bg-teal-500/15 text-[var(--lf-primary)]'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
          }`}
          title="History"
        >
          <History className="w-4 h-4" />
        </Link>

        {isAdminOrSuper && (
          <Link
            href="/admin"
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
              isActive('/admin')
                ? 'bg-amber-500/15 text-amber-600'
                : 'text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30'
            }`}
            title="Admin Command Center"
          >
            <ShieldCheck className="w-4 h-4" />
          </Link>
        )}

        <button
          onClick={signOut}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  // Expanded Sidebar View
  const renderExpandedSidebar = () => (
    <div className="flex flex-col h-full select-none justify-between">
      {/* Header & Logo */}
      <div>
        <div className="p-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center text-white font-bold shadow-xs group-hover:scale-105 transition-transform">
              <span className="text-xs font-black tracking-tight">LF</span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-slate-900 dark:text-white tracking-tight leading-none">
                LessonForge
              </span>
              <span className="text-[9px] font-bold text-teal-600 dark:text-teal-400 uppercase tracking-widest mt-1">
                AI Workspace
              </span>
            </div>
          </Link>

          <button
            onClick={toggleCollapse}
            className="hidden md:flex p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Navigation Area */}
        <div className="py-3 px-3 space-y-1.5 overflow-y-auto max-h-[calc(100vh-140px)] custom-scrollbar">
          
          {/* Main Dashboard Link */}
          <Link
            href="/dashboard"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition-all ${
              isActive('/dashboard') && pathname === '/dashboard'
                ? 'bg-teal-50 dark:bg-teal-950/40 text-[var(--lf-primary)] ring-1 ring-teal-500/30 font-bold shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <LayoutDashboard className={`w-4 h-4 ${isActive('/dashboard') && pathname === '/dashboard' ? 'text-[var(--lf-primary)]' : 'text-slate-400'}`} />
              <span>Dashboard</span>
            </div>
          </Link>

          {/* Section Divider */}
          <div className="pt-2 pb-1 px-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">AI Forges & Tools</p>
          </div>

          {/* Categories Accordion */}
          <div className="space-y-1">
            {CATEGORIES.map(category => {
              const visibleTools = category.ids
                .map(id => toolMap.get(id))
                .filter(t => t && isToolAllowed(t.id) && !t.hidden);

              if (visibleTools.length === 0) return null;
              const isCatOpen = openCategories[category.id] ?? false;
              const hasActiveTool = visibleTools.some(t => t && isActive(`/tools/${t.id}`));
              const CategoryIcon = category.icon;

              return (
                <div key={category.id} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.id)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-semibold rounded-xl transition-all group ${
                      hasActiveTool
                        ? 'text-slate-900 dark:text-white bg-slate-50 dark:bg-slate-800/40'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`p-1 rounded-lg ${category.accentBg} transition-transform group-hover:scale-105`}>
                        <CategoryIcon className="w-3.5 h-3.5" />
                      </div>
                      <span className="truncate text-xs font-bold">{category.label}</span>
                    </div>

                    <div className="flex items-center gap-1.5 text-slate-400">
                      <span className="text-[10px] px-1.5 py-0.2 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-full font-bold">
                        {visibleTools.length}
                      </span>
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isCatOpen ? 'rotate-0' : '-rotate-90'}`} />
                    </div>
                  </button>

                  {isCatOpen && (
                    <div className="pl-3 pr-1 space-y-0.5 ml-2 border-l border-slate-100 dark:border-slate-800/80 py-0.5">
                      {visibleTools.map(tool => {
                        if (!tool) return null;
                        const isToolActive = isActive(`/tools/${tool.id}`);
                        const meta = TOOL_META[tool.id] || { icon: FileText, color: 'text-slate-500', bg: 'bg-slate-50', shortName: tool.name };
                        const ToolIcon = meta.icon;

                        return (
                          <Link
                            key={tool.id}
                            href={`/tools/${tool.id}`}
                            onClick={() => setMobileOpen(false)}
                            title={tool.name}
                            className={`flex items-center justify-between px-2.5 py-1.5 text-xs font-medium rounded-xl transition-all group ${
                              isToolActive
                                ? 'bg-teal-50 dark:bg-teal-950/40 text-[var(--lf-primary)] font-bold shadow-2xs'
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 pr-1">
                              <ToolIcon className={`w-3.5 h-3.5 shrink-0 ${isToolActive ? 'text-[var(--lf-primary)]' : meta.color}`} />
                              <span className="truncate text-[11px] leading-tight">
                                {meta.shortName}
                              </span>
                            </div>

                            {meta.isPro && (
                              <span className="text-[9px] font-black px-1.5 py-0.2 rounded-md bg-gradient-to-r from-amber-500 to-orange-500 text-white shrink-0 tracking-wider shadow-2xs">
                                PRO
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Section Divider */}
          <div className="pt-3 pb-1 px-3">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Account & System</p>
          </div>

          <Link
            href="/vault"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-3 py-2 text-xs font-medium rounded-xl transition-all ${
              isActive('/vault')
                ? 'bg-teal-50 dark:bg-teal-950/40 text-[var(--lf-primary)] font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Images className="w-4 h-4 mr-2.5 text-slate-400 shrink-0" />
            <span>Diagram Vault</span>
          </Link>

          <Link
            href="/history"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-3 py-2 text-xs font-medium rounded-xl transition-all ${
              isActive('/history')
                ? 'bg-teal-50 dark:bg-teal-950/40 text-[var(--lf-primary)] font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <History className="w-4 h-4 mr-2.5 text-slate-400 shrink-0" />
            <span>Generation History</span>
          </Link>

          <Link
            href="/settings"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-3 py-2 text-xs font-medium rounded-xl transition-all ${
              isActive('/settings')
                ? 'bg-teal-50 dark:bg-teal-950/40 text-[var(--lf-primary)] font-bold'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4 mr-2.5 text-slate-400 shrink-0" />
            <span>Profile & Settings</span>
          </Link>

          {isAdminOrSuper && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between px-3 py-2 text-xs font-medium rounded-xl transition-all ${
                isActive('/admin')
                  ? 'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-bold ring-1 ring-purple-500/30'
                  : 'text-purple-700 dark:text-purple-400 bg-purple-50/50 dark:bg-purple-950/20 hover:bg-purple-100/60 dark:hover:bg-purple-900/30'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
                <span className="font-bold">Admin Console</span>
              </div>
              <ArrowUpRight className="w-3.5 h-3.5 text-purple-500 opacity-70" />
            </Link>
          )}
        </div>
      </div>

      {/* User Profile Footer */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center min-w-0 gap-2.5">
            {user?.photoURL ? (
              <Image
                src={user.photoURL}
                alt=""
                width={32}
                height={32}
                className="w-8 h-8 rounded-full shrink-0 border border-slate-200 dark:border-slate-700 object-cover"
                unoptimized
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-teal-600 text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-2xs">
                {displayName[0]?.toUpperCase() || 'E'}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate leading-tight">
                {displayName}
              </p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate leading-tight mt-0.5">
                {user?.email || ''}
              </p>
            </div>
          </div>

          <button
            onClick={signOut}
            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors shrink-0"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Hamburger Button */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm text-slate-700 dark:text-slate-300"
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/40 z-30 backdrop-blur-xs transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <aside
        className={`md:hidden fixed top-0 left-0 h-full w-72 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 z-40 transform transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        } flex flex-col shadow-2xl`}
      >
        {renderExpandedSidebar()}
      </aside>

      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex h-screen border-r border-slate-100 dark:border-slate-800/80 bg-white dark:bg-slate-950 flex-col shrink-0 relative z-20 transition-all duration-300 ease-in-out ${
          isCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {isCollapsed ? renderCollapsedSidebar() : renderExpandedSidebar()}
      </aside>
    </>
  );
}
