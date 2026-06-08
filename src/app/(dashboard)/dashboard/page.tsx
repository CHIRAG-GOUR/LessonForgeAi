import { toolsConfig } from '@/config/tools';
import Link from 'next/link';

export default function DashboardPage() {
  return (
    <div className="p-8 max-w-[1400px] mx-auto h-full flex flex-col">
      <div className="mb-10 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Welcome back, Educator 👋</h1>
          <p className="text-sm text-slate-500 mt-1">What would you like to build today?</p>
        </div>
        
        {/* Mock Search Bar from Dribbble Spec */}
        <div className="hidden md:flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-full px-4 py-2 w-80 shadow-sm">
          <svg className="w-4 h-4 text-slate-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          <input type="text" placeholder="Search for tools..." className="bg-transparent border-none outline-none text-xs w-full text-slate-800 dark:text-slate-200" />
          <div className="bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] rounded px-1.5 py-0.5 ml-2 font-mono font-medium">⌘ K</div>
        </div>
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
    </div>
  );
}
