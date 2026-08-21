"use client";

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { toolsConfig } from '@/config/tools';
import { useAuth } from '@/lib/firebase/AuthContext';
import {
  BookOpen, FileText, Table, LayoutDashboard, Settings, History,
  Menu, X, LogOut, ShieldCheck, Magnet, Edit3, MonitorPlay,
  CalendarDays, Users, Projector, ChevronDown, ChevronRight,
  PanelLeftClose, PanelLeftOpen, Sparkles
} from 'lucide-react';
import { useState, useEffect } from 'react';

interface ToolCategory {
  id: string;
  label: string;
  iconName: string;
  ids: string[];
}

const CATEGORIES: ToolCategory[] = [
  {
    id: 'lesson-planning',
    label: 'Lesson Planning',
    iconName: 'book-open',
    ids: ['lesson-forge', 'unit-plan-generator', 'project-based-learning'],
  },
  {
    id: 'assessment-worksheets',
    label: 'Assessments',
    iconName: 'file-text',
    ids: ['assessment-studio', 'worksheet-generator', 'rubric-builder'],
  },
  {
    id: 'content-writing',
    label: 'Content & Writing',
    iconName: 'edit-3',
    ids: ['academic-content', 'lesson-hook', 'text-proofreader', 'letter-of-recommendation'],
  },
  {
    id: 'presentations',
    label: 'Presentations',
    iconName: 'monitor-play',
    ids: ['presentation-generator', 'presentation-pro'],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, userData, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
    'lesson-planning': true,
    'assessment-worksheets': true,
    'content-writing': false,
    'presentations': false,
  });
  const [activeFlyout, setActiveFlyout] = useState<string | null>(null);

  // Restore collapsed preference
  useEffect(() => {
    try {
      const saved = localStorage.getItem('lessonforge_sidebar_collapsed');
      if (saved !== null) {
        setIsCollapsed(saved === 'true');
      }
    } catch {}
  }, []);

  // Auto-expand category containing active tool
  useEffect(() => {
    CATEGORIES.forEach(cat => {
      const hasActiveChild = cat.ids.some(id => pathname.startsWith(`/tools/${id}`));
      if (hasActiveChild) {
        setOpenCategories(prev => ({ ...prev, [cat.id]: true }));
      }
    });
  }, [pathname]);

  // Close sidebar on tool page for maximum workspace
  const isToolPage = pathname.startsWith('/tools/');
  if (isToolPage) return null;

  const isSuperAdmin = user?.email && ['pa1@skillizee.io', 'aarna@cambridgecourtgroup.com', 'tech@skillizee.io', 'pm@skillizee.io'].includes(user.email.toLowerCase());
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

  const getIcon = (name: string, cls = "w-5 h-5") => {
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

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  const isToolAllowed = (toolId: string) => {
    const isSuper = isSuperAdmin || userData?.role === 'superadmin';
    if (toolId === 'presentation-pro') {
      const allowedEmails = ['pa1@skillizee.io', 'aarna@cambridgecourtgroup.com', 'tech@skillizee.io', 'pm@skillizee.io'];
      return (user?.email && allowedEmails.includes(user.email.toLowerCase())) || isSuper;
    }
    return isSuper || (userData?.allowedTools && userData.allowedTools.includes(toolId));
  };

  const toolMap = new Map(toolsConfig.map(t => [t.id, t]));

  // Collapsed Sidebar View
  const renderCollapsedSidebar = () => (
    <div className="flex flex-col h-full items-center py-3 select-none justify-between">
      {/* Top Section */}
      <div className="flex flex-col items-center space-y-3 w-full">
        {/* Expand / Logo Button */}
        <button
          onClick={toggleCollapse}
          className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white flex items-center justify-center font-bold shadow-md hover:scale-105 transition-all group relative"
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
          title="Dashboard"
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
            isActive('/dashboard') && pathname === '/dashboard'
              ? 'bg-teal-50 dark:bg-teal-950/40 text-[var(--lf-primary)] ring-1 ring-teal-500/30'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
          }`}
        >
          <LayoutDashboard className="w-5 h-5" />
        </Link>

        {/* Categories Flyout Buttons */}
        {CATEGORIES.map(category => {
          const visibleTools = category.ids
            .map(id => toolMap.get(id))
            .filter(t => t && isToolAllowed(t.id) && !('hidden' in t && (t as any).hidden));

          if (visibleTools.length === 0) return null;
          const hasActiveTool = visibleTools.some(t => t && isActive(`/tools/${t.id}`));

          return (
            <div
              key={category.id}
              className="relative"
              onMouseEnter={() => setActiveFlyout(category.id)}
              onMouseLeave={() => setActiveFlyout(null)}
            >
              <button
                className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                  hasActiveTool
                    ? 'bg-teal-50 dark:bg-teal-950/40 text-[var(--lf-primary)] ring-1 ring-teal-500/30'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
                title={category.label}
              >
                {getIcon(category.iconName, "w-5 h-5")}
              </button>

              {/* Flyout Menu */}
              {activeFlyout === category.id && (
                <div className="absolute left-full top-0 ml-3 z-50 w-60 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2.5 shadow-2xl space-y-1">
                  <div className="px-2.5 py-1.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      {category.label}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-full font-bold">
                      {visibleTools.length}
                    </span>
                  </div>
                  {visibleTools.map(tool => {
                    if (!tool) return null;
                    const isToolActive = isActive(`/tools/${tool.id}`);
                    return (
                      <Link
                        key={tool.id}
                        href={`/tools/${tool.id}`}
                        onClick={() => setActiveFlyout(null)}
                        className={`flex items-center px-2.5 py-2 text-xs font-medium rounded-xl transition-all ${
                          isToolActive
                            ? 'bg-teal-50 dark:bg-teal-900/30 text-[var(--lf-primary)] font-semibold'
                            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
                        }`}
                      >
                        <span className="mr-2 text-slate-400">{getIcon(tool.iconName, "w-4 h-4")}</span>
                        <span className="truncate">{tool.name}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        <div className="w-8 h-px bg-slate-200 dark:bg-slate-800 my-1" />

        {/* History */}
        <Link
          href="/history"
          title="History"
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
            isActive('/history')
              ? 'bg-teal-50 dark:bg-teal-950/40 text-[var(--lf-primary)] ring-1 ring-teal-500/30'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
          }`}
        >
          <History className="w-5 h-5" />
        </Link>

        {/* Settings */}
        <Link
          href="/settings"
          title="Settings"
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
            isActive('/settings')
              ? 'bg-teal-50 dark:bg-teal-950/40 text-[var(--lf-primary)] ring-1 ring-teal-500/30'
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60'
          }`}
        >
          <Settings className="w-5 h-5" />
        </Link>

        {/* Admin Panel */}
        {isAdminOrSuper && (
          <Link
            href="/admin"
            title="Admin Panel"
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
              isActive('/admin')
                ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 ring-1 ring-amber-500/30'
                : 'text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/20'
            }`}
          >
            <ShieldCheck className="w-5 h-5" />
          </Link>
        )}
      </div>

      {/* Bottom User Avatar */}
      <div className="flex flex-col items-center pt-3 border-t border-slate-100 dark:border-slate-800 w-full">
        <button
          onClick={signOut}
          className="w-10 h-10 rounded-full flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
          title="Sign Out"
        >
          {user?.photoURL ? (
            <Image
              src={user.photoURL}
              alt=""
              width={32}
              height={32}
              className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-700 object-cover"
              unoptimized
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-teal-50 dark:bg-teal-900/40 text-[var(--lf-primary)] flex items-center justify-center text-xs font-bold border border-teal-200 dark:border-teal-800">
              {user?.displayName?.[0] || 'T'}
            </div>
          )}
        </button>
      </div>
    </div>
  );

  // Expanded Sidebar View
  const renderExpandedSidebar = () => (
    <div className="flex flex-col h-full select-none justify-between">
      {/* Header */}
      <div>
        <div className="p-4 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Image src="/skillizee-logo.png" alt="Skillizee" width={28} height={28} className="w-7 h-7 object-contain shrink-0" priority />
            <div className="flex flex-col">
              <span className="text-base font-bold text-slate-800 dark:text-white font-[var(--font-heading)] tracking-tight leading-none">
                LessonForge
              </span>
              <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-widest mt-1">
                AI Workspace
              </span>
            </div>
          </div>

          <button
            onClick={toggleCollapse}
            className="hidden md:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Nav Area */}
        <div className="py-3 px-3 space-y-1 overflow-y-auto max-h-[calc(100vh-140px)] custom-scrollbar">
          <Link
            href="/dashboard"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-3 py-2.5 text-xs font-medium rounded-xl transition-all ${
              isActive('/dashboard') && pathname === '/dashboard'
                ? 'bg-teal-50 dark:bg-teal-900/20 text-[var(--lf-primary)] font-bold shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 mr-2.5 shrink-0" />
            <span>Dashboard</span>
          </Link>

          <div className="pt-3 pb-1.5 px-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">AI Forges</p>
          </div>

          {CATEGORIES.map(category => {
            const visibleTools = category.ids
              .map(id => toolMap.get(id))
              .filter(t => t && isToolAllowed(t.id) && !('hidden' in t && (t as any).hidden));

            if (visibleTools.length === 0) return null;
            const isCatOpen = openCategories[category.id] ?? false;
            const hasActiveTool = visibleTools.some(t => t && isActive(`/tools/${t.id}`));

            return (
              <div key={category.id} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => toggleCategory(category.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 text-xs font-semibold rounded-xl transition-colors ${
                    hasActiveTool
                      ? 'text-[var(--lf-primary)] bg-teal-50/50 dark:bg-teal-950/20'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={hasActiveTool ? 'text-[var(--lf-primary)]' : 'text-slate-400'}>
                      {getIcon(category.iconName, "w-4 h-4")}
                    </span>
                    <span className="truncate">{category.label}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-400">
                    <span className="text-[10px] px-1.5 py-0.2 bg-slate-100 dark:bg-slate-800 rounded-full font-bold">
                      {visibleTools.length}
                    </span>
                    {isCatOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  </div>
                </button>

                {isCatOpen && (
                  <div className="pl-3 pr-1 space-y-0.5 border-l border-slate-100 dark:border-slate-800 ml-4 my-1">
                    {visibleTools.map(tool => {
                      if (!tool) return null;
                      const isToolActive = isActive(`/tools/${tool.id}`);
                      return (
                        <Link
                          key={tool.id}
                          href={`/tools/${tool.id}`}
                          onClick={() => setMobileOpen(false)}
                          className={`flex items-center px-2.5 py-1.5 text-xs font-medium rounded-lg transition-all ${
                            isToolActive
                              ? 'bg-teal-50 dark:bg-teal-900/20 text-[var(--lf-primary)] font-bold'
                              : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                        >
                          <span className={`mr-2 shrink-0 ${isToolActive ? 'text-[var(--lf-primary)]' : 'text-slate-400'}`}>
                            {getIcon(tool.iconName, "w-3.5 h-3.5")}
                          </span>
                          <span className="truncate">{tool.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}

          <div className="pt-3 pb-1.5 px-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Account</p>
          </div>

          <Link
            href="/history"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-3 py-2 text-xs font-medium rounded-xl transition-all ${
              isActive('/history')
                ? 'bg-teal-50 dark:bg-teal-900/20 text-[var(--lf-primary)] font-bold'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <History className="w-4 h-4 mr-2.5 shrink-0" />
            <span>History</span>
          </Link>

          <Link
            href="/settings"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-3 py-2 text-xs font-medium rounded-xl transition-all ${
              isActive('/settings')
                ? 'bg-teal-50 dark:bg-teal-900/20 text-[var(--lf-primary)] font-bold'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <Settings className="w-4 h-4 mr-2.5 shrink-0" />
            <span>Settings</span>
          </Link>

          {isAdminOrSuper && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center px-3 py-2 text-xs font-medium rounded-xl transition-all ${
                isActive('/admin')
                  ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 font-bold'
                  : 'text-slate-500 dark:text-slate-400 hover:bg-amber-50/50 dark:hover:bg-amber-900/10 hover:text-amber-700 dark:hover:text-amber-400'
              }`}
            >
              <ShieldCheck className="w-4 h-4 mr-2.5 shrink-0" />
              <span>Admin Panel</span>
            </Link>
          )}
        </div>
      </div>

      {/* User Profile Footer */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center min-w-0">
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
              <div className="w-8 h-8 rounded-full bg-teal-50 dark:bg-teal-900/30 flex items-center justify-center text-[var(--lf-primary)] text-xs font-bold shrink-0">
                {user?.displayName?.[0] || 'T'}
              </div>
            )}
            <div className="ml-2.5 min-w-0">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate leading-tight">
                {user?.displayName || 'Educator'}
              </p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate leading-tight mt-0.5">
                {user?.email || ''}
              </p>
            </div>
          </div>
          <button
            onClick={signOut}
            className="p-1.5 text-slate-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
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
      {/* Mobile Hamburger */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm text-slate-700 dark:text-slate-300"
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/30 z-30 backdrop-blur-sm"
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
