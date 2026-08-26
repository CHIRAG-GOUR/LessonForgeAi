import type { DifferentiationLevel, SlideV2 } from '@/types/presentation-v2';

/**
 * Shows a slide at one of its three pitches.
 *
 * A view over a single slide rather than three separate slides. The teacher switches pitch to
 * print the support version for one group and the stretch version for another, and nothing is
 * regenerated — the three were written together precisely so they would stay the same lesson.
 *
 * Falls back to the core fields whenever a pitch is missing, which covers every deck generated
 * before differentiation existed as well as any slide where the model returned only the core.
 * Silently showing an empty slide would be a far worse failure than showing the core one.
 */
export function applyLevel(content: SlideV2['content'], level: DifferentiationLevel): SlideV2['content'] {
  if (level === 'core') return content;

  const variant = content.variants?.[level];
  if (!variant) return content;

  // Emptiness has to count as absence here. `??` treats '' as a value the model meant to give,
  // so a variant that came back with an empty body blanked the slide — and because the toggle
  // appears whenever *any* slide carries a pitch, one hollow slide is enough to show a teacher a
  // blank in front of a class.
  const body = variant.bodyText?.trim() ? variant.bodyText : content.bodyText;
  const items = Array.isArray(variant.items) && variant.items.length > 0 ? variant.items : content.items;

  return { ...content, bodyText: body, items };
}

/** Whether this slide actually has something else to show at the given pitch. */
export function hasLevel(content: SlideV2['content'], level: DifferentiationLevel): boolean {
  if (level === 'core') return true;
  const variant = content.variants?.[level];
  return Boolean(variant && (variant.bodyText?.trim() || (variant.items && variant.items.length > 0)));
}

/** The speaker notes for a pitch, since the teacher reading them is teaching that version. */
export function notesForLevel(slide: SlideV2, level: DifferentiationLevel): string {
  if (level === 'core') return slide.speakerNotes || '';
  return slide.content.variants?.[level]?.speakerNotes?.trim() || slide.speakerNotes || '';
}
