import React from 'react';
import { THEME_REGISTRY, ThemeId } from '@/lib/presentation-pro/themes';
import { cn } from '@/lib/utils';
import { CheckCircle2, LayoutTemplate } from 'lucide-react';

interface ThemeGalleryProps {
  selectedThemeId: ThemeId;
  onSelectTheme: (id: ThemeId) => void;
}

export default function ThemeGallery({ selectedThemeId, onSelectTheme }: ThemeGalleryProps) {
  const themes = Object.values(THEME_REGISTRY);

  return (
    <div className="w-full mb-10">
      <div className="flex items-center gap-2 mb-4">
        <LayoutTemplate className="w-5 h-5 text-slate-500" />
        <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest">Select Design Theme</h2>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {themes.map(theme => {
          const isSelected = selectedThemeId === theme.id;
          
          return (
            <div 
              key={theme.id}
              onClick={() => onSelectTheme(theme.id)}
              className={cn(
                "group relative cursor-pointer rounded-xl overflow-hidden border-2 transition-all duration-300 transform hover:-translate-y-1 hover:shadow-lg",
                isSelected 
                  ? "border-[#1877F2] shadow-md ring-4 ring-[#1877F2]/20" 
                  : "border-slate-200 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-500 bg-white dark:bg-slate-900"
              )}
            >
              {/* Preview Box - Glassmorphism preview style */}
              <div 
                className="h-28 w-full relative overflow-hidden"
                style={{ backgroundColor: theme.styles.backgroundColor }}
              >
                {/* Decorative Theme Elements */}
                <div 
                  className="absolute inset-x-4 top-4 h-6 rounded-md opacity-20"
                  style={{ backgroundColor: theme.styles.primaryColor }}
                />
                <div 
                  className="absolute left-4 top-14 w-1/2 h-4 rounded-sm opacity-20"
                  style={{ backgroundColor: theme.styles.secondaryColor }}
                />
                <div 
                  className="absolute left-4 top-20 w-1/3 h-4 rounded-sm opacity-20"
                  style={{ backgroundColor: theme.styles.accentColor }}
                />
                
                {/* Floating Selection Indicator */}
                {isSelected && (
                  <div className="absolute top-2 right-2 bg-[#1877F2] rounded-full text-white p-0.5 shadow-sm">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="p-3 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">{theme.name}</h3>
                <p className="text-xs text-slate-500 mt-0.5 truncate">{theme.family} Family</p>
                
                {/* Color Palette Preview */}
                <div className="flex gap-1 mt-3">
                  {[theme.styles.primaryColor, theme.styles.secondaryColor, theme.styles.accentColor].map((color, i) => (
                    <div 
                      key={i} 
                      className="w-4 h-4 rounded-full border border-black/10 dark:border-white/10"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
