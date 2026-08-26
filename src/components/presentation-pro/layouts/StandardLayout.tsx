import React from 'react';
import { LayoutProps } from './types';
import type { SlideItem } from '@/types/presentation-v2';

/**
 * The ordinary text slide: a point, and the things that make it up.
 *
 * Standard routed to Cards, which boxes every item. Boxing is right when items are parallel and
 * independent, and wrong when they are simply the parts of one explanation — five bordered
 * panels imply five separate ideas and make a single argument look like a menu. This keeps the
 * items in one column, marked rather than boxed, and gives a picture the right-hand side when
 * there is one.
 */
export const StandardLayout: React.FC<LayoutProps> = ({
  slide,
  theme,
  hasMedia,
  mediaComponent,
}) => {
  const items: SlideItem[] = Array.isArray(slide.content.items) ? slide.content.items : [];

  return (
    <div className="flex h-full w-full">
      <div className="flex-1 flex flex-col justify-center p-[3em] min-w-0">
        <h1
          className="text-[2.7em] font-bold leading-tight outline-none"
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
          <p className="text-[1.05em] leading-relaxed opacity-90 mt-[0.7em] outline-none" contentEditable suppressContentEditableWarning>
            {slide.content.bodyText}
          </p>
        )}

        {items.length > 0 && (
          <div className="mt-[1.2em] flex flex-col gap-[0.75em]">
            {items.slice(0, 6).map((item, i) => (
              <div key={i} className="flex gap-[0.75em] min-w-0">
                {/* A marker, not a box: these are parts of one point, not separate cards. */}
                <div
                  className="w-[0.4em] shrink-0 rounded-full mt-[0.35em] mb-[0.35em]"
                  style={{ backgroundColor: theme.primaryColor, opacity: 0.55 }}
                />
                <div className="min-w-0">
                  <div className="flex items-baseline gap-[0.5em] min-w-0">
                    <h3
                      className="text-[1.15em] font-bold outline-none min-w-0"
                      style={{ color: theme.headingColor, fontFamily: theme.fontFamilyHeading }}
                      contentEditable suppressContentEditableWarning
                    >
                      {item.heading}
                    </h3>
                    {item.value && (
                      <span
                        className="text-[1em] font-black shrink-0 outline-none"
                        style={{ color: theme.primaryColor }}
                        contentEditable suppressContentEditableWarning
                      >
                        {item.value}
                      </span>
                    )}
                  </div>
                  <p className="text-[0.92em] leading-relaxed opacity-80 outline-none" contentEditable suppressContentEditableWarning>
                    {item.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {hasMedia && (
        <div className="w-[38%] shrink-0 relative">{mediaComponent}</div>
      )}
    </div>
  );
};
