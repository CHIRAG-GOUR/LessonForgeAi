import type { SlideRole } from '@/types/presentation-v2';

/** The slide the outline planned, as the writer receives it. */
export interface PlannedSlide {
  title: string;
  intent: string;
  role?: SlideRole | string;
}

/** Everything the writer needs to know about the deck this slide sits in. */
export interface SlidePromptContext {
  presentationTitle?: string;
  targetAudience?: string;
  tone?: string;
  narrative?: string | null;
  deckOutline?: string[];
  slidePosition?: number;
  slideCount?: number;
}

/**
 * Builds the writer's instructions for one slide.
 *
 * Lives outside the route so it can be exercised directly. Testing a copy of a prompt only
 * proves the copy works, and prompt text is exactly the kind of thing that drifts apart.
 */
export function buildSlidePrompt(
  slide: PlannedSlide,
  presentationContext: SlidePromptContext,
  curriculumContext = ''
): string {
  // What each slide is *for*, spelled out for the writer. Without this a slide knows its title
  // and its position and nothing else, so an opening, a worked example and a comprehension
  // check all come back as the same three-bullet explainer in a different hat.
  const ROLE_BRIEF: Record<string, string> = {
    hook: 'This slide opens. Start from something the audience already recognises and turn it into a question they now want answered. Do not summarise what is coming; make them want it. One idea, no list.',
    context: 'This slide establishes what the audience already knows and why the topic matters now. Anchor it to something concrete they have met before.',
    concept: 'This slide introduces the new idea itself. Define it precisely, and break it into its parts if it genuinely has parts.',
    example: 'This slide makes the idea concrete: a worked case, a real instance, or the figures. Prefer specifics with numbers, names, dates over restating the concept.',
    practice: 'This slide gives the audience something to do. Write the actual task or question they attempt, not a description of an activity.',
    check: 'This slide tests whether the idea landed. Write real questions or a decision to make. Do not restate the explanation and do not include the answers on the slide, they go in the speaker notes.',
    summary: 'This slide consolidates. State what has been established in its final form and point at what follows. No new material.',
  };
  const role = typeof slide.role === 'string' ? slide.role.toLowerCase() : '';
  const roleBrief = ROLE_BRIEF[role]
    ? `ROLE
${ROLE_BRIEF[role]}

`
    : '';

  // Roles where an image does work, and roles where it competes with the thing being read.
  const imageRule =
    role === 'check' || role === 'practice'
      ? "- This slide is something the audience works through. Set 'requiresImage' false unless the task genuinely cannot be understood without a picture — a diagram to label, a source to read. A decorative image next to a question competes with it."
      : role === 'hook'
        ? "- This slide opens the deck. Set 'requiresImage' true and make the picture carry the idea; an opening that is all text loses the room."
        : "- Set 'requiresImage' true when a picture would carry meaning — a subject, a place, a process, a scene. Set it false for slides that are mostly numbers or text blocks, where an image is just decoration.";

  const outlineList = Array.isArray(presentationContext.deckOutline)
    ? presentationContext.deckOutline.join(String.fromCharCode(10))
    : '(not provided)';

  return curriculumContext + `You are the content designer for a presentation studio whose decks are
expected to stand next to work made by hand.

DECK
Title: ${presentationContext.presentationTitle}
Audience: ${presentationContext.targetAudience}
Tone: ${presentationContext.tone}
${presentationContext.narrative ? `Arc: ${presentationContext.narrative}` : ''}
Running order (each slide's job in the arc is in brackets):
${outlineList}

THIS SLIDE
Position: ${presentationContext.slidePosition || '?'} of ${presentationContext.slideCount || '?'}
Title: ${slide.title}
Intent: ${slide.intent}

${roleBrief}
Do not write to fit a layout. The layout is chosen afterwards from the shape of what you write,
so write the content this slide's idea actually calls for and let the shape follow from it.

HOW TO WRITE IT
- Be specific to this topic. Name real mechanisms, figures, dates, people, examples. A sentence
  that would fit on any deck about any subject is a wasted sentence.
- Say one thing per slide and say it concretely. No throat-clearing, no "in today's fast-paced
  world", no restating the title as a sentence.
- Respect the running order: build on the slides before this one and do not cover ground that a
  later slide owns.
- 'bodyText' is the single idea of the slide in one or two sentences, written to be read aloud.
- 'items' is for content that genuinely breaks into parts. Fill it whenever the idea is a set of
  things — stages, causes, comparisons, steps, figures — with 3 to 6 entries, each a short
  concrete 'heading' (2-5 words) and a 'text' of one or two sentences that adds something the
  heading does not. Leave it empty only when the slide really is one continuous thought, such as
  an opening, a section divider or a quotation.
- Where each part carries a number — a percentage, a quantity, a year — put it in 'value' with
  its unit. That is what turns a list into a figures slide.
- Where the parts run in order, say so in the heading ("Step 1: Heating", "1947"). Ordered parts
  are presented differently from parallel ones.
- Speaker notes carry what the slide deliberately leaves off: the explanation, the example, the
  transition into the next slide. Write them as speech, not as bullet points.

THE IMAGE
${imageRule}
- 'imagePrompt' describes the SUBJECT ONLY: what is in the frame and how it is arranged. The
  deck's visual style is applied separately and will override anything you say about it, so
  naming a style here only fights it. Write "a cross-section of a volcanic vent with magma rising
  through the conduit", not "a photorealistic 3D render in blue neon".
- Never ask for words, labels, captions or numbers inside the image. Text belongs on the slide.

Return strictly valid JSON.`;
}
