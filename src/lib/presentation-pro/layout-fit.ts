import type { SlideItem, SlideRole, SlideV2 } from '@/types/presentation-v2';

/**
 * Chooses a slide's layout from the content that actually came back, and makes the content fit it.
 *
 * The outline picks a `suggestedLayout` before any content exists, which is the wrong way round:
 * a slide the outline guessed was a Hero often arrives carrying four parallel points, and Hero
 * renders no items at all — so they were generated, paid for, and silently dropped. Deciding
 * afterwards, from the shape of the real content, is what stops that.
 *
 * The second half is containment. Every layout here declares what it can hold, and content that
 * exceeds it is moved to a roomier layout rather than being clipped. `TimelineLayout` slices to
 * four items, so a six-step process quietly lost two steps before this existed.
 */

/** Layout names the outline and renderer both speak. */
export type LayoutName =
  | 'Hero' | 'Section' | 'Quote' | 'Metrics' | 'Chart'
  | 'Timeline' | 'Process' | 'Cards' | 'Comparison' | 'Standard';

/** The components that draw a slide. Each layout now has its own; five used to borrow another's. */
export type RenderComponent =
  | 'Hero' | 'Quote' | 'Metrics' | 'Timeline' | 'Cards'
  | 'Comparison' | 'Process' | 'Chart' | 'Section' | 'Standard';

interface Capacity {
  /** Which component draws this layout. */
  render: RenderComponent;
  /** Inclusive range of items the layout reads. */
  items: [min: number, max: number];
  /** Characters per item before the layout looks cramped. */
  itemChars: number;
  /** Characters of body text the layout shows well. */
  bodyChars: number;
  /** Metrics and Chart are meaningless without a figure per item. */
  needsValue?: boolean;
  media: 'required' | 'optional' | 'none';
}

/**
 * Measured against the layout components, not guessed:
 * Hero and Quote read no items, Metrics lays out 2–4 in a grid, Timeline slices to 4, and Cards
 * runs a 2–3 column grid that carries up to 6 comfortably.
 */
export const CAPACITY: Record<LayoutName, Capacity> = {
  Hero:       { render: 'Hero',       items: [0, 0], itemChars: 0,   bodyChars: 320, media: 'optional' },
  Section:    { render: 'Section',    items: [0, 0], itemChars: 0,   bodyChars: 200, media: 'optional' },
  Quote:      { render: 'Quote',      items: [0, 0], itemChars: 0,   bodyChars: 260, media: 'optional' },
  Metrics:    { render: 'Metrics',    items: [2, 4], itemChars: 90,  bodyChars: 180, needsValue: true, media: 'none' },
  // Chart draws bars, so it holds more figures than Metrics can set side by side — but it also
  // needs at least three of them. Two bars is not a comparison worth drawing, and the pair reads
  // better as two large numbers, so Metrics keeps the low end.
  Chart:      { render: 'Chart',      items: [3, 6], itemChars: 90,  bodyChars: 180, needsValue: true, media: 'none' },
  Timeline:   { render: 'Timeline',   items: [3, 4], itemChars: 140, bodyChars: 180, media: 'optional' },
  // Process stacks its steps rather than laying them across, so a fifth step still fits.
  Process:    { render: 'Process',    items: [3, 5], itemChars: 180, bodyChars: 180, media: 'optional' },
  Cards:      { render: 'Cards',      items: [2, 6], itemChars: 200, bodyChars: 240, media: 'optional' },
  Comparison: { render: 'Comparison', items: [2, 4], itemChars: 220, bodyChars: 240, media: 'optional' },
  Standard:   { render: 'Standard',   items: [1, 6], itemChars: 200, bodyChars: 320, media: 'optional' },
};

/**
 * How much each role wants each renderer, on top of what the content shape already says.
 *
 * Deliberately small. Content shape scores up to 40 for item fit and 35 for a figures or sequence
 * signal; role tops out at 18, so it settles a choice between two layouts that both fit and never
 * overrides a real signal. The point is that an opening and a comprehension check can hold the
 * same number of items and still want different treatment: the opening wants one image and one
 * line, the check wants the questions laid out where they can be read and answered.
 */
const ROLE_AFFINITY: Record<SlideRole, Partial<Record<RenderComponent, number>>> = {
  hook:     { Hero: 18, Section: 10, Metrics: 6, Chart: 6, Cards: -6, Timeline: -6, Standard: -4 },
  context:  { Section: 10, Standard: 8, Cards: 6, Hero: 4 },
  concept:  { Standard: 8, Cards: 6, Process: 6, Timeline: 4 },
  example:  { Chart: 14, Metrics: 12, Comparison: 8, Cards: 6, Timeline: 4 },
  practice: { Process: 12, Cards: 12, Standard: 8, Timeline: 6, Hero: -8, Quote: -12 },
  check:    { Cards: 14, Comparison: 10, Standard: 6, Hero: -10, Section: -10, Quote: -14, Timeline: -6 },
  summary:  { Cards: 8, Standard: 8, Hero: 6, Chart: 4, Metrics: 4 },
};

