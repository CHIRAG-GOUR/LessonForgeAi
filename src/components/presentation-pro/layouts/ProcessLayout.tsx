import React from 'react';
import { LayoutProps } from './types';
import type { SlideItem } from '@/types/presentation-v2';

/**
 * Steps that lead into one another, as distinct from a timeline of dated events.
 *
 * Both are ordered, but they are ordered for different reasons: a timeline places events against
 * time, while a process places steps against each other — each one the input to the next. Drawing
 * a process on a timeline's dot-and-rule loses that, so this uses chevrons that point forward and
 * a numbered step that carries its own body text.
 *
 * Sizes are in `em` so the slide-level auto-fit scales the whole layout with one multiplier.
 */
export const ProcessLayout: React.FC<LayoutProps> = ({
  slide,
  theme,
}) => {
  const items: SlideItem[] = Array.isArray(slide.content.items) ? slide.content.items : [];
  const steps = items.slice(0, 5);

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

      <div className="flex-1 flex flex-col justify-center gap-[0.7em] min-h-0">
        {steps.map((item, i) => (
          <div key={i} className="flex items-stretch gap-[0.9em] min-w-0">
            {/* The step marker and the connector below it. The line stops after the last step so
                the sequence has a visible end rather than trailing off. */}
            <div className="flex flex-col items-center shrink-0">
              <div
                className="w-[2.1em] h-[2.1em] rounded-full flex items-center justify-center text-[0.9em] font-bold shrink-0"
                style={{ backgroundColor: theme.primaryColor, color: theme.backgroundColor }}
              >
                {i + 1}
              </div>
              {i < steps.length - 1 && (
                <div className="w-[0.12em] flex-1 mt-[0.3em] rounded-full opacity-30" style={{ backgroundColor: theme.primaryColor }} />
              )}
            </div>

            <div className="flex-1 min-w-0 pb-[0.5em]">
              <div className="flex items-baseline gap-[0.6em] min-w-0">
                <h3
                  className="text-[1.3em] font-bold outline-none min-w-0"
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
              <p className="text-[0.95em] leading-relaxed opacity-80 mt-[0.2em] outline-none" contentEditable suppressContentEditableWarning>
                {item.text}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
