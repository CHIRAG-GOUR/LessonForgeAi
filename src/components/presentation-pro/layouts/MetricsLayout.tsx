import React from 'react';
import { LayoutProps } from './types';
import { cn } from '@/lib/utils';
import type { SlideItem } from '@/types/presentation-v2';

export const MetricsLayout: React.FC<LayoutProps> = ({
  slide,
  theme,
}) => {
  return (
    <div className="flex flex-col h-full w-full p-[3em]">
      <div className="flex justify-between items-end mb-[1.8em]">
        <div className="max-w-[38em]">
          <h1 className="text-[2.6em] font-bold leading-tight mb-[0.4em] outline-none" style={{ color: theme.headingColor, fontFamily: theme.fontFamilyHeading }} contentEditable suppressContentEditableWarning>
            {slide.content.title}
          </h1>
          {slide.content.subtitle && (
            <h2 className="text-[1.3em] font-medium outline-none" style={{ color: theme.primaryColor }} contentEditable suppressContentEditableWarning>
              {slide.content.subtitle}
            </h2>
          )}
        </div>
      </div>
      <div className="flex-1 grid grid-cols-2 lg:grid-cols-4 gap-[1.1em] content-center">
        {slide.content.items?.map((item: SlideItem, i: number) => (
          <div key={i} className={cn("p-[1.4em] flex flex-col items-center text-center transition-all h-full justify-center min-w-0", theme.cardStyle === 'flat' && "bg-black/5 dark:bg-white/5", theme.cardStyle === 'shadow' && "bg-white dark:bg-slate-800 shadow-xl", theme.cardStyle === 'border' && "border-2 border-current", theme.cardStyle === 'glass' && "bg-white/10 dark:bg-black/20 backdrop-blur-md")} style={{ borderRadius: theme.borderRadius }}>
            <div className="text-[3.4em] font-black mb-[0.25em] outline-none tracking-tighter leading-none" style={{ color: theme.primaryColor, fontFamily: theme.fontFamilyHeading }} contentEditable suppressContentEditableWarning>
              {item.value || '0%'}
            </div>
            <h3 className="text-[1.15em] font-bold mb-[0.25em] outline-none" style={{ color: theme.headingColor }} contentEditable suppressContentEditableWarning>{item.heading}</h3>
            <p className="text-[0.85em] outline-none opacity-80" contentEditable suppressContentEditableWarning>{item.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
