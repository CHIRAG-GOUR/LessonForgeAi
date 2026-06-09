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
    <div className="p-8 max-w-[1400px] mx-auto h-full flex flex-col">
      <div className="mb-10 flex items-center justify-between">
        <div id="welcome-header">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Welcome, {firstName} 👋</h1>
          <p className="text-sm text-slate-500 mt-1">What would you like to build today?</p>
        </div>
        <button onClick={triggerTutorial} className="text-xs font-semibold text-slate-500 hover:text-indigo-600 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full px-4 py-2 shadow-sm transition-colors">
          Replay Tutorial
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {toolsConfig.map((tool, index) => {
          // Dynamic color themes based on the tool
          const colors = [
            'bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400',
            'bg-sky-50 text-sky-600 dark:bg-sky-900/30 dark:text-sky-400',
            'bg-teal-50 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400',
            'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
            'bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400',
            'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400',
          ];
          const colorClass = colors[index % colors.length];

          return (
            <Link 
              id={`tool-card-${index}`}
              key={tool.id} 
              href={`/tools/${tool.id}`}
              className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] hover:shadow-md transition-all group flex flex-col"
            >
              <div className="flex items-center mb-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colorClass}`}>
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    {tool.iconName === 'book-open' && <><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></>}
                    {tool.iconName === 'file-text' && <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></>}
                    {tool.iconName === 'table' && <><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></>}
                  </svg>
                </div>
                <h2 className="font-semibold text-slate-800 dark:text-slate-100 text-[15px] leading-tight flex-1 ml-3 group-hover:text-violet-600 transition-colors">{tool.name}</h2>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-normal flex-1">{tool.description}</p>
            </Link>
          );
        })}
      </div>

      <div id="how-to-use" className="mt-16 pb-12">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 tracking-tight border-b border-slate-200 dark:border-slate-800 pb-3">How to Use LessonForge 🚀</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-indigo-600 dark:text-indigo-400 mb-2 flex items-center">
              <span className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center mr-2 text-sm">1</span>
              Lesson Plan Generator
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
              Instantly create comprehensive, standard-aligned lesson plans for any subject or grade level in seconds.
            </p>
            <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 border border-slate-100 dark:border-slate-700 relative">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Example Prompt</p>
              <p className="text-sm text-slate-700 dark:text-slate-300 italic leading-relaxed">"Grade 8 Science. Topic: The Water Cycle. Goal: Students should be able to explain evaporation, condensation, and precipitation using real-world examples."</p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-sky-600 dark:text-sky-400 mb-2 flex items-center">
              <span className="w-6 h-6 rounded-full bg-sky-100 dark:bg-sky-900/50 flex items-center justify-center mr-2 text-sm">2</span>
              Assessment Studio
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
              Generate custom quizzes, practice worksheets, and exams tailored precisely to your curriculum requirements.
            </p>
            <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 border border-slate-100 dark:border-slate-700 relative">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Example Prompt</p>
              <p className="text-sm text-slate-700 dark:text-slate-300 italic leading-relaxed">"Grade 10 History. Topic: The Industrial Revolution. Format: 10 Multiple choice questions and 2 short essay questions. Difficulty: Advanced."</p>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-teal-600 dark:text-teal-400 mb-2 flex items-center">
              <span className="w-6 h-6 rounded-full bg-teal-100 dark:bg-teal-900/50 flex items-center justify-center mr-2 text-sm">3</span>
              Rubric Builder
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
              Design clear, structured grading rubrics to standardize assessment and save hours of grading time across your classroom.
            </p>
            <div className="bg-slate-50 dark:bg-slate-800 rounded-xl p-4 border border-slate-100 dark:border-slate-700 relative">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Example Prompt</p>
              <p className="text-sm text-slate-700 dark:text-slate-300 italic leading-relaxed">"Grade 6 English. Assignment: Creative Writing Short Story. Criteria: Plot structure, character development, grammar, and vocabulary usage."</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
