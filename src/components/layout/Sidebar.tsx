"use client";

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { toolsConfig } from '@/config/tools';
import { useAuth } from '@/lib/firebase/AuthContext';
import { BookOpen, FileText, Table, LayoutDashboard, Settings, History, Menu, X, LogOut, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

export default function Sidebar() {
  const pathname = usePathname();
  const { user, userData, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close the sidebar completely when actively using a tool to maximize workspace
  const isToolPage = pathname.startsWith('/tools/');
  if (isToolPage) return null;

  const isSuperAdmin = user?.email && ['pa1@skillizee.io', 'aarna@cambridgecourtgroup.com', 'tech@skillizee.io', 'pm@skillizee.io'].includes(user.email.toLowerCase());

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
            <Image src="/skillizee-logo.png" alt="Skillizee" width={120} height={40} className="w-30 h-auto object-contain drop-shadow-md relative z-10" priority />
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
            className={`flex items-center px-4 py-3 mb-2 text-sm font-semibold rounded-xl border transition-all duration-300 transform hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg hover:shadow-blue-500/20 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800/50 ${
              isActive('/dashboard') && pathname === '/dashboard' ? 'ring-2 ring-offset-2 ring-offset-slate-50 dark:ring-offset-slate-950 ring-[#1877F2]' : ''
            }`}
          >
            <LayoutDashboard className="w-5 h-5 mr-3 shrink-0 text-[#1877F2]" />
            Dashboard
          </Link>
          
          <div className="pt-4 pb-3 px-1">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Tools</p>
          </div>
          
          {toolsConfig.map((tool) => {
            const isSuperAdmin = userData?.role === 'superadmin';
            let isAllowed = isSuperAdmin || (userData?.allowedTools && userData.allowedTools.includes(tool.id));
            
            // Lock Presentation Pro for superadmins / authorized accounts
            if (tool.id === 'presentation-pro') {
              const allowedEmails = ['pa1@skillizee.io', 'aarna@cambridgecourtgroup.com', 'tech@skillizee.io', 'pm@skillizee.io'];
              isAllowed = (user?.email && allowedEmails.includes(user.email.toLowerCase())) || userData?.role === 'superadmin';
            }
            
            if (!isAllowed) return null;
            
            const isToolActive = isActive(`/tools/${tool.id}`);
            return (
              <Link 
                key={tool.id} 
                href={`/tools/${tool.id}`}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center px-4 py-3 mb-2 text-sm font-semibold rounded-xl transition-all duration-300 transform hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg hover:shadow-blue-500/20 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 animated-blue-border ${
                  isToolActive ? 'ring-2 ring-offset-2 ring-offset-slate-50 dark:ring-offset-slate-950 ring-[#1877F2]' : ''
                }`}
              >
                <div className="mr-3 shrink-0 text-[#1877F2] dark:text-[#4267B2]">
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
            className={`flex items-center px-4 py-3 mb-2 text-sm font-semibold rounded-xl border transition-all duration-300 transform hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg hover:shadow-blue-500/20 bg-slate-100 dark:bg-slate-800/30 hover:bg-slate-200 dark:hover:bg-slate-700/40 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800/50 ${
              isActive('/history') ? 'ring-2 ring-offset-2 ring-offset-slate-50 dark:ring-offset-slate-950 ring-[#1877F2]' : ''
            }`}
          >
            <History className="w-5 h-5 mr-3 shrink-0 text-[#898F9C]" />
            History
          </Link>
          <Link 
            href="/settings" 
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-4 py-3 mb-2 text-sm font-semibold rounded-xl border transition-all duration-300 transform hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg hover:shadow-blue-500/20 bg-slate-100 dark:bg-slate-800/30 hover:bg-slate-200 dark:hover:bg-slate-700/40 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800/50 ${
              isActive('/settings') ? 'ring-2 ring-offset-2 ring-offset-slate-50 dark:ring-offset-slate-950 ring-[#1877F2]' : ''
            }`}
          >
            <Settings className="w-5 h-5 mr-3 shrink-0 text-[#898F9C]" />
            Settings
          </Link>
          
          {isSuperAdmin && (
            <Link 
              href="/admin" 
              onClick={() => setMobileOpen(false)}
              className={`flex items-center px-4 py-3 mb-2 text-sm font-semibold rounded-xl border transition-all duration-300 transform hover:-translate-y-1 hover:scale-[1.02] hover:shadow-lg hover:shadow-indigo-500/20 bg-indigo-50 dark:bg-indigo-900/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/50 ${
                isActive('/admin') ? 'ring-2 ring-offset-2 ring-offset-slate-50 dark:ring-offset-slate-950 ring-indigo-600' : ''
              }`}
            >
              <ShieldCheck className="w-5 h-5 mr-3 shrink-0 text-indigo-600 dark:text-indigo-400" />
              Admin Panel
            </Link>
          )}

        </nav>
      </div>
      
      {/* User Profile Footer */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center min-w-0">
            {user?.photoURL ? (
              <Image src={user.photoURL} alt="" width={36} height={36} className="w-9 h-9 rounded-full shrink-0 border border-slate-300 dark:border-slate-600 object-cover" unoptimized />
            ) : (
              <div className="w-9 h-9 rounded-full bg-sky-100 dark:bg-sky-900/30 flex items-center justify-center text-sky-600 dark:text-sky-400 font-bold shrink-0 border border-sky-200 dark:border-sky-800">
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
      <aside className="hidden md:flex w-64 h-screen border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex-col shrink-0 relative z-20">
        {navContent}
      </aside>
    </>
  );
}
