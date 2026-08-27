import React, { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import { PresentationOutline, PresentationV2, SlideItem, SlideV2 } from '@/types/presentation-v2';
import { THEME_REGISTRY, ThemeId } from '@/lib/presentation-pro/themes';
import { Loader2, Download, LayoutTemplate, Play, ChevronLeft, ChevronRight, Wand2, Minus, Plus, Type, Printer, FileQuestion, ChevronUp, ChevronDown, Copy, Trash2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { exportToPptx } from '@/lib/presentation-pro/pptx-generator';
import { imageLimiter, withRetry, assertRetryable } from '@/lib/concurrency';
import { fitLayout, applyFit, CAPACITY, type LayoutName } from '@/lib/presentation-pro/layout-fit';
import { AutoFitText } from './AutoFitText';
import { parseImageSource } from '@/lib/images/source';
import SlideMediaFrame from './SlideMediaFrame';
import type { MediaFrame, DifferentiationLevel } from '@/types/presentation-v2';
import { DIFFERENTIATION_LEVELS } from '@/types/presentation-v2';
import { applyLevel, hasLevel, notesForLevel } from '@/lib/presentation-pro/apply-level';
import { printHandout } from '@/lib/presentation-pro/handout';
import CompanionPanel from './CompanionPanel';
import SlideCommandBar from './SlideCommandBar';
import { useDeckAutosave } from '@/lib/presentation-pro/use-deck-autosave';
import {
  HeroLayout, QuoteLayout, MetricsLayout, TimelineLayout, CardsLayout,
  ComparisonLayout, ProcessLayout, ChartLayout, SectionLayout, StandardLayout,
} from './layouts';
import { ImageGenerationProgress } from '@/components/engine/ImageGenerationProgress';
import { apiFetch } from '@/lib/api-client';
import FeedbackButtons from '@/components/engine/FeedbackButtons';

interface Props {
  outline: PresentationOutline;
  selectedThemeId?: ThemeId;
  toolId?: string;
  inputs?: Record<string, unknown> | null;
  generationId?: string | null;
  /** A previously saved deck, when this generation is being reopened rather than made. */
  savedDeck?: PresentationV2 | null;
}

export default function PresentationProRenderer({ outline, selectedThemeId = 'apple-keynote', toolId, inputs, generationId, savedDeck }: Props) {
  const [localThemeId, setLocalThemeId] = useState<ThemeId>(selectedThemeId);
  const selectedTheme = THEME_REGISTRY[localThemeId];
  // Read by the image generator, which is a stable callback and must not close over the theme.
  const themeIdRef = useRef<ThemeId>(localThemeId);
  useEffect(() => { themeIdRef.current = localThemeId; }, [localThemeId]);
  
  // Use a derived activeTheme directly from the prop instead of locking it in state
  const activeTheme = selectedTheme.styles;
  
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [fontScale, setFontScale] = useState(1);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [imageProgressState, setImageProgressState] = useState<Record<number, { progress: number; stage: string; cached?: boolean; primaryTopic?: string }>>({});

  const [presentation, setPresentation] = useState<PresentationV2>(() => savedDeck ?? {
    id: 'draft-presentation-v2',
    title: outline.presentationTitle,
    themeId: selectedThemeId,
    theme: {
      ...activeTheme,
      family: selectedTheme.family,
    },
    slides: outline.slides.map(s => ({
      id: s.id,
      slideNumber: s.slideNumber,
      layoutComponent: s.suggestedLayout || 'Standard',
      status: 'queued',
      content: { title: s.title },
      design: {},
      speakerNotes: ''
    }))
  });

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  // Pictures already placed in this deck.
  //
  // The vault matches on shared keywords, so two slides on one subject in one art style resolve
  // to the same stored asset — an opening and a closing slide about AI in medicine came back
  // byte-identical. The endpoint already takes an exclusion list for exactly this, and nothing
  // was passing one.
  const usedImageUrls = useRef<Set<string>>(new Set());

  // Where this deck's pictures come from. Held in a ref for the same reason the theme is:
  // `generateSlideImage` is a stable callback and must not close over a stale value.
  const imageSourceRef = useRef(parseImageSource(inputs?.imageSource));
  useEffect(() => { imageSourceRef.current = parseImageSource(inputs?.imageSource); }, [inputs]);

  // Which slide's picture is currently picked up. Held as a slide index rather than a boolean so
  // the selection is only ever shown on the slide it belongs to — moving to another slide drops
  // the handles without needing an effect to clear them.
  const [selectedMediaSlide, setSelectedMediaSlide] = useState<number | null>(null);

  // Which pitch the deck is being shown at. A view over one deck rather than three decks: the
  // teacher switches to print the support version for one group without regenerating anything.
  const [level, setLevel] = useState<DifferentiationLevel>('core');
  const [isCompanionOpen, setIsCompanionOpen] = useState(false);
  const [commandError, setCommandError] = useState<string | null>(null);

  // One step of undo per slide, held from before the last edit. A teacher who asks to simplify a
  // slide and dislikes the result needs the old one back immediately — regenerating it is neither
  // fast nor guaranteed to return what they had.
  const [undoStack, setUndoStack] = useState<Record<number, SlideV2>>({});

  // Arrow keys move between slides, as they do in every deck editor a teacher has used. Ignored
  // while they are typing, or a left arrow inside a slide title would jump the slide instead of
  // moving the caret — and the slides themselves are contentEditable.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (
        target.isContentEditable ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
      )) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        setActiveSlideIndex(i => Math.min(presentation.slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setActiveSlideIndex(i => Math.max(0, i - 1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        setActiveSlideIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setActiveSlideIndex(presentation.slides.length - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presentation.slides.length]);

  /**
   * Slide management, which existed only in the outline editor.
   *
   * Once slides were generated the deck was fixed: a teacher who realised on slide six that they
   * wanted the order changed, or an extra slide, had to start over. Renumbering happens on every
   * change because the number is what the companion questions cite when they say which slide to
   * go back to.
   */
  const renumber = useCallback((slides: SlideV2[]): SlideV2[] =>
    slides.map((slide, i) => ({ ...slide, slideNumber: i + 1 })), []);

  const moveSlide = useCallback((index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= presentation.slides.length) return;
    setPresentation(prev => {
      const slides = [...prev.slides];
      [slides[index], slides[target]] = [slides[target], slides[index]];
      return { ...prev, slides: renumber(slides) };
    });
    setActiveSlideIndex(target);
  }, [presentation.slides.length, renumber]);

  const duplicateSlide = useCallback((index: number) => {
    setPresentation(prev => {
      const original = prev.slides[index];
      if (!original) return prev;
      const copy: SlideV2 = {
        ...original,
        // A fresh identity, or React keys collide and the two slides share a row.
        id: `${original.id}-copy-${Date.now().toString(36)}`,
        content: { ...original.content },
      };
      const slides = [...prev.slides];
      slides.splice(index + 1, 0, copy);
      return { ...prev, slides: renumber(slides) };
    });
    setActiveSlideIndex(index + 1);
  }, [renumber]);

  const deleteSlide = useCallback((index: number) => {
    setPresentation(prev => {
      // Never leave a deck with nothing in it; there would be no way back to a usable state.
      if (prev.slides.length <= 1) return prev;
      const slides = prev.slides.filter((_, i) => i !== index);
      return { ...prev, slides: renumber(slides) };
    });
    setActiveSlideIndex(i => Math.max(0, Math.min(i, presentation.slides.length - 2)));
  }, [presentation.slides.length, renumber]);

  const addSlide = useCallback(() => {
    setPresentation(prev => {
      const slides = [...prev.slides];
      slides.push({
        id: `slide-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
        slideNumber: slides.length + 1,
        layoutComponent: 'Standard',
        status: 'completed',
        content: { title: 'New slide', bodyText: '' },
        design: {},
        speakerNotes: '',
      });
      return { ...prev, slides: renumber(slides) };
    });
    setActiveSlideIndex(presentation.slides.length);
  }, [presentation.slides.length, renumber]);

  const deckSettled = presentation.slides.every(sl => sl.status === 'completed' || sl.status === 'failed');
  const { state: saveState, saveNow } = useDeckAutosave(presentation, generationId, deckSettled);

  const runSlideCommand = useCallback(async (command: string) => {
    const index = activeSlideIndex;
    const slide = presentation.slides[index];
    if (!slide) return;

    setCommandError(null);
    const previous = slide;

    try {
      const res = await apiFetch('/api/presentation-pro/slide-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command,
          hasPicture: Boolean(slide.content.mediaUrl),
          current: {
            title: slide.content.title,
            subtitle: slide.content.subtitle,
            bodyText: slide.content.bodyText,
            items: slide.content.items,
            keyTerms: slide.content.keyTerms,
          },
          presentationContext: {
            presentationTitle: outline.presentationTitle,
            targetAudience: outline.targetAudience,
            deckOutline: outline.slides.map(sl => `${sl.slideNumber}. ${sl.title}${sl.role ? ` [${sl.role}]` : ''}`),
            board: (inputs?.board as string) ?? null,
            gradeLevel: (inputs?.gradeLevel as string) ?? (inputs?.grade as string) ?? null,
            subject: (inputs?.subject as string) ?? null,
            glossaryLanguage: (inputs?.glossaryLanguage as string) || null,
          },
        }),
      });

      const edited = await res.json();
      if (!res.ok) throw new Error(edited?.error || 'Could not apply the edit.');

      // The picture and its hand-placed frame survive a text edit: the teacher positioned it, and
      // an instruction about wording is not an instruction to throw it away.
      const merged = {
        ...slide.content,
        ...edited,
        mediaUrl: slide.content.mediaUrl,
        mediaFrame: slide.content.mediaFrame,
        isGeneratingImage: false,
      };

      // Re-decided, because an edit changes the shape of the content: "break this into steps"
      // turns a paragraph into a sequence, and a slide left on its old layout would then drop the
      // steps it just gained.
      const decision = fitLayout(merged, slide.layoutComponent as LayoutName, outline.slides[index]?.role);
      const fitted = applyFit(merged, decision);

      setUndoStack(prev => ({ ...prev, [index]: previous }));
      setPresentation(prev => ({
        ...prev,
        slides: prev.slides.map((sl, i) =>
          i === index
            ? { ...sl, layoutComponent: decision.layout, content: fitted, speakerNotes: edited.speakerNotes || sl.speakerNotes }
            : sl
        ),
      }));
      // Checkpointed rather than left to the debounce: an edit a teacher waited on is exactly the
      // thing they would be most annoyed to lose.
      setTimeout(saveNow, 0);
    } catch (err) {
      setCommandError(err instanceof Error ? err.message : 'Could not apply the edit.');
    }
  }, [activeSlideIndex, presentation.slides, outline, inputs, saveNow]);

  const undoSlideCommand = useCallback(() => {
    const index = activeSlideIndex;
    const previous = undoStack[index];
    if (!previous) return;
    setPresentation(prev => ({
      ...prev,
      slides: prev.slides.map((sl, i) => (i === index ? previous : sl)),
    }));
    setUndoStack(prev => {
      const next = { ...prev };
      delete next[index];
      return next;
    });
    setCommandError(null);
  }, [activeSlideIndex, undoStack]);

  const setMediaFrame = useCallback((index: number, frame: MediaFrame | undefined) => {
    setPresentation(prev => ({
      ...prev,
      slides: prev.slides.map((slide, i) =>
        i === index ? { ...slide, content: { ...slide.content, mediaFrame: frame } } : slide
      ),
    }));
  }, []);



  /**
   * Pins a layout-placed picture to exactly where it already is, so the first click does not make
   * it jump before the teacher has moved anything. Measured against the slide box, in the same
   * percentages the frame is stored in.
   */
  const pinMediaToCurrentPosition = useCallback((index: number) => {
    const slideBox = containerRef.current;
    const picture = slideBox?.querySelector('[data-lf-media]') as HTMLElement | null;
    if (!slideBox || !picture) return;

    const slideRect = slideBox.getBoundingClientRect();
    const rect = picture.getBoundingClientRect();
    if (slideRect.width === 0 || slideRect.height === 0) return;

    setMediaFrame(index, {
      x: ((rect.left - slideRect.left) / slideRect.width) * 100,
      y: ((rect.top - slideRect.top) / slideRect.height) * 100,
      w: (rect.width / slideRect.width) * 100,
      h: (rect.height / slideRect.height) * 100,
    });
  }, [setMediaFrame]);

  const generateSlideImage = useCallback(async (
    index: number,
    prompt: string,
    /** Set when the teacher asked for a different picture, so the vault is bypassed. */
    options: { forceNew?: boolean } = {}
  ) => {
    setImageProgressState(prev => ({
      ...prev,
      [index]: { progress: 12, stage: 'Searching School Asset Vault...' }
    }));

    // Start dynamic smooth progression
    const interval = setInterval(() => {
      setImageProgressState(prev => {
        const current = prev[index]?.progress || 12;
        if (current < 35) {
          return { ...prev, [index]: { progress: Math.min(35, current + 4), stage: 'Synthesizing Visual Layout...' } };
        } else if (current < 75) {
          return { ...prev, [index]: { progress: Math.min(75, current + 3), stage: 'Rendering HD Imagery with Gemini...' } };
        } else if (current < 92) {
          return { ...prev, [index]: { progress: Math.min(92, current + 1.5), stage: 'Optimizing & Storing to Cloud Library...' } };
        }
        return prev;
      });
    }, 400);

    try {
      // Art direction comes from the theme, so every visual in one deck shares a look. This was
      // hardcoded to 'modern professional presentation' for all fifteen themes, which is why a
      // Notebook Doodle deck and a Luxury Premium deck came back with the same stock imagery.
      const artStyle =
        THEME_REGISTRY[themeIdRef.current]?.styles.imageArtDirection
        || 'modern professional presentation';

      // Queued rather than fired immediately: this used to be called once per slide with no
      // `await` and no limit, so a twenty-slide deck opened twenty simultaneous generations and
      // the rate limiter refused most of them. A 429 is retried with backoff rather than being
      // treated as a permanent failure.
      const response = await imageLimiter(() =>
        withRetry(async () => {
          const res = await apiFetch('/api/generate-slide-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt, artStyle, excludeUrls: Array.from(usedImageUrls.current), source: imageSourceRef.current, forceNew: options.forceNew })
          });
          assertRetryable(res);
          return res;
        }, { label: `slide ${index + 1} image` })
      );

      clearInterval(interval);

      if (response.ok) {
        const result = await response.json();

        // The vault can legitimately have nothing for a slide. That is the setting working, not a
        // failure, so the slide finishes without art rather than showing an error the teacher did
        // not cause.
        if (result.skipped || !result.imageUrl) {
          setImageProgressState(prev => {
            const next = { ...prev };
            delete next[index];
            return next;
          });
          setPresentation(prev => ({
            ...prev,
            slides: prev.slides.map((slide, i) =>
              i === index ? { ...slide, content: { ...slide.content, isGeneratingImage: false } } : slide
            ),
          }));
          return;
        }

        usedImageUrls.current.add(result.imageUrl);
        setImageProgressState(prev => ({
          ...prev,
          [index]: {
            progress: 100,
            stage: result.cached ? 'Loaded from School Vault!' : 'Saved to Cloud Vault!',
            cached: result.cached,
            primaryTopic: result.primaryTopic
          }
        }));

        setPresentation(prev => {
          // `[...prev.slides]` copies the array but not the slides in it, so assigning to
          // `newSlides[index].content` mutated the object React already holds. The slide's
          // identity never changed, so the finished picture was stored and never rendered —
          // which looked exactly like image generation failing.
          const newSlides = prev.slides.map((slide, i) =>
            i === index
              ? { ...slide, content: { ...slide.content, mediaUrl: result.imageUrl, isGeneratingImage: false } }
              : slide
          );
          return { ...prev, slides: newSlides };
        });
      } else {
        throw new Error('Image generation failed');
      }
    } catch (err) {
      clearInterval(interval);
      console.error('Failed to generate image:', err);
      setImageProgressState(prev => ({
        ...prev,
        [index]: { progress: 0, stage: 'Image generation failed' }
      }));
      setPresentation(prev => {
        const newSlides = prev.slides.map((slide, i) =>
          i === index ? { ...slide, content: { ...slide.content, isGeneratingImage: false } } : slide
        );
        return { ...prev, slides: newSlides };
      });
    }
  }, []);

  /** Asks for a different picture, bypassing the vault so it is genuinely new. */
  const regenerateImage = useCallback(async (index: number) => {
    const slide = presentation.slides[index];
    const prompt = slide?.content.mediaCaption || slide?.content.title;
    if (!prompt) return;
    setPresentation(prev => ({
      ...prev,
      slides: prev.slides.map((sl, i) =>
        i === index ? { ...sl, content: { ...sl.content, isGeneratingImage: true } } : sl
      ),
    }));
    await generateSlideImage(index, prompt, { forceNew: true });
  }, [presentation.slides, generateSlideImage]);

  // Progressive Generation Hook
  useEffect(() => {
    let isCancelled = false;

    // Items a slide's layout could not hold. Collected during the run and turned into
    // continuation slides afterwards, so indices stay stable while the loop is still using them.
    const overflowBySlide = new Map<number, SlideItem[]>();

    const generateSlides = async () => {
      for (let i = 0; i < outline.slides.length; i++) {
        if (isCancelled) break;
        
        const currentSlide = presentation.slides[i];
        if (currentSlide.status !== 'queued') continue;

        // Mark as generating
        setPresentation(prev => {
          const newSlides = [...prev.slides];
          newSlides[i] = { ...newSlides[i], status: 'generating' };
          return { ...prev, slides: newSlides };
        });

        try {
          const res = await apiFetch('/api/presentation-pro/slide-generator', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              slide: outline.slides[i],
              presentationContext: {
                presentationTitle: outline.presentationTitle,
                targetAudience: outline.targetAudience,
                tone: outline.tone,
                // Each slide was written knowing only its own title, so consecutive slides
                // restated the same points. Handing over the running order lets a slide build on
                // what came before and leave alone what is covered later.
                board: (inputs?.board as string) ?? null,
                gradeLevel: (inputs?.gradeLevel as string) ?? (inputs?.grade as string) ?? null,
                subject: (inputs?.subject as string) ?? null,
                deckOutline: outline.slides.map(sl =>
                  `${sl.slideNumber}. ${sl.title}${sl.role ? ` [${sl.role}]` : ''}`
                ),
                narrative: outline.narrative ?? null,
                glossaryLanguage: (inputs?.glossaryLanguage as string) || null,
                slidePosition: i + 1,
                slideCount: outline.slides.length
              }
            })
          });

          if (!res.ok) throw new Error('API failed');
          const generatedContent = await res.json();

          // The outline guessed a layout before any content existed. Now that the content is
          // here, its actual shape decides — a slide the outline called a Hero but which arrived
          // carrying four parallel points becomes Cards, instead of rendering as a Hero and
          // dropping all four.
          const merged = {
            ...presentation.slides[i].content,
            ...generatedContent,
            isGeneratingImage: generatedContent.requiresImage
          };
          const decision = fitLayout(
            merged,
            outline.slides[i].suggestedLayout as LayoutName,
            outline.slides[i].role
          );
          const fitted = applyFit(merged, decision);

          if (decision.overflow.length > 0) {
            overflowBySlide.set(i, decision.overflow);
          }
          if (decision.layout !== outline.slides[i].suggestedLayout) {
            console.log(
              `Slide ${i + 1}${outline.slides[i].role ? ` [${outline.slides[i].role}]` : ''}: ` +
              `${outline.slides[i].suggestedLayout} -> ${decision.layout} (${decision.reason})`
            );
          }

          setPresentation(prev => {
            const newSlides = [...prev.slides];
            newSlides[i] = {
              ...newSlides[i],
              status: 'completed',
              layoutComponent: decision.layout,
              content: fitted,
              speakerNotes: generatedContent.speakerNotes
            };
            return { ...prev, slides: newSlides };
          });

          // Kick off background image generation if required. A deck set to text only never
          // makes the request at all, which is most of what makes that setting fast.
          if (
            imageSourceRef.current !== 'none' &&
            generatedContent.requiresImage &&
            generatedContent.mediaCaption
          ) {
            generateSlideImage(i, generatedContent.mediaCaption);
          }

        } catch (error) {
          console.error(`Failed to generate slide ${i + 1}:`, error);
          setPresentation(prev => {
            const newSlides = [...prev.slides];
            newSlides[i] = { ...newSlides[i], status: 'failed' };
            return { ...prev, slides: newSlides };
          });
        }
      }
    };

    generateSlides().then(() => {
      if (isCancelled || overflowBySlide.size === 0) return;

      // Splicing happens only once every slide is generated: doing it during the loop would
      // shift the indices the loop is still counting on, and the wrong slide would be filled in.
      setPresentation(prev => {
        const rebuilt: SlideV2[] = [];
        prev.slides.forEach((slide, index) => {
          rebuilt.push(slide);
          const spill = overflowBySlide.get(index);
          if (!spill?.length) return;
          rebuilt.push({
            ...slide,
            id: `${slide.id}-cont`,
            slideNumber: 0,
            layoutComponent: 'Cards',
            status: 'completed',
            content: {
              title: `${slide.content.title} (continued)`,
              items: spill,
              requiresImage: false,
              isGeneratingImage: false
            },
            speakerNotes: 'Continues the previous slide.'
          });
        });
        // Renumber so the deck reads 1..n after the insertions.
        return { ...prev, slides: rebuilt.map((s, i) => ({ ...s, slideNumber: i + 1 })) };
      });
    });

    return () => { isCancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generateSlideImage]);

  const activeSlide = presentation.slides[activeSlideIndex];

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(err => {
        alert(`Error attempting to enable fullscreen mode: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  return (
    <div className="flex h-full w-full bg-slate-100 dark:bg-slate-950 overflow-hidden">
      
      {/* Left Sidebar - Slide Thumbnails */}
      <div className="w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex-col h-full overflow-y-auto hidden md:flex shrink-0">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-bold text-sm uppercase text-slate-500 flex justify-between items-center">
          <span>Slides</span>
          <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-xs">{presentation.slides.length}</span>
        </div>
        <div className="p-3 flex flex-col gap-3">
          {presentation.slides.map((slide, index) => (
            <div key={slide.id} className="relative group/thumb">
            <button
              onClick={() => setActiveSlideIndex(index)}
              className={cn(
                "relative text-left rounded-lg p-3 text-sm transition-all border-2 w-full",
                activeSlideIndex === index 
                  ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20" 
                  : "border-transparent bg-slate-50 dark:bg-slate-800 hover:border-slate-300"
              )}
            >
              <div className="flex justify-between items-center mb-1">
                <span className="font-bold text-xs text-slate-400">{index + 1}</span>
                {slide.status === 'queued' && <span className="w-2 h-2 rounded-full bg-slate-300"></span>}
                {slide.status === 'generating' && <Loader2 className="w-3 h-3 text-indigo-500 animate-spin" />}
                {slide.status === 'completed' && <span className="w-2 h-2 rounded-full bg-green-500"></span>}
                {slide.status === 'failed' && <span className="w-2 h-2 rounded-full bg-red-500"></span>}
              </div>
              <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{slide.content.title}</p>
              <p className="text-xs text-slate-500 truncate">{slide.layoutComponent}</p>
              {slide.content.isGeneratingImage && (
                <div className="mt-2 w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-indigo-500 rounded-full transition-all duration-300 animate-pulse"
                    style={{ width: `${imageProgressState[index]?.progress || 20}%` }}
                  />
                </div>
              )}
            </button>

            {/* Slide actions, revealed on hover so the list stays readable. Siblings of the select
                button rather than children of it: a button inside a button is invalid markup and
                the inner click never reaches its handler. */}
            <div className="absolute top-1.5 right-1.5 hidden group-hover/thumb:flex items-center gap-0.5 rounded-md bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 shadow-sm p-0.5">
              <button
                onClick={() => moveSlide(index, -1)}
                disabled={index === 0}
                title="Move up"
                className="p-1 rounded text-slate-500 hover:text-indigo-600 disabled:opacity-30 disabled:hover:text-slate-500"
              >
                <ChevronUp className="w-3 h-3" />
              </button>
              <button
                onClick={() => moveSlide(index, 1)}
                disabled={index === presentation.slides.length - 1}
                title="Move down"
                className="p-1 rounded text-slate-500 hover:text-indigo-600 disabled:opacity-30 disabled:hover:text-slate-500"
              >
                <ChevronDown className="w-3 h-3" />
              </button>
              <button onClick={() => duplicateSlide(index)} title="Duplicate" className="p-1 rounded text-slate-500 hover:text-indigo-600">
                <Copy className="w-3 h-3" />
              </button>
              <button
                onClick={() => deleteSlide(index)}
                disabled={presentation.slides.length <= 1}
                title="Delete"
                className="p-1 rounded text-slate-500 hover:text-red-600 disabled:opacity-30 disabled:hover:text-slate-500"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
            </div>
          ))}

          <button
            onClick={addSlide}
            className="flex items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-700 p-2.5 text-xs font-medium text-slate-500 hover:border-indigo-400 hover:text-indigo-600 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Add slide
          </button>
        </div>
      </div>

      {/* Main Stage */}
      {/* min-w-0 is load-bearing: a flex item defaults to min-width:auto, so this column refused to
          shrink below the slide it contains. The 1024px slide held the column at 1011px inside an
          884px shell, and the shell's overflow-hidden clipped 383px of it — the right edge of every
          slide, and the toolbar with it. */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Toolbar */}
        <div className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between px-4 shrink-0 relative z-50">
          <div className="flex items-center gap-3 min-w-0 pr-4">
            <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
              {presentation.title}
            </div>
            {toolId && <FeedbackButtons toolId={toolId} inputs={inputs} generationId={generationId} />}
            {/* Shown only once there is something to say. A permanent "Saved" badge on a deck that
                has never been edited is noise, and an "unsaved" one would be a lie during
                generation. */}
            {generationId && saveState !== 'idle' && (
              <span
                className={cn(
                  'text-[11px] font-medium px-2 py-0.5 rounded-full',
                  saveState === 'saving' && 'text-slate-500',
                  saveState === 'saved' && 'text-emerald-600 dark:text-emerald-400',
                  saveState === 'error' && 'text-amber-600 dark:text-amber-400'
                )}
                title={saveState === 'error' ? 'The last save did not go through. Your next edit will try again.' : undefined}
              >
                {saveState === 'saving' ? 'Saving…' : saveState === 'saved' ? 'Saved' : 'Not saved'}
              </span>
            )}
          </div>

          {/* Pitch. Only offered when the deck actually carries other pitches — a toggle that
              silently shows the same slide three times is worse than no toggle. */}
          {presentation.slides.some(sl => hasLevel(sl.content, 'support') || hasLevel(sl.content, 'stretch')) && (
            <div className="items-center gap-0.5 bg-slate-100 dark:bg-slate-800 rounded-md p-1 ml-4 hidden md:flex">
              {DIFFERENTIATION_LEVELS.map(option => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setLevel(option.value)}
                  title={option.hint}
                  className={cn(
                    'px-2.5 h-7 rounded text-xs font-semibold transition-colors',
                    level === option.value
                      ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}

          {/* Font Controls */}
          <div className="items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-md p-1 mr-auto ml-4 hidden md:flex">
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => setFontScale(s => Math.max(0.5, s - 0.1))}>
              <Minus className="w-3 h-3" />
            </Button>
            <div className="flex items-center justify-center w-8">
              <Type className="w-4 h-4 text-slate-500" />
            </div>
            <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => setFontScale(s => Math.min(2.0, s + 0.1))}>
              <Plus className="w-3 h-3" />
            </Button>
          </div>

          <div className="flex gap-2">
            {/* Theme Selector Popover */}
            <div className="relative">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setIsThemeMenuOpen(!isThemeMenuOpen)}
                className="gap-2 text-xs"
              >
                <LayoutTemplate className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Theme: {selectedTheme.name}</span>
              </Button>
              
              {isThemeMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 p-2 z-50">
                  <p className="text-xs font-semibold text-slate-400 px-2 py-1 uppercase">Available Themes</p>
                  <div className="grid grid-cols-1 gap-1">
                    {Object.entries(THEME_REGISTRY).map(([id, theme]) => (
                      <button
                        key={id}
                        onClick={() => {
                          setLocalThemeId(id as ThemeId);
                          setIsThemeMenuOpen(false);
                        }}
                        className={cn(
                          "w-full text-left px-3 py-2 text-xs rounded-lg flex items-center justify-between transition-colors",
                          localThemeId === id ? "bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 font-semibold" : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                        )}
                      >
                        <span>{theme.name}</span>
                        <div className="flex gap-1">
                          <span className="w-3 h-3 rounded-full" style={{ background: theme.styles.primaryColor }}></span>
                          <span className="w-3 h-3 rounded-full" style={{ background: theme.styles.backgroundColor, border: '1px solid #ccc' }}></span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Export Menu */}
            <div className="relative">
              <Button 
                variant="outline" 
                size="sm" 
                className="gap-2 text-xs text-orange-600 border-orange-200 hover:bg-orange-50"
                onClick={() => setIsExportMenuOpen(!isExportMenuOpen)}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export PPTX</span>
              </Button>

              {isExportMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 p-1 z-50">
                  <button 
                    onClick={() => {
                      exportToPptx(presentation, localThemeId, level);
                      setIsExportMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2"
                  >
                    <Download className="w-3.5 h-3.5 text-indigo-500" />
                    <span>PowerPoint{level !== 'core' ? ` (${level})` : ''}</span>
                  </button>

                  <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                  <button
                    onClick={() => {
                      setIsCompanionOpen(true);
                      setIsExportMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2"
                    title="Exit ticket, homework or a knowledge check written from this lesson"
                  >
                    <FileQuestion className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Practice from this lesson</span>
                  </button>

                  <button
                    onClick={() => {
                      const opened = printHandout(presentation, { level, includeNotes: false });
                      if (!opened) alert('Your browser blocked the print window. Allow pop-ups for this site and try again.');
                      setIsExportMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2"
                    title="Black and white, several slides to a page, with space to write"
                  >
                    <Printer className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Student handout{level !== 'core' ? ` (${level})` : ''}</span>
                  </button>

                  <button
                    onClick={() => {
                      const opened = printHandout(presentation, { level, includeNotes: true, includeWorkspace: false });
                      if (!opened) alert('Your browser blocked the print window. Allow pop-ups for this site and try again.');
                      setIsExportMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg flex items-center gap-2"
                    title="The same handout with your speaker notes kept in"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-500" />
                    <span>Teacher copy (with notes)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Play Button */}
            <Button size="sm" className="gap-2 text-xs bg-indigo-600 hover:bg-indigo-700 text-white" onClick={toggleFullscreen}>
              <Play className="w-3.5 h-3.5" />
              <span>Present</span>
            </Button>
          </div>
        </div>

        {/* Slide Canvas */}
        <div className="flex-1 overflow-auto p-4 md:p-8 flex items-center justify-center bg-slate-100 dark:bg-slate-950 relative">
          
          {/* Design Assistant Overlay */}
          <div className="absolute top-4 right-4 z-20 flex gap-2">
            <Button variant="secondary" size="sm" className="bg-white/90 backdrop-blur shadow-sm dark:bg-slate-800/90 gap-2">
              <Wand2 className="w-4 h-4 text-purple-500" />
              Design Score: 94/100
            </Button>
          </div>

          <div 
            ref={containerRef}
            onClick={() => setSelectedMediaSlide(null)}
            className="w-full max-w-[1400px] aspect-video shadow-2xl overflow-hidden relative flex flex-col transition-all duration-500"
            style={{
              backgroundColor: activeTheme.backgroundColor,
              background: activeTheme.backgroundPattern || activeTheme.backgroundColor,
              color: activeTheme.textColor,
              fontFamily: activeTheme.fontFamilyBody,
              borderRadius: activeTheme.borderRadius,
            }}
          >
            {/* Theme Decorations Layer */}
            {activeTheme.decorations === 'notebook' && (
              <div className="absolute left-0 top-0 bottom-0 w-12 border-r-2 border-red-300 flex flex-col justify-evenly items-center bg-white/50 z-0">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="w-5 h-5 rounded-full border border-slate-300 bg-white drop-shadow-sm shadow-[inset_0px_2px_4px_rgba(0,0,0,0.2)]"></div>
                ))}
              </div>
            )}
            {activeTheme.decorations === 'geometric-waves' && (
              <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden opacity-20">
                <svg viewBox="0 0 1440 320" className="absolute bottom-0 w-full"><path fill={activeTheme.primaryColor} fillOpacity="1" d="M0,160L48,170.7C96,181,192,203,288,197.3C384,192,480,160,576,149.3C672,139,768,149,864,170.7C960,192,1056,224,1152,213.3C1248,203,1344,149,1392,122.7L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path></svg>
                <svg viewBox="0 0 1440 320" className="absolute top-0 w-full transform rotate-180"><path fill={activeTheme.secondaryColor} fillOpacity="1" d="M0,64L60,80C120,96,240,128,360,128C480,128,600,96,720,85.3C840,75,960,85,1080,112C1200,139,1320,181,1380,202.7L1440,224L1440,320L1380,320C1320,320,1200,320,1080,320C960,320,840,320,720,320C600,320,480,320,360,320C240,320,120,320,60,320L0,320Z"></path></svg>
              </div>
            )}
            {activeTheme.decorations === 'chrome-drift' && (
              <div className="absolute inset-8 z-0 pointer-events-none border border-slate-400/50">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-slate-800 -translate-x-px -translate-y-px"></div>
                <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-slate-800 translate-x-px -translate-y-px"></div>
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-slate-800 -translate-x-px translate-y-px"></div>
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-slate-800 translate-x-px translate-y-px"></div>
                <div className="absolute top-2 right-4 text-xs font-mono text-slate-500 tracking-widest">DRFT_01</div>
              </div>
            )}
            {activeTheme.decorations === 'modern-shapes' && (
              <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
                <div className="absolute -top-32 -right-32 w-96 h-96 bg-red-50 rounded-full opacity-50 blur-3xl"></div>
                <div className="absolute -bottom-32 -left-32 w-96 h-96 bg-blue-50 rounded-full opacity-50 blur-3xl"></div>
                <div className="absolute top-0 left-1/2 w-px h-full bg-slate-200/50"></div>
                <div className="absolute top-1/2 left-0 w-full h-px bg-slate-200/50"></div>
              </div>
            )}

            <AutoFitText
              className="w-full h-full relative z-10"
              style={{
                transform: `scale(${fontScale})`,
                transformOrigin: 'center center',
                transition: 'transform 0.3s ease',
                containerType: 'inline-size',
                // Type is tied to the width of the slide, so a deck reads the same whether the
                // editor pane is narrow or the slide is full screen.
                ['--lf-base' as string]: 'clamp(0.32rem, 1.55cqw, 1.15rem)',
              }}
              innerClassName="w-full h-full"
              fitKey={`${activeSlideIndex}:${activeSlide.layoutComponent}:${activeSlide.content.title || ''}:${(activeSlide.content.items || []).length}`}
            >
            
            {/* Generating Overlay */}
            {activeSlide.status === 'generating' && (
              <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center z-50">
                <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mb-4" />
                <p className="text-lg font-medium text-slate-800 dark:text-slate-200">Generating AI Content...</p>
                <p className="text-sm text-slate-500 text-center max-w-md mt-2">The Content Agent is writing the script and the Design Agent is arranging the layout.</p>
              </div>
            )}
            
            {/* Slide Component Router with Diverse Rotations */}
            <div className="flex-1 w-full h-full relative">
              
              {(() => {
                const variant = activeSlideIndex % 4; // 0, 1, 2, 3 for rotation
                const hasMediaContent = activeSlide.content.isGeneratingImage || activeSlide.content.mediaUrl;
                // Once a picture has been placed by hand it is drawn over the slide instead of
                // inside the layout, so the layout switches to its no-picture form and the text
                // reclaims the column that was being held open for it.
                const hasMedia = hasMediaContent && !activeSlide.content.mediaFrame;
                const progressInfo = imageProgressState[activeSlideIndex] || { progress: 15, stage: 'Synthesizing visual...' };
                
                const frame = activeSlide.content.mediaFrame;

                // Layouts are handed the slide at the chosen pitch. The layout itself was decided
                // from the core content and is deliberately not re-decided here: the three pitches
                // share a shape by construction, and a deck whose slides changed layout as the
                // teacher switched level would be unusable.
                const levelledSlide: SlideV2 = {
                  ...activeSlide,
                  content: applyLevel(activeSlide.content, level),
                };

                // Built from whether a picture exists at all, not from `hasMedia` — that flag
                // only tells the *layout* whether to hold a column open, and is false precisely
                // when the picture has been placed by hand. Keying the markup off it made the
                // picture disappear the moment it was picked up.
                const mediaComponent = hasMediaContent ? (
                  <div
                    data-lf-media
                    onClick={e => {
                      if (activeSlide.content.isGeneratingImage) return;
                      e.stopPropagation();
                      // Pinned to where it already sits, so nothing moves until the teacher does.
                      if (!frame) pinMediaToCurrentPosition(activeSlideIndex);
                      setSelectedMediaSlide(activeSlideIndex);
                    }}
                    className="w-full h-full relative bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden group cursor-pointer ring-2 ring-indigo-400/0 hover:ring-indigo-400/60 transition">
                    {activeSlide.content.isGeneratingImage ? (
                      <ImageGenerationProgress
                        progress={progressInfo.progress}
                        stage={progressInfo.stage}
                        isCached={progressInfo.cached}
                      />
                    ) : (
                      <>
                        <Image src={activeSlide.content.mediaUrl!} alt="Slide Visual" width={800} height={600} unoptimized className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        <button
                          onClick={e => { e.stopPropagation(); regenerateImage(activeSlideIndex); }}
                          title="Ask for a different picture"
                          className="absolute top-3 right-3 hidden group-hover:flex items-center gap-1 rounded-md bg-slate-900/85 px-2 py-1 text-[11px] font-medium text-white shadow-lg backdrop-blur hover:bg-slate-800 z-20"
                        >
                          <RefreshCw className="w-3 h-3" />
                          New picture
                        </button>
                        {progressInfo.cached ? (
                          <span className="absolute bottom-3 left-3 bg-emerald-950/80 backdrop-blur-md text-emerald-300 text-[10px] font-bold px-2.5 py-1 rounded-full border border-emerald-500/30 flex items-center gap-1 shadow-lg pointer-events-none z-20">
                            ⚡ Reused from School Vault
                          </span>
                        ) : (
                          <span className="absolute bottom-3 left-3 bg-indigo-950/80 backdrop-blur-md text-indigo-300 text-[10px] font-bold px-2.5 py-1 rounded-full border border-indigo-500/30 flex items-center gap-1 shadow-lg pointer-events-none z-20">
                            ✨ Saved to School Vault
                          </span>
                        )}
                      </>
                    )}
                  </div>
                ) : null;

                const TextContentNode = ({ align = 'left' }: { align?: 'left' | 'center' | 'right' }) => (
                  // Every size here is `em`. The slide-level auto-fit scales the whole layout with
                  // a single multiplier, and fixed `text-5xl` classes would simply ignore it.
                  <div className={cn("flex flex-col justify-center h-full w-full max-w-[52em] z-50", align === 'center' && "items-center text-center mx-auto")}>
                    <h1 
                      className="text-[3.1em] font-bold leading-tight mb-[0.45em] outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                      style={{ color: activeTheme.headingColor, fontFamily: activeTheme.fontFamilyHeading }}
                      contentEditable suppressContentEditableWarning
                    >
                      {levelledSlide.content.title || 'Untitled Slide'}
                    </h1>
                    {levelledSlide.content.subtitle && (
                      <h2 
                        className="text-[1.5em] font-medium mb-[0.7em] outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                        style={{ color: activeTheme.primaryColor }}
                        contentEditable suppressContentEditableWarning
                      >
                        {levelledSlide.content.subtitle}
                      </h2>
                    )}
                    {levelledSlide.content.bodyText && (
                      <p 
                        className="text-[1.05em] leading-relaxed outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                        style={{ opacity: 0.9, color: activeTheme.textColor }}
                        contentEditable suppressContentEditableWarning
                      >
                        {levelledSlide.content.bodyText}
                      </p>
                    )}
                  </div>
                );

                const layoutProps = {
                  slide: levelledSlide,
                  theme: presentation.theme,
                  hasMedia: !!hasMedia,
                  mediaComponent,
                  variant,
                  textContent: (align: 'left' | 'center' | 'right' = 'left') => <TextContentNode align={align} />
                };

                // The layout was decided from the content's real shape when the slide was
                // generated, and the items trimmed to what it can hold. Re-deciding here would
                // give two places an opinion and they would eventually disagree — so this only
                // falls back to `fitLayout` for slides that predate the decision, such as a deck
                // restored from history.
                const decided = CAPACITY[activeSlide.layoutComponent as LayoutName]
                  ? (activeSlide.layoutComponent as LayoutName)
                  : fitLayout(activeSlide.content).layout;

                // A picture placed by hand is drawn over the slide rather than inside the
                // layout, so it can sit anywhere including across the text.
                const placedMedia = frame && mediaComponent ? (
                  <SlideMediaFrame
                    frame={frame}
                    slideRef={containerRef}
                    selected={selectedMediaSlide === activeSlideIndex}
                    onSelect={() => setSelectedMediaSlide(activeSlideIndex)}
                    onDeselect={() => setSelectedMediaSlide(null)}
                    onChange={next => setMediaFrame(activeSlideIndex, next)}
                    onReset={() => { setMediaFrame(activeSlideIndex, undefined); setSelectedMediaSlide(null); }}
                  >
                    {mediaComponent}
                  </SlideMediaFrame>
                ) : null;

                const withPlacedMedia = (layout: React.ReactNode) => (
                  <>
                    {layout}
                    {placedMedia}
                  </>
                );

                switch (CAPACITY[decided].render) {
                  case 'Quote':
                    return withPlacedMedia(<QuoteLayout {...layoutProps} />);
                  case 'Metrics':
                    return withPlacedMedia(<MetricsLayout {...layoutProps} />);
                  case 'Chart':
                    return withPlacedMedia(<ChartLayout {...layoutProps} />);
                  case 'Timeline':
                    return withPlacedMedia(<TimelineLayout {...layoutProps} />);
                  case 'Process':
                    return withPlacedMedia(<ProcessLayout {...layoutProps} />);
                  case 'Cards':
                    return withPlacedMedia(<CardsLayout {...layoutProps} />);
                  case 'Comparison':
                    return withPlacedMedia(<ComparisonLayout {...layoutProps} />);
                  case 'Standard':
                    return withPlacedMedia(<StandardLayout {...layoutProps} />);
                  case 'Section':
                    return withPlacedMedia(<SectionLayout {...layoutProps} />);
                  case 'Hero':
                  default:
                    return withPlacedMedia(<HeroLayout {...layoutProps} />);
                }
              })()}
            </div>
            </AutoFitText>
          </div>

        </div>

        <SlideCommandBar
          onRun={runSlideCommand}
          onUndo={undoSlideCommand}
          canUndo={Boolean(undoStack[activeSlideIndex])}
          disabled={activeSlide.status !== 'completed'}
          error={commandError}
        />

        {isCompanionOpen && (
          <CompanionPanel
            presentation={presentation}
            level={level}
            inputs={inputs}
            onClose={() => setIsCompanionOpen(false)}
          />
        )}

        {/* Bottom Controller & Speaker Notes */}
        <div className="h-48 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex shrink-0">
          {/* Notes */}
          <div className="flex-1 p-4 overflow-y-auto border-r border-slate-200 dark:border-slate-800">
            <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">Teacher Teleprompter / Speaker Notes</h4>

            {/* Key vocabulary, beside the notes rather than on the slide: it is what the teacher
                writes on the board and what the student needs glossed, not another bullet. */}
            {(activeSlide.content.keyTerms?.length ?? 0) > 0 && (
              <div className="mb-3 flex flex-wrap gap-1.5">
                {activeSlide.content.keyTerms!.map((entry, i) => (
                  <span
                    key={i}
                    title={entry.meaning || ''}
                    className="inline-flex items-baseline gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/70 dark:border-indigo-800/60 px-2.5 py-1 text-[11px]"
                  >
                    <strong className="text-indigo-800 dark:text-indigo-200">{entry.term}</strong>
                    {entry.translation && (
                      <span className="text-indigo-600/80 dark:text-indigo-400/80">{entry.translation}</span>
                    )}
                  </span>
                ))}
              </div>
            )}
            <div 
              contentEditable 
              suppressContentEditableWarning
              className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 outline-none focus:ring-1 focus:ring-indigo-500 rounded p-2"
              onBlur={(e) => {
                const text = e.currentTarget.innerText;
                setPresentation(prev => {
                  // Edits go back to the pitch being shown. This panel displays the support or
                  // stretch notes when that pitch is selected, so writing every edit to the core
                  // field meant editing the support notes silently overwrote the core ones — and
                  // the teacher only discovered it after switching back.
                  const newSlides = prev.slides.map((slide, i) => {
                    if (i !== activeSlideIndex) return slide;
                    if (level === 'core') return { ...slide, speakerNotes: text };
                    return {
                      ...slide,
                      content: {
                        ...slide.content,
                        variants: {
                          ...slide.content.variants,
                          [level]: { ...slide.content.variants?.[level], speakerNotes: text },
                        },
                      },
                    };
                  });
                  return { ...prev, slides: newSlides };
                });
              }}
            >
              {notesForLevel(activeSlide, level) || 'No speaker notes for this slide.'}
            </div>
          </div>

          {/* Nav & Tools */}
          <div className="w-80 p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Slide {activeSlideIndex + 1} of {presentation.slides.length}
              </span>
              <div className="flex gap-1">
                <Button 
                  variant="outline" 
                  size="sm"
                  disabled={activeSlideIndex === 0}
                  onClick={() => setActiveSlideIndex(i => Math.max(0, i - 1))}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <Button 
                  variant="outline" 
                  size="sm"
                  disabled={activeSlideIndex === presentation.slides.length - 1}
                  onClick={() => setActiveSlideIndex(i => Math.min(presentation.slides.length - 1, i + 1))}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="text-xs text-slate-400">
              <p>Pro Tip: Click any text directly on the canvas to edit in real time.</p>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
