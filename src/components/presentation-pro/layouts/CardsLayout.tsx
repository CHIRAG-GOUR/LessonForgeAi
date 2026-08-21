import React from 'react';
import { LayoutProps } from './types';
import { cn } from '@/lib/utils';
import type { SlideItem } from '@/types/presentation-v2';

export const CardsLayout: React.FC<LayoutProps> = ({
  slide,
  theme,
  hasMedia,
  mediaComponent,
  variant,
}) => {
  const cardLayoutVariant = variant % 2;
  return (
    <div className="flex flex-col h-full w-full p-12 lg:p-16 relative">
      {hasMedia && cardLayoutVariant === 1 && (
        <div className="absolute top-0 right-0 w-1/3 h-full opacity-10 dark:opacity-20 pointer-events-none mix-blend-luminosity">
          {mediaComponent}
          <div className="absolute inset-0 bg-gradient-to-r from-background to-transparent w-full"></div>
        </div>
      )}
      <div className="mb-10 max-w-3xl relative z-10">
        <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-4 outline-none" style={{ color: theme.headingColor, fontFamily: theme.fontFamilyHeading }} contentEditable suppressContentEditableWarning>
          {slide.content.title}
        </h1>
        {slide.content.subtitle && (
          <h2 className="text-2xl font-medium mb-4 outline-none" style={{ color: theme.primaryColor }} contentEditable suppressContentEditableWarning>
            {slide.content.subtitle}
          </h2>
        )}
        {slide.content.bodyText && (
          <p className="text-xl outline-none opacity-90" contentEditable suppressContentEditableWarning>
            {slide.content.bodyText}
          </p>
        )}
      </div>

      {slide.content.items && slide.content.items.length > 0 && (
        <div className={cn("grid gap-6 mt-auto relative z-10", slide.content.items.length > 2 ? "grid-cols-2 lg:grid-cols-3" : "grid-cols-1 md:grid-cols-2", cardLayoutVariant === 0 ? "items-stretch" : "items-start")}>
          {slide.content.items.map((item: SlideItem, i: number) => (
            <div key={i} className={cn("p-8 transition-all h-full", theme.cardStyle === 'flat' && "bg-black/5 dark:bg-white/5", theme.cardStyle === 'shadow' && "bg-white dark:bg-slate-800 shadow-xl border border-slate-100 dark:border-slate-700", theme.cardStyle === 'border' && "border-2 border-current", theme.cardStyle === 'glass' && "bg-white/10 dark:bg-black/20 backdrop-blur-md border border-white/20")} style={{ borderRadius: theme.borderRadius }}>
              {item.value && (
                <div className="text-5xl font-black mb-4 outline-none tracking-tight" style={{ color: theme.primaryColor }} contentEditable suppressContentEditableWarning>
                  {item.value}
                </div>
              )}
              <h3 className="text-2xl font-bold mb-3 outline-none" style={{ color: theme.headingColor, fontFamily: theme.fontFamilyHeading }} contentEditable suppressContentEditableWarning>
                {item.heading}
              </h3>
              <p className="text-base outline-none opacity-80 leading-relaxed" contentEditable suppressContentEditableWarning>
                {item.text}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
