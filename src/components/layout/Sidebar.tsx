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
            <div className="absolute inset-0 bg-purple-500 blur-xl opacity-30 rounded-full"></div>
            <img src="/logo-main-cut.png" alt="LessonForge" className="w-[100px] object-contain drop-shadow-2xl relative z-10" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white font-serif tracking-wide drop-shadow-sm">
              LessonForge
            </h1>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-4 custom-scrollbar">
        <nav className="space-y-1 px-3 flex flex-col h-full">
          <Link 
            href="/dashboard" 
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
              isActive('/dashboard') && pathname === '/dashboard'
                ? 'bg-gradient-to-r from-purple-500/20 to-indigo-500/20 text-white shadow-[inset_0px_1px_1px_rgba(255,255,255,0.1)] border border-white/10'
                : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
            }`}
          >
            <LayoutDashboard className={`w-5 h-5 mr-3 ${isActive('/dashboard') && pathname === '/dashboard' ? 'text-purple-400 drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]' : 'text-slate-500'}`} />
            Dashboard
          </Link>
          
          <div className="pt-6 pb-2 px-4">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Tools</p>
          </div>
          
          {toolsConfig.map(tool => (
            <Link 
              key={tool.id} 
              href={`/tools/${tool.id}`}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
                isActive(`/tools/${tool.id}`)
                  ? 'bg-gradient-to-r from-purple-500/20 to-indigo-500/20 text-white shadow-[inset_0px_1px_1px_rgba(255,255,255,0.1)] border border-white/10'
                  : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              <div className={`mr-3 ${isActive(`/tools/${tool.id}`) ? 'text-purple-400 drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]' : 'text-slate-500'}`}>
                {getIcon(tool.iconName)}
              </div>
              <span className="truncate">{tool.name}</span>
            </Link>
          ))}

          <div className="pt-6 pb-2 px-4">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Account</p>
          </div>

          <Link 
            href="/history" 
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
              isActive('/history')
                ? 'bg-gradient-to-r from-purple-500/20 to-indigo-500/20 text-white shadow-[inset_0px_1px_1px_rgba(255,255,255,0.1)] border border-white/10'
                : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
            }`}
          >
            <History className={`w-5 h-5 mr-3 ${isActive('/history') ? 'text-purple-400 drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]' : 'text-slate-500'}`} />
            History
          </Link>
          <Link 
            href="/settings" 
            onClick={() => setMobileOpen(false)}
            className={`flex items-center px-4 py-3 text-sm font-semibold rounded-xl transition-all ${
              isActive('/settings')
                ? 'bg-gradient-to-r from-purple-500/20 to-indigo-500/20 text-white shadow-[inset_0px_1px_1px_rgba(255,255,255,0.1)] border border-white/10'
                : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
            }`}
          >
            <Settings className={`w-5 h-5 mr-3 ${isActive('/settings') ? 'text-purple-400 drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]' : 'text-slate-500'}`} />
            Settings
          </Link>

        </nav>
      </div>
      
      {/* User Profile Footer */}
      <div className="p-4 border-t border-white/10 bg-black/20">
        <div className="flex items-center justify-between px-2">
          <div className="flex items-center min-w-0">
            {user?.photoURL ? (
              <img src={user.photoURL} alt="" className="w-9 h-9 rounded-full flex-shrink-0 border border-purple-500/30" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-300 font-bold flex-shrink-0 border border-purple-500/30 shadow-[0_0_10px_rgba(168,85,247,0.2)]">
                {user?.displayName?.[0] || 'T'}
              </div>
            )}
            <div className="ml-3 min-w-0">
              <p className="text-sm font-bold text-slate-200 truncate leading-tight">{user?.displayName || 'Tahsan Khan'}</p>
              <p className="text-xs text-slate-400 truncate leading-tight mt-0.5">{user?.email || 'Student'}</p>
            </div>
          </div>
          <button onClick={signOut} className="p-1.5 text-slate-400 hover:text-red-400 transition-colors" title="Sign Out">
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
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-[#0B0F19] text-white rounded-lg border border-white/10 shadow-lg"
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-30" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile Drawer */}
      <aside className={`md:hidden fixed top-0 left-0 h-full w-72 bg-[#060913] border-r border-white/10 z-40 transform transition-transform duration-300 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} flex flex-col shadow-2xl`}>
        {navContent}
      </aside>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 h-screen border-r border-white/10 bg-[#060913] flex-col flex-shrink-0 relative z-20 shadow-2xl shadow-black/50">
        {navContent}
      </aside>
    </>
  );
}
