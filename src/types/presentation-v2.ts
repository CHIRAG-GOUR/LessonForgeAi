/** One entry in a cards / metrics / timeline slide. */
export interface SlideItem {
  heading?: string;
  text?: string;
  value?: string;
}

export interface OutlineSlide {
  id: string;
  slideNumber: number;
  title: string;
  intent: string;
  suggestedLayout?: 'Hero' | 'Timeline' | 'Metrics' | 'Comparison' | 'Process' | 'Cards' | 'Quote' | 'Chart' | 'Section' | 'Standard';
}

export interface PresentationOutline {
  presentationTitle: string;
  targetAudience: string;
  tone: string;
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
