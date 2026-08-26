import React from 'react';
import { LayoutProps } from './types';
import { cn } from '@/lib/utils';
import type { SlideItem } from '@/types/presentation-v2';

/**
 * Sets items against each other rather than merely beside each other.
 *
 * A comparison drawn as a plain card grid reads as a list — the audience has to work out that
 * column two is the counterpart of column one. Columns of equal weight, separated by a rule and
 * headed by their own label, say it without a sentence.
 *
 * Sizes are in `em` throughout so the slide-level auto-fit can scale the whole layout with one
 * multiplier; fixed `text-2xl` classes would ignore it and overflow the slide.
 */
export const ComparisonLayout: React.FC<LayoutProps> = ({
  slide,
  theme,
  hasMedia,
  mediaComponent,
}) => {
  const items: SlideItem[] = Array.isArray(slide.content.items) ? slide.content.items : [];
  const columns = Math.min(items.length || 2, 4);

  return (
    <div className="flex flex-col h-full w-full p-[3em] relative">
      {hasMedia && (
        <div className="absolute inset-0 opacity-[0.07] dark:opacity-[0.12] pointer-events-none">
          {mediaComponent}
        </div>
      )}

      <div className="mb-[1.6em] relative z-10">
        <h1
          className="text-[2.6em] font-bold leading-tight outline-none"
          style={{ color: theme.headingColor, fontFamily: theme.fontFamilyHeading }}
          contentEditable suppressContentEditableWarning
        >
          {slide.content.title}
        </h1>
        {slide.content.subtitle && (
          <h2
            className="text-[1.3em] font-medium mt-[0.4em] outline-none"
            style={{ color: theme.primaryColor }}
            contentEditable suppressContentEditableWarning
          >
            {slide.content.subtitle}
          </h2>
        )}
        {slide.content.bodyText && (
          <p className="text-[1em] mt-[0.6em] opacity-90 outline-none" contentEditable suppressContentEditableWarning>
            {slide.content.bodyText}
          </p>
        )}
      </div>

      <div
        className="flex-1 grid relative z-10 items-stretch"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {items.slice(0, columns).map((item, i) => (
          <div
            key={i}
            className={cn(
              'flex flex-col px-[1.4em] py-[1em] min-w-0',
              // The rule between columns is what makes this read as a comparison rather than a row
              // of cards. It belongs between them, so the first column does not get one.
              i > 0 && 'border-l'
            )}
            style={i > 0 ? { borderColor: `${theme.primaryColor}33` } : undefined}
          >
            <div
              className="text-[0.7em] font-bold uppercase tracking-[0.14em] mb-[0.8em]"
              style={{ color: theme.primaryColor }}
            >
              {String.fromCharCode(65 + i)}
            </div>

            {item.value && (
              <div
                className="text-[2.4em] font-black leading-none mb-[0.3em] outline-none tracking-tight"
                style={{ color: theme.primaryColor, fontFamily: theme.fontFamilyHeading }}
                contentEditable suppressContentEditableWarning
              >
                {item.value}
              </div>
            )}

            <h3
              className="text-[1.35em] font-bold mb-[0.5em] outline-none"
              style={{ color: theme.headingColor, fontFamily: theme.fontFamilyHeading }}
              contentEditable suppressContentEditableWarning
            >
              {item.heading}
            </h3>
            <p className="text-[0.95em] leading-relaxed opacity-80 outline-none" contentEditable suppressContentEditableWarning>
              {item.text}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
