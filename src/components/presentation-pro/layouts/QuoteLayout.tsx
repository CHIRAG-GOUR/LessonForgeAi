import React from 'react';
import { LayoutProps } from './types';

export const QuoteLayout: React.FC<LayoutProps> = ({
  slide,
  theme,
  hasMedia,
  mediaComponent,
}) => {
  return (
    <div className="relative flex flex-col justify-center items-center h-full text-center p-[3.5em] w-full">
      {hasMedia && (
        <>
          <div className="absolute inset-0">{mediaComponent}</div>
          {/* A scrim, not a fade. The picture stays a picture and the words stay legible on top of
              it; the previous twenty-per-cent blend achieved neither. */}
          <div className="absolute inset-0 bg-black/55" />
        </>
      )}
      <span className="text-[5em] mb-[0.2em] leading-none relative z-10" style={{ color: theme.primaryColor, opacity: 0.2 }}>&quot;</span>
      <h2 
        className="text-[2.9em] font-bold leading-tight mb-[0.5em] relative z-10 outline-none max-w-[30em] focus:ring-2 focus:ring-indigo-500/50 rounded"
        style={{ color: hasMedia ? '#ffffff' : theme.headingColor, fontFamily: theme.fontFamilyHeading }}
        contentEditable suppressContentEditableWarning
      >
        {slide.content.title}
      </h2>
      {slide.content.subtitle && (
        <h3 
          className="text-[1.3em] font-medium relative z-10 outline-none focus:ring-2 focus:ring-indigo-500/50 rounded uppercase tracking-widest"
          style={{ color: theme.primaryColor }}
          contentEditable suppressContentEditableWarning
        >
          — {slide.content.subtitle}
        </h3>
      )}
    </div>
  );
};
