import React from 'react';
import { LayoutProps } from './types';
import type { SlideItem } from '@/types/presentation-v2';

export const TimelineLayout: React.FC<LayoutProps> = ({
  slide,
  theme,
}) => {
  return (
    <div className="flex flex-col h-full w-full p-12 lg:p-16">
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-5xl font-bold leading-tight mb-4 outline-none mx-auto" style={{ color: theme.headingColor, fontFamily: theme.fontFamilyHeading }} contentEditable suppressContentEditableWarning>
          {slide.content.title}
        </h1>
        {slide.content.subtitle && (
          <h2 className="text-xl font-medium outline-none mx-auto" style={{ color: theme.primaryColor }} contentEditable suppressContentEditableWarning>
            {slide.content.subtitle}
          </h2>
        )}
      </div>
      <div className="flex-1 flex flex-col justify-center max-w-5xl mx-auto w-full">
        <div className="flex justify-between items-start relative w-full gap-8">
          {/* Connector line */}
          <div className="absolute top-6 left-0 right-0 h-1 rounded-full opacity-20 z-0" style={{ backgroundColor: theme.primaryColor }} />
          
          {slide.content.items?.slice(0, 4).map((item: SlideItem, i: number) => (
            <div key={i} className="flex-1 relative z-10 pt-2">
              <div className="w-10 h-10 rounded-full border-4 mx-auto mb-6 bg-white dark:bg-slate-900 shadow-lg flex items-center justify-center text-sm font-bold" style={{ borderColor: theme.primaryColor, color: theme.primaryColor }}>
                {i + 1}
              </div>
              <h3 className="text-xl font-bold mb-3 text-center outline-none" style={{ color: theme.headingColor, fontFamily: theme.fontFamilyHeading }} contentEditable suppressContentEditableWarning>
                {item.heading}
              </h3>
              <p className="text-sm text-center outline-none opacity-80" contentEditable suppressContentEditableWarning>
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
