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
