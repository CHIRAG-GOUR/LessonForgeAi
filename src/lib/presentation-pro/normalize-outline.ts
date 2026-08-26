import type { PresentationOutline, OutlineSlide } from '@/types/presentation-v2';

/**
 * Fills in the fields the model does not produce, at the point the outline is adopted.
 *
 * `OutlineSlide` declares `id` as required, but the generation schema has no `id` in it — the
 * model returns slideNumber, title, role, intent and a layout hint, and the response is then cast
 * straight to the type. So every slide arrived without an id, which React saw as a list of
 * children with `key={undefined}`, and a title that is briefly absent while the outline streams
 * flipped the editor's inputs from uncontrolled to controlled mid-render.
 *
 * Normalising once here rather than defending in each component keeps the invariant in one place:
 * past this function an outline slide really has the fields its type says it has.
 */
export function normalizeOutline(raw: unknown): PresentationOutline {
  const outline = (raw ?? {}) as Partial<PresentationOutline> & Record<string, unknown>;
  const slides = Array.isArray(outline.slides) ? outline.slides : [];

  return {
    presentationTitle: String(outline.presentationTitle ?? ''),
    targetAudience: String(outline.targetAudience ?? ''),
    tone: String(outline.tone ?? ''),
    narrative: typeof outline.narrative === 'string' ? outline.narrative : undefined,
    slides: slides.map((slide, index) => normalizeSlide(slide, index)),
  };
}

function normalizeSlide(raw: unknown, index: number): OutlineSlide {
  const slide = (raw ?? {}) as Partial<OutlineSlide> & Record<string, unknown>;

  return {
    ...slide,
    // Derived from position rather than random, so the id is stable across the partial updates
    // that arrive while the outline streams in. A fresh id per update would remount every row on
    // every keystroke of generated text and throw away focus and caret position with it.
    id: typeof slide.id === 'string' && slide.id ? slide.id : `slide-${index}`,
    slideNumber: typeof slide.slideNumber === 'number' ? slide.slideNumber : index + 1,
    title: typeof slide.title === 'string' ? slide.title : '',
    intent: typeof slide.intent === 'string' ? slide.intent : '',
  };
}
