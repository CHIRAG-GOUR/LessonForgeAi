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
  /** Second language for key vocabulary, e.g. 'Hindi'. Absent means English only. */
  glossaryLanguage?: string | null;
  /** The class's grade, used to pitch the support and stretch versions against it. */
  gradeLevel?: string | null;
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

  // Bilingual vocabulary rather than a translated deck. English-medium students who think in
  // another language need the key term in both, side by side; translating the whole slide removes
  // the English they are supposed to be learning to read.
  const glossaryLanguage = presentationContext.glossaryLanguage;
  const glossaryInstruction = glossaryLanguage
    ? ` Also give 'translation': the same term in ${glossaryLanguage}, so a student who thinks in ${glossaryLanguage} can attach the English word to something they already know. Translate the term only, never the meaning line.`
    : '';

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

DIFFERENTIATION
Write the same slide at two further pitches, in 'support' and 'stretch'.

They must be the SAME lesson, not three lessons on one topic. Same idea, same example, same order
— a group working from 'support' and a group working from 'stretch' have to be able to discuss the
same thing together afterwards. Change the demand, never the subject.
- 'support': plainer sentences, smaller steps, and the working the core version leaves implicit.
  Define the terms it uses. Do not cut content: a shorter slide is not an easier one.
- 'stretch': assumes the core is secure. Asks why rather than what, brings in a harder case or a
  second variable, uses the precise term where the core version used the everyday one. Do not
  simply add more words.
Both carry their own 'bodyText' and 'items', matching the core version's shape: if the core slide
has four items, both others have four items about those same four things.

KEY VOCABULARY
In 'keyTerms', list the words a student must hold to follow this slide — usually two to four, and
none at all where the slide introduces no new term. Give the word and a one-line 'meaning' in
plain English.${glossaryInstruction}

The slide itself stays in English. A second language belongs on the key terms and nowhere else:
these are English-medium classes, and translating the slide removes the very English the students
are there to learn to read.

Return strictly valid JSON.`;
}

/**
 * The shape the writer must return, built alongside the prompt that asks for it.
 *
 * Everything the slide genuinely needs is `required`, at every level. Gemini fills what a schema
 * requires and skips what it does not, however firmly the prompt asks: with `support` and
 * `stretch` optional it returned neither on any slide, and with their inner fields optional it
 * returned two empty shells. `items` is required too and allowed to be empty — the prompt decides
 * when a slide has no parts, which is a judgement, not a schema rule.
 *
 * Built as a function because one field is conditional: demanding a translation when no second
 * language was chosen would have the model inventing one.
 */
export function buildSlideSchema(glossaryLanguage?: string | null) {
  const itemsSchema = {
    type: 'ARRAY' as const,
    items: {
      type: 'OBJECT' as const,
      properties: {
        heading: { type: 'STRING' as const },
        text: { type: 'STRING' as const },
        value: { type: 'STRING' as const, description: "A figure this part carries, with its unit. Omit when the part has no number." },
      },
      required: ['heading', 'text'],
    },
    description: 'Content blocks. Empty only when the slide is one continuous thought.',
  };

  const variantSchema = (pitch: string) => ({
    type: 'OBJECT' as const,
    properties: {
      bodyText: { type: 'STRING' as const },
      items: itemsSchema,
      speakerNotes: { type: 'STRING' as const },
    },
    required: ['bodyText', 'items'],
    description: `The same slide ${pitch}. Same idea and same number of items as the core version.`,
  });

  return {
    type: 'OBJECT' as const,
    properties: {
      title: { type: 'STRING' as const, description: 'Refined slide title' },
      subtitle: { type: 'STRING' as const, description: 'Optional engaging subtitle' },
      bodyText: { type: 'STRING' as const, description: 'The single idea of the slide, in one or two sentences.' },
      items: itemsSchema,
      keyTerms: {
        type: 'ARRAY' as const,
        items: {
          type: 'OBJECT' as const,
          properties: {
            term: { type: 'STRING' as const },
            translation: { type: 'STRING' as const, description: glossaryLanguage ? `The same term in ${glossaryLanguage}.` : 'Not required.' },
            meaning: { type: 'STRING' as const, description: 'One line, plain English.' },
          },
          required: glossaryLanguage ? ['term', 'meaning', 'translation'] : ['term', 'meaning'],
        },
        description: 'Words a student must hold to follow this slide. Empty when it introduces none.',
      },
      support: variantSchema('pitched lower'),
      stretch: variantSchema('pitched higher'),
      requiresImage: { type: 'BOOLEAN' as const },
      imagePrompt: { type: 'STRING' as const, description: 'The subject of the picture only — never its visual style, and never text inside the image.' },
      speakerNotes: { type: 'STRING' as const, description: 'Detailed script for the presenter.' },
    },
    required: ['title', 'bodyText', 'items', 'keyTerms', 'support', 'stretch', 'requiresImage', 'speakerNotes'],
  };
}

/** What a teacher is most likely to want, so they need not guess what the box accepts. */
export const SLIDE_COMMAND_PRESETS: ReadonlyArray<{ label: string; command: string }> = [
  { label: 'Simplify', command: 'Simplify this slide. Plainer words, shorter sentences, same idea.' },
  { label: 'Make it harder', command: 'Raise the demand of this slide. Ask why rather than what, and use the precise terms.' },
  { label: 'Shorten', command: 'Cut this slide down. Keep the point, remove everything that is not carrying it.' },
  { label: 'Add an example', command: 'Add a concrete example to this slide, one an Indian classroom would recognise.' },
  { label: 'More visual', command: 'Rework this slide so it leans on a picture, with less text around it.' },
  { label: 'Break into steps', command: 'Turn this slide into an ordered sequence of at least three numbered steps, each heading starting "Step 1:", "Step 2:" and so on.' },
];

/**
 * Rewrites one slide to a teacher's instruction.
 *
 * The whole slide is rewritten rather than patched, because the instructions teachers actually
 * give — "simplify this", "break it into steps" — change the shape of the content, not a field
 * of it. Rewriting also keeps the three pitches in step: editing only the core version would
 * leave the support and stretch versions describing the slide as it used to be, and a teacher
 * would not find out until they printed the handout for the group that needs it most.
 */
export function buildSlideCommandPrompt(options: {
  command: string;
  current: {
    title?: string;
    subtitle?: string;
    bodyText?: string;
    items?: Array<{ heading?: string; text?: string; value?: string }>;
    keyTerms?: Array<{ term?: string; translation?: string; meaning?: string }>;
  };
  presentationContext: SlidePromptContext;
  curriculumContext?: string;
  hasPicture?: boolean;
}): string {
  const { command, current, presentationContext, curriculumContext = '', hasPicture } = options;

  const itemsNow = (current.items || [])
    .map(i => `  - ${i.heading || ''}${i.value ? ` (${i.value})` : ''}: ${i.text || ''}`)
    .join(String.fromCharCode(10)) || '  (none)';

  const outlineList = Array.isArray(presentationContext.deckOutline)
    ? presentationContext.deckOutline.join(String.fromCharCode(10))
    : '(not provided)';

  const glossaryInstruction = presentationContext.glossaryLanguage
    ? ` Give 'translation': the same term in ${presentationContext.glossaryLanguage}. Translate the term only, never the meaning line.`
    : '';

  return curriculumContext + `A teacher is editing one slide of a deck they generated. Rewrite that slide to
