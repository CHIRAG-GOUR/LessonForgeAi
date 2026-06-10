"use client";

import { useEffect } from 'react';
import { toolsConfig } from '@/config/tools';
import Link from 'next/link';
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import { useAuth } from '@/lib/firebase/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const firstName = user?.displayName ? user.displayName.split(' ')[0] : 'Educator';

  useEffect(() => {
    const hasSeenTutorial = localStorage.getItem('lessonforge_tutorial_seen');
    if (!hasSeenTutorial) {
      const driverObj = driver({
        showProgress: true,
        allowClose: false,
        doneBtnText: 'Start Building',
        nextBtnText: 'Next',
        prevBtnText: 'Previous',
        steps: [
          { element: '#welcome-header', popover: { title: 'Welcome to LessonForge! 👋', description: 'This is your mission control. Let us show you how to generate incredible teaching materials in seconds.', side: "bottom", align: 'start' }},
          { element: '#tool-card-0', popover: { title: '1. Select a Forge', description: 'Click any tool card to open its generator. For example, the Lesson Plan Generator.', side: "bottom", align: 'start' }},
          { element: '#how-to-use', popover: { title: '2. Check the Blueprints', description: 'Scroll down here anytime to see exactly how to write the best prompts for maximum quality.', side: "top", align: 'start' }},
        ],
        onDestroyStarted: () => {
          localStorage.setItem('lessonforge_tutorial_seen', 'true');
          driverObj.destroy();
        }
      });
      
      setTimeout(() => driverObj.drive(), 500);
    }
  }, []);

  const triggerTutorial = () => {
    localStorage.removeItem('lessonforge_tutorial_seen');
    window.location.reload();
  };

  return (
    <div className="p-8 max-w-[1400px] mx-auto h-full overflow-y-auto flex flex-col relative">
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spin-slow {
          100% { transform: rotate(360deg); }
        }
        .glow-border {
          position: relative;
          overflow: hidden;
          background: transparent;
        }
        .glow-border::before {
          content: '';
          position: absolute;
          top: -50%; left: -50%; width: 200%; height: 200%;
          background: conic-gradient(transparent, transparent, transparent, #a855f7, #c084fc, transparent);
          animation: spin-slow 4s linear infinite;
        }
        .glow-border-inner {
          position: absolute;
          inset: 1.5px;
          background: white;
          border-radius: inherit;
          z-index: 1;
        }
        .dark .glow-border-inner {
          background: #0f172a;
        }
      `}} />

      <div className="mb-10 flex items-center justify-between">
        <div id="welcome-header">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Welcome, {firstName} 👋</h1>
          <p className="text-sm text-slate-500 mt-1">What would you like to build today?</p>
        </div>
        <button onClick={triggerTutorial} className="text-xs font-semibold text-slate-500 hover:text-purple-600 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full px-4 py-2 shadow-sm transition-colors">
          Replay Tutorial
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {toolsConfig.map((tool, index) => {
          // Dynamic color themes synced with the sidebar
          const colors = [
            { border: 'border-pink-200 dark:border-pink-800/50', iconBg: 'bg-pink-100 dark:bg-pink-900/30', iconText: 'text-pink-600 dark:text-pink-400', hoverBorder: 'hover:border-pink-400 dark:hover:border-pink-600', shadow: 'hover:shadow-pink-500/20' },
            { border: 'border-purple-200 dark:border-purple-800/50', iconBg: 'bg-purple-100 dark:bg-purple-900/30', iconText: 'text-purple-600 dark:text-purple-400', hoverBorder: 'hover:border-purple-400 dark:hover:border-purple-600', shadow: 'hover:shadow-purple-500/20' },
            { border: 'border-green-200 dark:border-green-800/50', iconBg: 'bg-green-100 dark:bg-green-900/30', iconText: 'text-green-600 dark:text-green-400', hoverBorder: 'hover:border-green-400 dark:hover:border-green-600', shadow: 'hover:shadow-green-500/20' },
            { border: 'border-amber-200 dark:border-amber-800/50', iconBg: 'bg-amber-100 dark:bg-amber-900/30', iconText: 'text-amber-600 dark:text-amber-400', hoverBorder: 'hover:border-amber-400 dark:hover:border-amber-600', shadow: 'hover:shadow-amber-500/20' },
            { border: 'border-sky-200 dark:border-sky-800/50', iconBg: 'bg-sky-100 dark:bg-sky-900/30', iconText: 'text-sky-600 dark:text-sky-400', hoverBorder: 'hover:border-sky-400 dark:hover:border-sky-600', shadow: 'hover:shadow-sky-500/20' },
            { border: 'border-teal-200 dark:border-teal-800/50', iconBg: 'bg-teal-100 dark:bg-teal-900/30', iconText: 'text-teal-600 dark:text-teal-400', hoverBorder: 'hover:border-teal-400 dark:hover:border-teal-600', shadow: 'hover:shadow-teal-500/20' },
            { border: 'border-rose-200 dark:border-rose-800/50', iconBg: 'bg-rose-100 dark:bg-rose-900/30', iconText: 'text-rose-600 dark:text-rose-400', hoverBorder: 'hover:border-rose-400 dark:hover:border-rose-600', shadow: 'hover:shadow-rose-500/20' },
          ];
          const theme = colors[index % colors.length];

          return (
            <Link 
              id={`tool-card-${index}`}
              key={tool.id} 
              href={`/tools/${tool.id}`}
              className={`bg-white dark:bg-slate-900 border-[1.5px] ${theme.border} ${theme.hoverBorder} rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-lg ${theme.shadow} hover:-translate-y-1 hover:scale-[1.02] transition-all duration-300 group flex flex-col min-h-[160px] relative overflow-hidden`}
            >
              {/* Subtle background glow on hover matching the theme */}
              <div className={`absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity duration-300 ${theme.iconBg}`}></div>
              
              <div className="p-5 flex flex-col h-full rounded-2xl relative z-10">
                <div className="flex items-center mb-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${theme.iconBg} ${theme.iconText} transition-colors`}>
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      {tool.iconName === 'book-open' && <><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></>}
                      {tool.iconName === 'file-text' && <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></>}
                      {tool.iconName === 'table' && <><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></>}
                      {tool.iconName === 'magnet' && <><path d="M4 11V5a8 8 0 0 1 16 0v6"/><path d="M4 11v4a2 2 0 0 0 2 2h2v-6H4z"/><path d="M20 11v4a2 2 0 0 1-2 2h-2v-6h4z"/><path d="M9 22h6"/></>}
                      {tool.iconName === 'edit-3' && <><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></>}
                      {tool.iconName === 'monitor-play' && <><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/><polygon points="10 7 15 10 10 13 10 7"/></>}
                      {(tool.iconName === 'calendar' || tool.iconName === 'calendar-days') && <><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/></>}
                      {tool.iconName === 'users' && <><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></>}
                    </svg>
                  </div>
                  <h2 className="font-semibold text-slate-800 dark:text-slate-100 text-[15px] leading-tight flex-1 ml-3 transition-colors relative z-10">{tool.name}</h2>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-normal flex-1 relative z-10">{tool.description}</p>
              </div>
            </Link>
          );
        })}
      </div>

      <div id="how-to-use" className="mt-16 pb-12">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 tracking-tight border-b border-slate-200 dark:border-slate-800 pb-3">How to Use LessonForge 🚀</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {toolsConfig.map((tool, index) => {
            const colors = [
              { border: 'border-purple-100 dark:border-purple-900/50', text: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-100 dark:bg-purple-900/50', exampleBg: 'bg-purple-50/50 dark:bg-slate-800 border-purple-100/50', exampleText: 'text-purple-400' },
              { border: 'border-violet-100 dark:border-violet-900/50', text: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-100 dark:bg-violet-900/50', exampleBg: 'bg-violet-50/50 dark:bg-slate-800 border-violet-100/50', exampleText: 'text-violet-400' },
              { border: 'border-fuchsia-100 dark:border-fuchsia-900/50', text: 'text-fuchsia-600 dark:text-fuchsia-400', bg: 'bg-fuchsia-100 dark:bg-fuchsia-900/50', exampleBg: 'bg-fuchsia-50/50 dark:bg-slate-800 border-fuchsia-100/50', exampleText: 'text-fuchsia-400' },
              { border: 'border-indigo-100 dark:border-indigo-900/50', text: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-100 dark:bg-indigo-900/50', exampleBg: 'bg-indigo-50/50 dark:bg-slate-800 border-indigo-100/50', exampleText: 'text-indigo-400' },
              { border: 'border-sky-100 dark:border-sky-900/50', text: 'text-sky-600 dark:text-sky-400', bg: 'bg-sky-100 dark:bg-sky-900/50', exampleBg: 'bg-sky-50/50 dark:bg-slate-800 border-sky-100/50', exampleText: 'text-sky-400' },
              { border: 'border-teal-100 dark:border-teal-900/50', text: 'text-teal-600 dark:text-teal-400', bg: 'bg-teal-100 dark:bg-teal-900/50', exampleBg: 'bg-teal-50/50 dark:bg-slate-800 border-teal-100/50', exampleText: 'text-teal-400' },
            ];
            const theme = colors[index % colors.length];
            
            // Extract a meaningful example prompt from exemplarInputs
            const inputs = tool.exemplarInputs || {};
            let promptText = "";
            if (inputs.grade || inputs.gradeLevel) promptText += `Grade: ${inputs.grade || inputs.gradeLevel}. `;
            if (inputs.topic) promptText += `Topic: ${inputs.topic}. `;
            if (inputs.type) promptText += `Format: ${inputs.type}. `;
            if (inputs.standardObjective) promptText += `Objective: ${inputs.standardObjective}. `;
            if (inputs.originalText) promptText += `Text: "${inputs.originalText.substring(0, 60)}..." `;
            if (inputs.institution) promptText += `Institution: ${inputs.institution}. `;
            if (inputs.importantInfo) promptText += `Info: ${inputs.importantInfo}. `;
            
            if (!promptText) {
              const vals = Object.values(inputs).filter(v => typeof v === 'string');
              promptText = vals.join(' | ').substring(0, 100);
            }

            return (
              <div key={`how-to-${tool.id}`} className={`bg-white dark:bg-slate-900 border ${theme.border} rounded-2xl p-6 shadow-sm flex flex-col`}>
                <h3 className={`font-bold ${theme.text} mb-2 flex items-center`}>
                  <span className={`w-6 h-6 rounded-full ${theme.bg} flex items-center justify-center mr-2 text-sm`}>{index + 1}</span>
                  {tool.name}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed flex-1">
                  {tool.description}
                </p>
                <div className={`${theme.exampleBg} rounded-xl p-4 border relative mt-auto`}>
                  <p className={`text-[10px] font-bold ${theme.exampleText} uppercase tracking-wider mb-2`}>Example Prompt</p>
                  <p className="text-sm text-slate-700 dark:text-slate-300 italic leading-relaxed line-clamp-3">"{promptText.trim()}"</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
