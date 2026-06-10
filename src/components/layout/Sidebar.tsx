"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { toolsConfig } from '@/config/tools';
import { useAuth } from '@/lib/firebase/AuthContext';
import { BookOpen, FileText, Table, LayoutDashboard, Settings, History, Menu, X, LogOut } from 'lucide-react';
import { useState } from 'react';

export default function Sidebar() {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close the sidebar completely when actively using a tool to maximize workspace
  const isToolPage = pathname.startsWith('/tools/');
  if (isToolPage) return null;

  const getIcon = (name: string) => {
    switch (name) {
      case 'book-open': return <BookOpen className="w-5 h-5" />;
      case 'file-text': return <FileText className="w-5 h-5" />;
      case 'table': return <Table className="w-5 h-5" />;
      default: return <LayoutDashboard className="w-5 h-5" />;
    }
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  const navContent = (
    <>
      <div className="p-6 pb-2">
        <div className="flex flex-col items-center justify-center text-center gap-2">
          <div className="relative">
            <div className="absolute inset-0 bg-sky-200 blur-xl opacity-40 rounded-full dark:bg-sky-500 dark:opacity-20"></div>
            <img src="/logo-main-cut.png" alt="LessonForge" className="w-[100px] object-contain drop-shadow-md relative z-10" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-white font-serif tracking-wide drop-shadow-sm">
              LessonForge
            </h1>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-3 custom-scrollbar">
        <nav className="flex flex-col h-full">
          <Link 
            href="/dashboard" 
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-4 py-3 mb-2 text-sm font-semibold rounded-xl border transition-all duration-300 transform hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg hover:shadow-blue-500/20 bg-blue-100 dark:bg-blue-900/30 hover:bg-blue-200 dark:hover:bg-blue-800/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800/50 ${
              isActive('/dashboard') && pathname === '/dashboard' ? 'ring-2 ring-offset-2 ring-offset-slate-50 dark:ring-offset-slate-950 ring-blue-500' : ''
            }`}
          >
            <LayoutDashboard className="w-5 h-5 mr-3 flex-shrink-0" />
            Dashboard
          </Link>
          
          <div className="pt-4 pb-3 px-1">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Tools</p>
          </div>
          
          {toolsConfig.map((tool, index) => {
            const colors = [
              { bg: 'bg-pink-100 dark:bg-pink-900/30', hover: 'hover:bg-pink-200 dark:hover:bg-pink-800/40', text: 'text-pink-700 dark:text-pink-300', border: 'border-pink-200 dark:border-pink-800/50', shadow: 'hover:shadow-pink-500/20', ring: 'ring-pink-500' },
              { bg: 'bg-purple-100 dark:bg-purple-900/30', hover: 'hover:bg-purple-200 dark:hover:bg-purple-800/40', text: 'text-purple-700 dark:text-purple-300', border: 'border-purple-200 dark:border-purple-800/50', shadow: 'hover:shadow-purple-500/20', ring: 'ring-purple-500' },
              { bg: 'bg-green-100 dark:bg-green-900/30', hover: 'hover:bg-green-200 dark:hover:bg-green-800/40', text: 'text-green-700 dark:text-green-300', border: 'border-green-200 dark:border-green-800/50', shadow: 'hover:shadow-green-500/20', ring: 'ring-green-500' },
              { bg: 'bg-amber-100 dark:bg-amber-900/30', hover: 'hover:bg-amber-200 dark:hover:bg-amber-800/40', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-200 dark:border-amber-800/50', shadow: 'hover:shadow-amber-500/20', ring: 'ring-amber-500' },
              { bg: 'bg-sky-100 dark:bg-sky-900/30', hover: 'hover:bg-sky-200 dark:hover:bg-sky-800/40', text: 'text-sky-700 dark:text-sky-300', border: 'border-sky-200 dark:border-sky-800/50', shadow: 'hover:shadow-sky-500/20', ring: 'ring-sky-500' },
              { bg: 'bg-teal-100 dark:bg-teal-900/30', hover: 'hover:bg-teal-200 dark:hover:bg-teal-800/40', text: 'text-teal-700 dark:text-teal-300', border: 'border-teal-200 dark:border-teal-800/50', shadow: 'hover:shadow-teal-500/20', ring: 'ring-teal-500' },
              { bg: 'bg-rose-100 dark:bg-rose-900/30', hover: 'hover:bg-rose-200 dark:hover:bg-rose-800/40', text: 'text-rose-700 dark:text-rose-300', border: 'border-rose-200 dark:border-rose-800/50', shadow: 'hover:shadow-rose-500/20', ring: 'ring-rose-500' },
            ];
            const theme = colors[index % colors.length];

            return (
              <Link 
                key={tool.id} 
                href={`/tools/${tool.id}`}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center px-4 py-3 mb-2 text-sm font-semibold rounded-xl border transition-all duration-300 transform hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg ${theme.bg} ${theme.text} ${theme.border} ${theme.hover} ${theme.shadow} ${
                  isActive(`/tools/${tool.id}`) ? `ring-2 ring-offset-2 ring-offset-slate-50 dark:ring-offset-slate-950 ${theme.ring}` : ''
                }`}
              >
                <div className="mr-3 flex-shrink-0">
                  {getIcon(tool.iconName)}
                </div>
                <span className="truncate">{tool.name}</span>
              </Link>
            );
          })}

          <div className="pt-4 pb-3 px-1 mt-auto">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Account</p>
          </div>

          <Link 
            href="/history" 
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-4 py-3 mb-2 text-sm font-semibold rounded-xl border transition-all duration-300 transform hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg hover:shadow-indigo-500/20 bg-indigo-100 dark:bg-indigo-900/30 hover:bg-indigo-200 dark:hover:bg-indigo-800/40 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/50 ${
              isActive('/history') ? 'ring-2 ring-offset-2 ring-offset-slate-50 dark:ring-offset-slate-950 ring-indigo-500' : ''
            }`}
          >
            <History className="w-5 h-5 mr-3 flex-shrink-0" />
            History
          </Link>
          <Link 
            href="/settings" 
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-4 py-3 mb-2 text-sm font-semibold rounded-xl border transition-all duration-300 transform hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg hover:shadow-violet-500/20 bg-violet-100 dark:bg-violet-900/30 hover:bg-violet-200 dark:hover:bg-violet-800/40 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800/50 ${
              isActive('/settings') ? 'ring-2 ring-offset-2 ring-offset-slate-50 dark:ring-offset-slate-950 ring-violet-500' : ''
            }`}
          >
            <Settings className="w-5 h-5 mr-3 flex-shrink-0" />
            Settings
          </Link>

        </nav>
      </div>
      
      {/* User Profile Footer */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center min-w-0">
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" className="w-9 h-9 rounded-full flex-shrink-0 border border-slate-300 dark:border-slate-600" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-sky-100 dark:bg-sky-900/30 flex items-center justify-center text-sky-600 dark:text-sky-400 font-bold flex-shrink-0 border border-sky-200 dark:border-sky-800">
                {user?.displayName?.[0] || 'T'}
              </div>
            )}
            <div className="ml-3 min-w-0">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate leading-tight">{user?.displayName || 'Tahsan Khan'}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate leading-tight mt-0.5">{user?.email || 'Student'}</p>
            </div>
          </div>
          <button onClick={signOut} className="p-1.5 text-slate-400 hover:text-red-500 transition-colors" title="Sign Out">
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </>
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
        <div className="md:hidden fixed inset-0 bg-black/40 z-30 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile Drawer */}
      <aside className={`md:hidden fixed top-0 left-0 h-full w-72 bg-white dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 z-40 transform transition-transform duration-300 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} flex flex-col shadow-2xl`}>
        {navContent}
      </aside>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 h-screen border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex-col flex-shrink-0 relative z-20">
        {navContent}
      </aside>
    </>
  );
}