their instruction and return the whole slide.

DECK
Title: ${presentationContext.presentationTitle || ''}
Audience: ${presentationContext.targetAudience || ''}
Running order:
${outlineList}

THE SLIDE AS IT STANDS
Title: ${current.title || ''}
${current.subtitle ? `Subtitle: ${current.subtitle}` : ''}
Body: ${current.bodyText || ''}
Items:
${itemsNow}

WHAT THE TEACHER ASKED FOR
"${command}"

HOW TO DO IT
- Do what was asked, and nothing else. A teacher who asked you to simplify the wording has not
  asked you to change the example, retitle the slide, or move it to a different point in the
  lesson. Unasked-for changes are the reason people stop trusting an edit button.
- Keep the slide about the same thing. It still has to sit where it sits in the running order and
  lead into the slide after it.
- Rewrite the support and stretch versions to match the edit. Leaving them as they were would
  leave the teacher printing a handout that describes the slide as it used to be.
- Update 'keyTerms' if the words the slide depends on have changed.${glossaryInstruction}
${hasPicture
  ? "- This slide already has a picture the teacher may have positioned by hand. Leave 'requiresImage' true and repeat the existing subject in 'imagePrompt' unless the edit genuinely changes what should be shown."
  : "- Set 'requiresImage' only if the edit calls for a picture."}
- The slide stays in English. A second language belongs on the key terms and nowhere else.

HOW THE PARTS ARE READ
The same conventions the slide was written under still apply, and the layout is decided from the
shape of what you return — so an edit that ignores them silently changes how the slide is drawn.
- 'items' is for content that genuinely breaks into parts: 3 to 6 entries, each a short concrete
  'heading' and a 'text' that adds what the heading does not. Leave it empty only where the slide
  really is one continuous thought.
- Where the parts run in order, say so in the heading — "Step 1: Heating", "Phase 2", "1947".
  That is the only signal that they are a sequence rather than a set, so an instruction to break
  something into steps means numbering the headings, not merely splitting the text.
- Where a part carries a number — a percentage, a quantity, a year — put it in 'value' with its
  unit. That is what turns a list into a figures slide.

Return strictly valid JSON.`;
}
