import React from 'react';
import { LayoutProps } from './types';

export const HeroLayout: React.FC<LayoutProps> = ({
  slide,
  theme,
  hasMedia,
  mediaComponent,
  variant,
  textContent
}) => {
  if (hasMedia && variant === 0) {
    // Split Right
    return (
      <div className="flex h-full w-full">
        <div className="w-1/2 p-12 lg:p-20 flex flex-col justify-center">{textContent('left')}</div>
        <div className="w-1/2">{mediaComponent}</div>
      </div>
    );
  } else if (hasMedia && variant === 1) {
    // Immersive Background with floating glass card
    return (
      <div className="relative h-full w-full flex items-center justify-center p-12">
        <div className="absolute inset-0">{mediaComponent}</div>
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm"></div>
        <div className="relative z-10 bg-white/10 dark:bg-black/30 backdrop-blur-xl p-12 lg:p-20 rounded-3xl border border-white/20 shadow-2xl max-w-5xl w-full"
             style={{ borderRadius: theme.borderRadius }}>
          <div className="flex flex-col items-center text-center">
            <h1 className="text-5xl md:text-7xl font-bold leading-tight mb-6 outline-none text-white drop-shadow-md"
                style={{ fontFamily: theme.fontFamilyHeading }} contentEditable suppressContentEditableWarning>
              {slide.content.title}
            </h1>
            {slide.content.subtitle && (
              <h2 className="text-3xl font-medium mb-8 outline-none text-white/90 drop-shadow" contentEditable suppressContentEditableWarning>
                {slide.content.subtitle}
              </h2>
            )}
            {slide.content.bodyText && (
              <p className="text-xl max-w-3xl outline-none text-white/80" contentEditable suppressContentEditableWarning>
                {slide.content.bodyText}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  } else if (hasMedia && variant === 2) {
    // Split Left
    return (
      <div className="flex h-full w-full">
        <div className="w-1/2">{mediaComponent}</div>
        <div className="w-1/2 p-12 lg:p-20 flex flex-col justify-center">{textContent('left')}</div>
      </div>
    );
  } else {
    // Center Minimal
    return (
      <div className="flex h-full w-full items-center justify-center p-12">
        {textContent('center')}
      </div>
    );
  }
};
