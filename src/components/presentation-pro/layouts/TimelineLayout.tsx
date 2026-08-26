import React from 'react';
import { LayoutProps } from './types';
import type { SlideItem } from '@/types/presentation-v2';

export const TimelineLayout: React.FC<LayoutProps> = ({
  slide,
  theme,
}) => {
  return (
    <div className="flex flex-col h-full w-full p-[3em]">
      <div className="text-center mb-[2em]">
        <h1 className="text-[2.6em] font-bold leading-tight mb-[0.4em] outline-none mx-auto" style={{ color: theme.headingColor, fontFamily: theme.fontFamilyHeading }} contentEditable suppressContentEditableWarning>
          {slide.content.title}
        </h1>
        {slide.content.subtitle && (
          <h2 className="text-[1.2em] font-medium outline-none mx-auto" style={{ color: theme.primaryColor }} contentEditable suppressContentEditableWarning>
            {slide.content.subtitle}
          </h2>
        )}
      </div>
      <div className="flex-1 flex flex-col justify-center max-w-[62em] mx-auto w-full">
        <div className="flex justify-between items-start relative w-full gap-[1.2em]">
          {/* Connector line */}
          <div className="absolute top-[1.25em] left-0 right-0 h-[0.12em] rounded-full opacity-20 z-0" style={{ backgroundColor: theme.primaryColor }} />
          
          {slide.content.items?.slice(0, 4).map((item: SlideItem, i: number) => (
            <div key={i} className="flex-1 relative z-10 pt-[0.25em] min-w-0">
              <div className="w-[2.1em] h-[2.1em] rounded-full border-[0.2em] mx-auto mb-[0.9em] bg-white dark:bg-slate-900 shadow-lg flex items-center justify-center text-[0.85em] font-bold" style={{ borderColor: theme.primaryColor, color: theme.primaryColor }}>
                {i + 1}
              </div>
              <h3 className="text-[1.2em] font-bold mb-[0.35em] text-center outline-none" style={{ color: theme.headingColor, fontFamily: theme.fontFamilyHeading }} contentEditable suppressContentEditableWarning>
                {item.heading}
              </h3>
              <p className="text-[0.85em] text-center outline-none opacity-80" contentEditable suppressContentEditableWarning>
                {item.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
