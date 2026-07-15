import React from 'react';
import { LayoutProps } from './types';

export const QuoteLayout: React.FC<LayoutProps> = ({
  slide,
  theme,
  hasMedia,
  mediaComponent,
}) => {
  return (
    <div className="relative flex flex-col justify-center items-center h-full text-center p-12 lg:p-24 w-full">
      {hasMedia && (
        <>
          <div className="absolute inset-0 opacity-20 dark:opacity-30 mix-blend-overlay">{mediaComponent}</div>
          <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent"></div>
        </>
      )}
      <span className="text-8xl md:text-9xl mb-4 relative z-10" style={{ color: theme.primaryColor, opacity: 0.2 }}>&quot;</span>
      <h2 
        className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-8 relative z-10 outline-none max-w-5xl focus:ring-2 focus:ring-indigo-500/50 rounded"
        style={{ color: theme.headingColor, fontFamily: theme.fontFamilyHeading }}
        contentEditable suppressContentEditableWarning
      >
        {slide.content.title}
      </h2>
      {slide.content.subtitle && (
        <h3 
          className="text-2xl font-medium relative z-10 outline-none focus:ring-2 focus:ring-indigo-500/50 rounded uppercase tracking-widest"
          style={{ color: theme.primaryColor }}
          contentEditable suppressContentEditableWarning
        >
          — {slide.content.subtitle}
        </h3>
      )}
    </div>
  );
};
