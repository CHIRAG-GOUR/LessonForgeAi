import React from 'react';
import { LayoutProps } from './types';
import type { SlideItem } from '@/types/presentation-v2';
import { parseValue } from '@/lib/presentation-pro/parse-value';

/**
 * Draws the figures, rather than only printing them larger.
 *
 * Chart routed to the Metrics component, which sets each number in big type side by side. That
 * shows the values but not the relationship between them: 97%, 2% and 1% read as three numbers
 * rather than as almost-all, a little and hardly any. A bar whose length is the value is the
 * whole point of asking for a chart.
 */

export const ChartLayout: React.FC<LayoutProps> = ({
  slide,
  theme,
}) => {
  const items: SlideItem[] = Array.isArray(slide.content.items) ? slide.content.items : [];
  const bars = items.slice(0, 6);

  const magnitudes = bars.map(item => parseValue(item.value));
  const largest = Math.max(...magnitudes.map(m => (m === null ? 0 : Math.abs(m))), 0);

  return (
    <div className="flex flex-col h-full w-full p-[3em]">
      <div className="mb-[1.4em]">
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
      </div>

      <div className="flex-1 flex flex-col justify-center gap-[0.85em] min-h-0">
        {bars.map((item, i) => {
          const magnitude = magnitudes[i];
          // A figure that could not be read still gets its row and its label — dropping it would
          // silently lose a point the model wrote. It just has no bar to draw.
          const fraction = magnitude !== null && largest > 0 ? Math.abs(magnitude) / largest : 0;

          return (
            <div key={i} className="min-w-0">
              <div className="flex items-baseline justify-between gap-[0.8em] mb-[0.28em] min-w-0">
                <h3
                  className="text-[1.05em] font-bold truncate outline-none min-w-0"
                  style={{ color: theme.headingColor, fontFamily: theme.fontFamilyHeading }}
                  contentEditable suppressContentEditableWarning
                >
                  {item.heading}
                </h3>
                <span
                  className="text-[1.15em] font-black shrink-0 tabular-nums outline-none"
                  style={{ color: theme.primaryColor }}
                  contentEditable suppressContentEditableWarning
                >
                  {item.value}
                </span>
              </div>

              <div
                className="h-[0.75em] w-full rounded-full overflow-hidden"
                style={{ backgroundColor: `${theme.primaryColor}1a` }}
              >
                <div
                  className="h-full rounded-full transition-[width] duration-700 ease-out"
                  // A readable minimum, so the smallest figure is still a visible bar rather than
                  // nothing at all.
                  style={{ width: `${Math.max(fraction * 100, fraction > 0 ? 2 : 0)}%`, backgroundColor: theme.primaryColor }}
                />
              </div>

              {item.text && (
                <p className="text-[0.8em] opacity-70 mt-[0.25em] outline-none" contentEditable suppressContentEditableWarning>
                  {item.text}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
