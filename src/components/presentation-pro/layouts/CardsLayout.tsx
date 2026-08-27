import React from 'react';
import { LayoutProps } from './types';
import { cn } from '@/lib/utils';
import type { SlideItem } from '@/types/presentation-v2';

/**
 * A set of parallel points, with a picture beside them when there is one.
 *
 * The picture used to be laid behind the text at ten per cent opacity as a watermark. That fails
 * twice over: it is not legible as a picture, and because generated classroom art carries its own
 * lettering, the ghosted words showed through and collided with the real text — the slide read as
 * a rendering fault rather than a design. A picture is content, so it gets its own column.
 *
 * Sizes are in `em` so the slide-level auto-fit scales the whole layout with one multiplier.
 */
export const CardsLayout: React.FC<LayoutProps> = ({
  slide,
  theme,
  hasMedia,
  mediaComponent,
}) => {
  const items: SlideItem[] = Array.isArray(slide.content.items) ? slide.content.items : [];

  // With the picture taking a third of the slide, the cards get a narrower grid rather than the
  // same one squeezed — three columns in half the width is unreadable at any size.
  const columns = hasMedia
    ? (items.length <= 2 ? 1 : 2)
    : (items.length <= 2 ? items.length || 1 : items.length <= 4 ? 2 : 3);

  const cardClass = cn(
    'p-[1.1em] transition-all h-full min-w-0',
    theme.cardStyle === 'flat' && 'bg-black/5 dark:bg-white/5',
    theme.cardStyle === 'shadow' && 'bg-white dark:bg-slate-800 shadow-xl border border-slate-100 dark:border-slate-700',
    theme.cardStyle === 'border' && 'border-2 border-current',
    theme.cardStyle === 'glass' && 'bg-white/10 dark:bg-black/20 backdrop-blur-md border border-white/20'
  );

  return (
    <div className="flex h-full w-full">
      <div className="flex-1 flex flex-col justify-center p-[3em] min-w-0">
        <div className="mb-[1.2em] max-w-[46em]">
          <h1
            className="text-[2.6em] font-bold leading-tight mb-[0.35em] outline-none"
            style={{ color: theme.headingColor, fontFamily: theme.fontFamilyHeading }}
            contentEditable suppressContentEditableWarning
          >
            {slide.content.title}
          </h1>
          {slide.content.subtitle && (
            <h2
              className="text-[1.3em] font-medium mb-[0.35em] outline-none"
              style={{ color: theme.primaryColor }}
              contentEditable suppressContentEditableWarning
            >
              {slide.content.subtitle}
            </h2>
          )}
          {slide.content.bodyText && (
            <p className="text-[1.05em] leading-relaxed outline-none opacity-90" contentEditable suppressContentEditableWarning>
              {slide.content.bodyText}
            </p>
          )}
        </div>

        {items.length > 0 && (
          // Centred with the heading rather than pushed to the floor. `mt-auto` pinned the cards
          // to the bottom edge, which left a slide with short text showing a band of empty space
          // through its middle.
          <div
            className="grid gap-[0.9em] items-stretch"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {items.map((item, i) => (
              <div key={i} className={cardClass} style={{ borderRadius: theme.borderRadius }}>
                {item.value && (
                  <div
                    className="text-[2.2em] font-black mb-[0.2em] outline-none tracking-tight leading-none"
                    style={{ color: theme.primaryColor }}
                    contentEditable suppressContentEditableWarning
                  >
                    {item.value}
                  </div>
                )}
                <h3
                  className="text-[1.25em] font-bold mb-[0.3em] outline-none"
                  style={{ color: theme.headingColor, fontFamily: theme.fontFamilyHeading }}
                  contentEditable suppressContentEditableWarning
                >
                  {item.heading}
                </h3>
                <p className="text-[0.92em] outline-none opacity-80 leading-relaxed" contentEditable suppressContentEditableWarning>
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {hasMedia && (
        <div className="w-[34%] shrink-0 relative">{mediaComponent}</div>
      )}
    </div>
  );
};
