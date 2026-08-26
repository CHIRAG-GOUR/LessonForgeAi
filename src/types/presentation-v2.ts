/** One entry in a cards / metrics / timeline slide. */
export interface SlideItem {
  heading?: string;
  text?: string;
  value?: string;
}

/**
 * What a slide is *for* in the deck's argument, as distinct from what it says.
 *
 * A deck assembled as a list of topics reads as a list of topics. Deciding the sequence of roles
 * before writing any slide is what makes it read as one thing — and the role then informs both
 * the layout and whether the slide wants a picture, which a bare topic list cannot.
 */
export type SlideRole =
  | 'hook'      // open with something that creates a question
  | 'context'   // what the audience already knows, and why this matters now
  | 'concept'   // the new idea itself
  | 'example'   // a worked case, evidence, or figures that make it concrete
  | 'practice'  // something the audience does
  | 'check'     // test whether it landed
  | 'summary';  // consolidate and point forward

export interface OutlineSlide {
  id: string;
  slideNumber: number;
  title: string;
  intent: string;
  /** Its job in the arc. Absent on decks generated before narrative planning existed. */
  role?: SlideRole;
  suggestedLayout?: 'Hero' | 'Timeline' | 'Metrics' | 'Comparison' | 'Process' | 'Cards' | 'Quote' | 'Chart' | 'Section' | 'Standard';
}

export interface PresentationOutline {
  presentationTitle: string;
  targetAudience: string;
  tone: string;
  /** The arc chosen for this deck, in one line — shown to the teacher and used when regenerating. */
  narrative?: string;
  slides: OutlineSlide[];
}

/**
 * A picture's own place on the slide, once a teacher has moved or resized it by hand.
 *
 * Measured in percentages of the slide box rather than pixels, because the same frame has to mean
 * the same thing in three places that are never the same size: the editor preview, which is
 * whatever width the pane happens to be, the full-screen presenter view, and a 10 x 5.625in
 * PowerPoint slide. A percentage survives all three; a pixel offset survives none of them.
 *
 * Absent means the layout decides, which is the default and stays the default.
 */
/**
 * How far a slide's content is pitched from the middle of the class.
 *
 * A room of fifty-five with a wide spread cannot be differentiated by grouping — there is no
 * space and no second adult. What does work is the same lesson handed over at two other pitches,
 * so the teacher can put a different version in front of the students who need it. The three are
 * written together from one call rather than three, because they have to be the same lesson: run
 * separately the model drifts onto a different example and the versions stop matching.
 */
export type DifferentiationLevel = 'support' | 'core' | 'stretch';

export const DIFFERENTIATION_LEVELS: ReadonlyArray<{
  value: DifferentiationLevel;
  label: string;
  hint: string;
}> = [
  { value: 'support', label: 'Support', hint: 'Plainer language, smaller steps, more worked detail.' },
  { value: 'core', label: 'Core', hint: 'The lesson as planned for the year group.' },
  { value: 'stretch', label: 'Stretch', hint: 'Goes further, asks more, assumes the core is secure.' },
];

/** The parts of a slide that change between pitches. Title and picture stay the same. */
export interface SlideVariant {
  bodyText?: string;
  items?: SlideItem[];
  speakerNotes?: string;
}

export interface MediaFrame {
  /** Distance from the slide's left edge, as a percentage of its width. */
  x: number;
  /** Distance from the slide's top edge, as a percentage of its height. */
  y: number;
  /** Width, as a percentage of the slide's width. */
  w: number;
  /** Height, as a percentage of the slide's height. */
  h: number;
}

export interface SlideV2 {
  id: string;
  slideNumber: number;
  layoutComponent: 'Hero' | 'Timeline' | 'Metrics' | 'Comparison' | 'Process' | 'Cards' | 'Quote' | 'Chart' | 'Section' | 'Standard';
  status: 'queued' | 'generating' | 'completed' | 'failed';
  content: {
    title: string;
    subtitle?: string;
    bodyText?: string;
    /** Dynamic array for timelines, metrics, cards, etc. Layouts read whichever fields apply. */
    items?: SlideItem[];
    requiresImage?: boolean;
    isGeneratingImage?: boolean;
    mediaUrl?: string;
    mediaCaption?: string;
    /** Set once the picture has been placed by hand; otherwise the layout positions it. */
    mediaFrame?: MediaFrame;
    /**
     * The same slide pitched lower and higher. Absent on decks generated before differentiation
     * existed, which is why every reader falls back to the core fields rather than assuming these.
     */
    variants?: Partial<Record<DifferentiationLevel, SlideVariant>>;
    /** Key vocabulary, in English and in the class's second language where one is set. */
    keyTerms?: Array<{ term: string; translation?: string; meaning?: string }>;
  };
  design: {
    backgroundColor?: string;
    fontColor?: string;
    alignment?: 'left' | 'center' | 'right';
  };
  speakerNotes: string;
}

export interface PresentationV2 {
  id: string;
  title: string;
  themeId: string;
  theme: {
    family: string;
    mode: 'light' | 'dark';
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    backgroundColor: string;
    textColor: string;
    headingColor: string;
    fontFamilyHeading: string;
    fontFamilyBody: string;
    borderRadius: string;
    cardStyle: 'flat' | 'shadow' | 'glass' | 'border' | 'neumorphic';
    spacingScale?: 'tight' | 'normal' | 'relaxed' | 'spacious';
    animationPreset?: 'fade' | 'slide' | 'scale' | 'none';
    decorations?: 'none' | 'blobs' | 'grid' | 'dots' | 'notebook' | 'modern-shapes' | 'geometric-waves' | 'chrome-drift' | 'mesh-gradient';
    backgroundPattern?: string;
  };
  slides: SlideV2[];
}
