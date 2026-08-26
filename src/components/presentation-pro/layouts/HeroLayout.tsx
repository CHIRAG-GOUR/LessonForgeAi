import React from 'react';
import { LayoutProps } from './types';

/**
 * Heading size for the immersive Hero, scaled to the glass card rather than fixed.
 *
 * Mirrors the tiers used by the shared text block: a long title at a fixed 72px wraps past the
 * card and the slide frame clips it.
 */
function heroTitleSize(title?: string): string {
  const length = (title || '').length;
  if (length <= 30) return 'clamp(1.75rem, 9cqw, 4.5rem)';
  if (length <= 55) return 'clamp(1.5rem, 7cqw, 3.5rem)';
  if (length <= 90) return 'clamp(1.25rem, 5.5cqw, 2.75rem)';
  return 'clamp(1.05rem, 4.5cqw, 2.25rem)';
}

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
        <div className="relative z-10 bg-white/10 dark:bg-black/30 backdrop-blur-xl p-12 lg:p-20 rounded-3xl border border-white/20 shadow-2xl max-w-5xl w-full overflow-hidden"
             style={{ borderRadius: theme.borderRadius, containerType: 'inline-size' }}>
          <div className="flex flex-col items-center text-center">
            <h1 className="font-bold leading-tight mb-[0.4em] outline-none text-white drop-shadow-md"
                style={{ fontSize: heroTitleSize(slide.content.title), fontFamily: theme.fontFamilyHeading }}
                contentEditable suppressContentEditableWarning>
              {slide.content.title}
            </h1>
            {slide.content.subtitle && (
              <h2 className="font-medium mb-[0.6em] outline-none text-white/90 drop-shadow"
                  style={{ fontSize: 'clamp(1rem, 3.2cqw, 1.875rem)' }}
                  contentEditable suppressContentEditableWarning>
                {slide.content.subtitle}
              </h2>
            )}
            {slide.content.bodyText && (
              <p className="max-w-3xl outline-none text-white/80"
                 style={{ fontSize: 'clamp(0.8rem, 2.2cqw, 1.25rem)' }}
                 contentEditable suppressContentEditableWarning>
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
