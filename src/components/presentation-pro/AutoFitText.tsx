'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

/**
 * Shrinks a slide's text until it actually fits the slide.
 *
 * A slide is a fixed 16:9 box with `overflow: hidden`, so anything too tall is not scrolled — it
 * is cut off. Sizing type from the title's character count gets close but cannot be right, because
 * what overflows is the *wrapped* height, which depends on the words, the font, the column width
 * and how much body text came back with it. A thirty-character title fits on one line in a wide
 * column and three in a narrow one.
 *
 * So this measures instead of guessing. Everything inside is sized in `em`, one multiplier scales
 * the lot, and a binary search finds the largest multiplier whose laid-out height still fits.
 *
 * Two details that matter:
 *
 * - The measurement is `getBoundingClientRect().height` of the inner element, not the outer's
 *   `scrollHeight`. Slide text is vertically centred, and a centred flex child that overflows
 *   spills equally above and below; the part above is unreachable and `scrollHeight` does not
 *   count it, so a badly overflowing slide can measure as fitting.
 * - The search writes a CSS custom property rather than a font size, so the responsive
 *   container-query sizing underneath still does its job and this only scales it down.
 */

/** Smallest multiplier worth applying — past this, text is too small to read and the slide needs less on it. */
const MIN_SCALE = 0.42;
/** Enough halvings to land within ~0.2% of the true bound. */
const SEARCH_STEPS = 9;
/** Sub-pixel slack, so a rounding difference does not trigger a pointless shrink. */
const SLACK_PX = 1;

interface AutoFitTextProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /** Changing this re-runs the fit — pass whatever identifies the content being shown. */
  fitKey?: string | number;
  minScale?: number;
  /** Classes for the inner element the multiplier is written to. Layouts that fill the slide need `h-full`. */
  innerClassName?: string;
}

export const AutoFitText: React.FC<AutoFitTextProps> = ({
  children,
  className,
  style,
  fitKey,
  minScale = MIN_SCALE,
  innerClassName,
}) => {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  const fit = useCallback(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const availableH = outer.clientHeight;
    const availableW = outer.clientWidth;
    if (availableH <= 0 || availableW <= 0) return;

    const outerRect = outer.getBoundingClientRect();

    /**
     * The real extent of the content, as the union of every descendant's box.
     *
     * Measuring the wrapper alone is not enough. A Cards slide hands the wrapper `h-full`, so its
     * own rect is exactly the container's however far the cards spill past it — the wrapper
     * measures as fitting while a thousand pixels of text sit outside the slide. The union of the
     * children is what actually overflows, and it is also correct for centred content, where the
     * part that spills upward is invisible to `scrollHeight`.
     *
     * Images are skipped: shrinking type does not shrink a picture, so letting one drive the
     * search only pushes the text to its minimum for no gain.
     */
    const fitsAt = (scale: number): boolean => {
      inner.style.setProperty('--lf-fit', String(scale));

      let top = Infinity;
      let bottom = -Infinity;
      let right = -Infinity;
      // Reading a rect forces the layout the write above invalidated.
      for (const node of inner.querySelectorAll<HTMLElement>('*')) {
        if (node.tagName === 'IMG' || node.tagName === 'SVG' || node.tagName === 'VIDEO') continue;
        const r = node.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        if (r.top < top) top = r.top;
        if (r.bottom > bottom) bottom = r.bottom;
        if (r.right > right) right = r.right;
      }
      if (bottom === -Infinity) return true;

      return (
        top >= outerRect.top - SLACK_PX &&
        bottom <= outerRect.top + availableH + SLACK_PX &&
        right <= outerRect.left + availableW + SLACK_PX
      );
    };

    if (fitsAt(1)) return;

    let low = minScale;
    let high = 1;
    let best = minScale;
    for (let step = 0; step < SEARCH_STEPS; step++) {
      const mid = (low + high) / 2;
      if (fitsAt(mid)) {
        best = mid;
        low = mid;
      } else {
        high = mid;
      }
    }
    inner.style.setProperty('--lf-fit', String(best));
  }, [minScale]);

  // Before paint, so the reader never sees the oversized frame.
  useLayoutEffect(() => {
    fit();
  }, [fit, fitKey, children]);

  useEffect(() => {
    const outer = outerRef.current;
    if (!outer || typeof ResizeObserver === 'undefined') return;

    // Only the outer box is observed. Writing `--lf-fit` resizes the inner text but never the
    // outer, which is sized by the slide, so this cannot feed itself.
    const observer = new ResizeObserver(() => fit());
    observer.observe(outer);

    // Web fonts land after first paint and change every measurement taken before they do.
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    fonts?.ready?.then(() => fit()).catch(() => {});

    return () => observer.disconnect();
  }, [fit]);

  return (
    <div
      ref={outerRef}
      className={className}
      style={{ ...style, overflow: 'hidden' }}
    >
      <div
        ref={innerRef}
        className={innerClassName}
        style={{ ['--lf-fit' as string]: 1, fontSize: 'calc(var(--lf-base, 1rem) * var(--lf-fit, 1))' }}
      >
        {children}
      </div>
    </div>
  );
};