/**
 * Roles where a picture does work, and roles where it is decoration.
 *
 * A hook without an image is a wall of text at the moment attention is decided; a comprehension
 * check with a stock illustration beside the questions is noise competing with the thing the
 * student is meant to be reading.
 */
export const ROLE_WANTS_IMAGE: Record<SlideRole, boolean> = {
  hook: true, context: true, concept: true, example: true,
  practice: false, check: false, summary: false,
};

/**
 * Renderers that show order — a numbered run rather than a set of parallel things.
 *
 * Process used to draw with the Timeline component, so a single `render === 'Timeline'` test
 * covered both. Giving Process its own component orphaned that test, and a five-step sequence
 * scored as an ordinary card grid because nothing recognised it as ordered any more.
 */
const SEQUENCE_RENDERS: ReadonlySet<RenderComponent> = new Set(['Timeline', 'Process']);

/** What the content actually is, independent of what the outline hoped it would be. */
export interface ContentShape {
  itemCount: number;
  /** Every item carries a figure — the thing Metrics exists to show. */
  allItemsHaveValues: boolean;
  /** Items read as an ordered sequence: "Step 1", "First", "1990". */
  looksSequential: boolean;
  longestItemChars: number;
  bodyChars: number;
  hasMedia: boolean;
  isQuote: boolean;
}

const SEQUENCE_HINT = /^\s*(step\s*\d|phase\s*\d|stage\s*\d|\d{1,2}[.)]|\d{4}|first|second|third|then|finally|next)\b/i;

export function measureContent(content: SlideV2['content']): ContentShape {
  const items: SlideItem[] = Array.isArray(content.items) ? content.items : [];
  const texts = items.map(i => `${i.heading || ''} ${i.text || ''}`.trim());

  return {
    itemCount: items.length,
    allItemsHaveValues: items.length > 0 && items.every(i => String(i.value || '').trim().length > 0),
    looksSequential:
      items.length >= 3 &&
      items.filter(i => SEQUENCE_HINT.test(String(i.heading || ''))).length >= Math.ceil(items.length / 2),
    longestItemChars: texts.reduce((max, t) => Math.max(max, t.length), 0),
    bodyChars: String(content.bodyText || '').length,
    hasMedia: Boolean(content.mediaUrl || content.requiresImage),
    isQuote: false,
  };
}

export interface LayoutDecision {
  layout: LayoutName;
  render: RenderComponent;
  /** Items beyond the layout's capacity, moved into an overflow slide rather than clipped. */
  overflow: SlideItem[];
  /** Why this layout won — surfaced in logs so an odd choice can be traced. */
  reason: string;
}

/**
 * Scores a layout against real content. Negative means it cannot hold it at all.
 */
function score(layout: LayoutName, shape: ContentShape, suggested?: LayoutName): number {
  const cap = CAPACITY[layout];
  const [min, max] = cap.items;

  // A layout that renders no items cannot be given items — this is the Hero case that was
  // silently discarding content.
  if (shape.itemCount > 0 && max === 0) return -1;
  if (shape.itemCount === 0 && min > 0) return -1;
  if (cap.needsValue && !shape.allItemsHaveValues) return -1;

  let points = 0;

  // Item count inside the comfortable range.
  if (shape.itemCount >= min && shape.itemCount <= max) points += 40;
  else if (shape.itemCount > max) points += 15;           // usable, but something must overflow

  // Item text that fits without cramping.
  if (shape.longestItemChars <= cap.itemChars) points += 20;
  else points -= Math.min(20, (shape.longestItemChars - cap.itemChars) / 20);

  if (shape.bodyChars <= cap.bodyChars) points += 10;

  // Content-shape affinities — the part that makes the choice feel deliberate.
  if (shape.allItemsHaveValues && cap.needsValue) points += 35;
  if (shape.looksSequential && SEQUENCE_RENDERS.has(cap.render)) points += 35;
  if (!shape.looksSequential && SEQUENCE_RENDERS.has(cap.render)) points -= 15;
  if (shape.itemCount >= 5 && cap.render === 'Cards') points += 15;

  if (cap.media === 'none' && shape.hasMedia) points -= 10;

  // `Standard` is the catch-all, not a choice. Left on equal footing it wins ties — and because
  // the outline defaults to it, its tiebreak bonus made it win outright: half a deck came back
  // labelled Standard, which is exactly the undifferentiated look this is meant to prevent.
  if (layout === 'Standard') points -= 25;

  // The outline's guess breaks a tie; it does not decide.
  if (suggested === layout && layout !== 'Standard') points += 8;

  return points;
}

