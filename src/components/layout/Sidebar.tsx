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
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="LessonForge" className="w-10 h-10 object-contain drop-shadow-md" />
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white font-serif">
              LessonForge
            </h1>
            <p className="text-[10px] text-violet-600 font-bold uppercase tracking-wider mt-0.5">AI Writer</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-4">
        <nav className="space-y-1 px-3 flex flex-col h-full">
          <Link 
            href="/dashboard" 
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
              isActive('/dashboard') && pathname === '/dashboard'
                ? 'bg-gradient-to-r from-sky-100/70 via-indigo-100/70 to-violet-100/70 dark:from-indigo-900/40 dark:to-violet-900/40 text-indigo-900 dark:text-indigo-200 shadow-sm'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900'
            }`}
          >
            <LayoutDashboard className={`w-5 h-5 mr-3 ${isActive('/dashboard') && pathname === '/dashboard' ? 'text-indigo-600' : ''}`} />
            Dashboard
          </Link>
          
          <div className="pt-6 pb-2 px-4">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">AI Tools</p>
          </div>
          
          {toolsConfig.map(tool => (
            <Link 
              key={tool.id} 
              href={`/tools/${tool.id}`}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                isActive(`/tools/${tool.id}`)
                  ? 'bg-gradient-to-r from-sky-100/70 via-indigo-100/70 to-violet-100/70 dark:from-indigo-900/40 dark:to-violet-900/40 text-indigo-900 dark:text-indigo-200 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900'
              }`}
            >
              <div className={`mr-3 ${isActive(`/tools/${tool.id}`) ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`}>
                {getIcon(tool.iconName)}
              </div>
              {tool.name}
            </Link>
          ))}

          <div className="pt-6 pb-2 px-4">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Account</p>
          </div>

          <Link 
            href="/history" 
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
              isActive('/history')
                ? 'bg-gradient-to-r from-sky-100/70 via-indigo-100/70 to-violet-100/70 dark:from-indigo-900/40 dark:to-violet-900/40 text-indigo-900 dark:text-indigo-200 shadow-sm'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900'
            }`}
          >
            <History className={`w-5 h-5 mr-3 ${isActive('/history') ? 'text-indigo-600' : ''}`} />
            History
          </Link>
          <Link 
            href="/settings" 
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
              isActive('/settings')
                ? 'bg-gradient-to-r from-sky-100/70 via-indigo-100/70 to-violet-100/70 dark:from-indigo-900/40 dark:to-violet-900/40 text-indigo-900 dark:text-indigo-200 shadow-sm'
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900'
            }`}
          >
            <Settings className={`w-5 h-5 mr-3 ${isActive('/settings') ? 'text-indigo-600' : ''}`} />
            Settings
          </Link>
          
          <div className="mt-auto pt-8 px-2 pb-2">
            <div className="bg-indigo-50/50 dark:bg-indigo-950/20 rounded-2xl p-4 border border-indigo-100/50 dark:border-indigo-900/30">
              <div className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-300 mb-2 font-medium">
                <span>Words Generated</span>
                <span className="font-bold text-indigo-900 dark:text-indigo-300">9,959</span>
              </div>
              <div className="bg-slate-200/60 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mb-4">
                <div className="bg-violet-600 h-full rounded-full w-[65%]"></div>
              </div>
              <button className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl py-2 text-xs font-bold shadow-sm transition-colors">
                Upgrade to Pro
              </button>
            </div>
          </div>
        </nav>
      </div>
      
      {/* User Profile Footer */}
      <div className="p-4 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center min-w-0">
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" className="w-9 h-9 rounded-full flex-shrink-0 border border-emerald-500/20" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center text-violet-700 font-bold flex-shrink-0 border border-violet-500/20">
                {user?.displayName?.[0] || 'T'}
              </div>
            )}
            <div className="ml-3 min-w-0">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-200 truncate leading-tight">{user?.displayName || 'Tahsan Khan'}</p>
              <p className="text-xs text-slate-500 truncate leading-tight mt-0.5">{user?.email || 'Student'}</p>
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
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm"
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 bg-black/40 z-30" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile Drawer */}
      <aside className={`md:hidden fixed top-0 left-0 h-full w-72 bg-slate-50 dark:bg-slate-950 border-r border-slate-200 dark:border-slate-800 z-40 transform transition-transform duration-200 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} flex flex-col`}>
        {navContent}
      </aside>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 h-screen border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex-col flex-shrink-0">
        {navContent}
      </aside>
    </>
  );
}
