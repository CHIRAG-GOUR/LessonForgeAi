import React from 'react';
import { LayoutProps } from './types';

/**
 * A divider between parts of the deck.
 *
 * Section routed to Hero, which is the deck's opening slide — the same full-bleed treatment, the
 * same weight. That made every section break look like another beginning. A divider has the
 * opposite job: it should register as a pause and hand attention to what follows, so it is
 * deliberately quieter than a Hero and carries a rule and a marker rather than a picture.
 */
export const SectionLayout: React.FC<LayoutProps> = ({
  slide,
  theme,
  hasMedia,
  mediaComponent,
}) => (
  <div className="relative flex flex-col h-full w-full justify-center p-[3.5em] overflow-hidden">
    {hasMedia && (
      <>
        <div className="absolute inset-0">{mediaComponent}</div>
        {/* Enough scrim to read a heading over, not so much that the picture disappears. At 0.82
            the image was a barely-there smudge, which is the worst of both. */}
        <div className="absolute inset-0 bg-black/50" />
      </>
    )}

    {/* A rule down the left edge, so the slide reads as a boundary rather than a title card. */}
    <div
      className="absolute left-0 top-[18%] bottom-[18%] w-[0.35em] rounded-r-full"
      style={{ backgroundColor: theme.primaryColor }}
    />

    <div className="relative z-10 max-w-[80%]">
      {slide.content.subtitle && (
        <div
          className="text-[0.8em] font-bold uppercase tracking-[0.22em] mb-[1em] outline-none"
          style={{ color: hasMedia ? '#ffffff' : theme.primaryColor, opacity: hasMedia ? 0.85 : 1 }}
          contentEditable suppressContentEditableWarning
        >
          {slide.content.subtitle}
        </div>
      )}

      <h1
        className="text-[3.4em] font-bold leading-[1.05] outline-none"
        style={{ color: hasMedia ? '#ffffff' : theme.headingColor, fontFamily: theme.fontFamilyHeading }}
        contentEditable suppressContentEditableWarning
      >
        {slide.content.title}
      </h1>

      {slide.content.bodyText && (
        <p
          className="text-[1.05em] leading-relaxed opacity-80 mt-[0.9em] max-w-[34em] outline-none"
          style={hasMedia ? { color: '#ffffff' } : undefined}
          contentEditable suppressContentEditableWarning
        >
          {slide.content.bodyText}
        </p>
      )}
    </div>
  </div>
);