/**
 * The renderers that actually print `item.value`. Checked against the components rather than
 * inferred from `needsValue`: Cards shows a figure alongside each card even though it does not
 * require one, so treating Metrics as the only figures layout wrongly marked Cards as lossy and
 * left five figures nowhere to go.
 */
export const RENDERS_VALUES: ReadonlySet<RenderComponent> = new Set(['Metrics', 'Cards', 'Chart', 'Comparison', 'Process', 'Standard']);

/**
 * Whether a layout shows everything the slide has — no items past its capacity, and no figures
 * thrown away because the layout has nowhere to put them.
 */
function isLossless(layout: LayoutName, shape: ContentShape): boolean {
  const cap = CAPACITY[layout];
  const max = cap.items[1];
  const holdsEveryItem = max === 0 ? shape.itemCount === 0 : shape.itemCount <= max;
  const keepsValues =
    !shape.allItemsHaveValues || shape.itemCount === 0 || RENDERS_VALUES.has(cap.render);
  return holdsEveryItem && keepsValues;
}

/**
 * How close a layout has to score to the best one before it counts as a genuine contender.
 * Wide enough to cover comparable options, narrow enough that a clearly better fit still wins on
 * its own merits.
 */
const CONTENDER_BAND = 12;

/**
 * Picks the layout that fits, and returns anything that would not have fitted.
 *
 * Overflow is returned rather than dropped so the caller can put it on a continuation slide —
 * losing a process step because the component sliced the array is not an acceptable outcome.
 */
export function fitLayout(
  content: SlideV2['content'],
  suggested?: LayoutName,
  role?: SlideRole
): LayoutDecision {
  const shape = measureContent(content);

  const ranked = (Object.keys(CAPACITY) as LayoutName[])
    .map(layout => ({ layout, points: score(layout, shape, suggested) }))
    .filter(entry => entry.points >= 0)
    .sort((a, b) => b.points - a.points);

  // Nothing fits only when the content is empty; a title-only slide is a Hero.
  let winner = ranked[0]?.layout ?? 'Hero';

  // Among layouts that score about the same, always prefer one that shows the whole slide, and
  // only then let role settle it.
  //
  // Both halves of that matter. Losslessness is not a role question: three figures written as a
  // sequence scored best as a Timeline, which renders no values at all, so the figures were
  // dropped whether or not the slide had a role. And role has to come second, because adding it
  // into the score directly made the choice worse than having no role — a small penalty on the
  // right layout was enough to hand the slide to one that dropped two of its items. Ranking on
  // content, filtering to what survives, then breaking the tie on role means role can change how
  // a slide is presented but never how much of it survives.
  if (ranked.length > 1) {
    const best = ranked[0].points;
    const band = ranked.filter(entry => entry.points >= best - CONTENDER_BAND);
    const eligible = band.filter(entry => isLossless(entry.layout, shape));

    // If nothing close keeps the whole slide, the content-ranked winner stands and the excess
    // goes to an overflow slide below.
    if (eligible.length > 0) {
      const affinity = (l: LayoutName) =>
        role ? ROLE_AFFINITY[role][CAPACITY[l].render] ?? 0 : 0;
      winner = eligible
        .slice()
        .sort((a, b) => (affinity(b.layout) - affinity(a.layout)) || (b.points - a.points))[0]
        .layout;
    }
  }
  const cap = CAPACITY[winner];
  const items: SlideItem[] = Array.isArray(content.items) ? content.items : [];

  const overflow = cap.items[1] > 0 && items.length > cap.items[1]
    ? items.slice(cap.items[1])
    : [];

  // Describes why *this* layout won, not just what the content looked like. The two can differ:
  // five items each carrying a figure go to Cards rather than Metrics, because Metrics holds
  // four and Cards renders the figure prominently anyway — and a reason that only described the
  // content read like a bug in that case.
  const capped = cap.items[1] > 0 && shape.itemCount > cap.items[1];
  const reason =
    shape.itemCount === 0 ? 'no items'
      : cap.needsValue ? `${shape.itemCount} figures`
      : SEQUENCE_RENDERS.has(cap.render) ? 'items read as a sequence'
      : shape.allItemsHaveValues && capped
        ? `${shape.itemCount} figures, more than ${winner === 'Cards' ? 'Metrics' : winner} holds`
        : `${shape.itemCount} parallel items`;

  return { layout: winner, render: cap.render, overflow, reason };
}

/** Trims a slide's items to what its layout can show, so nothing is clipped at render time. */
export function applyFit(content: SlideV2['content'], decision: LayoutDecision): SlideV2['content'] {
  const cap = CAPACITY[decision.layout];
  const items: SlideItem[] = Array.isArray(content.items) ? content.items : [];
  if (cap.items[1] === 0) return { ...content, items: [] };
  if (items.length <= cap.items[1]) return content;
  return { ...content, items: items.slice(0, cap.items[1]) };
}
