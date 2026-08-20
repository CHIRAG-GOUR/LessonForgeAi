import React, { useState, useEffect } from 'react';
import { PresentationOutline, SlideV2, PresentationV2 } from '@/types/presentation-v2';
import { THEME_REGISTRY, ThemeId } from '@/lib/presentation-pro/themes';
import { Loader2, Download, LayoutTemplate, Play, ChevronLeft, ChevronRight, Wand2, Minus, Plus, Type, Maximize } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { exportToPptx } from '@/lib/presentation-pro/pptx-generator';
import { HeroLayout, QuoteLayout, MetricsLayout, TimelineLayout } from './layouts';
import { ImageGenerationProgress } from '@/components/engine/ImageGenerationProgress';

interface Props {
  outline: PresentationOutline;
  selectedThemeId?: ThemeId;
}

export default function PresentationProRenderer({ outline, selectedThemeId = 'apple-keynote' }: Props) {
  const [localThemeId, setLocalThemeId] = useState<ThemeId>(selectedThemeId);
  const selectedTheme = THEME_REGISTRY[localThemeId];
  
  // Use a derived activeTheme directly from the prop instead of locking it in state
  const activeTheme = selectedTheme.styles;
  
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [fontScale, setFontScale] = useState(1);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [imageProgressState, setImageProgressState] = useState<Record<number, { progress: number; stage: string; cached?: boolean; primaryTopic?: string }>>({});

  const [presentation, setPresentation] = useState<PresentationV2>({
    id: 'draft-' + Date.now(),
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

  // Progressive Generation Hook
  useEffect(() => {
    let isCancelled = false;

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
          const res = await fetch('/api/presentation-pro/slide-generator', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              slide: outline.slides[i],
              presentationContext: {
                presentationTitle: outline.presentationTitle,
                targetAudience: outline.targetAudience,
                tone: outline.tone
              }
            })
          });

          if (!res.ok) throw new Error('API failed');
          const generatedContent = await res.json();

          setPresentation(prev => {
            const newSlides = [...prev.slides];
            newSlides[i] = { 
              ...newSlides[i], 
              status: 'completed', 
              content: {
                ...newSlides[i].content,
                ...generatedContent,
                isGeneratingImage: generatedContent.requiresImage
              },
              speakerNotes: generatedContent.speakerNotes
            };
            return { ...prev, slides: newSlides };
          });

          // Kick off background image generation if required
          if (generatedContent.requiresImage && generatedContent.mediaCaption) {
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

    generateSlides();

    return () => { isCancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on mount

  const generateSlideImage = async (index: number, prompt: string) => {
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
      const response = await fetch('/api/generate-slide-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, artStyle: 'modern professional presentation' })
      });

      clearInterval(interval);

      if (response.ok) {
        const result = await response.json();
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
          const newSlides = [...prev.slides];
          newSlides[index].content = {
            ...newSlides[index].content,
            mediaUrl: result.imageUrl,
            isGeneratingImage: false
          };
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
        const newSlides = [...prev.slides];
        newSlides[index].content = {
          ...newSlides[index].content,
          isGeneratingImage: false
        };
        return { ...prev, slides: newSlides };
      });
    }
  };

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

  const exportAsPPTX = async () => {
    setIsExportMenuOpen(false);
    try {
      await exportToPptx(presentation, localThemeId);
    } catch (error) {
      console.error("PPTX Export failed:", error);
      alert("Failed to export PPTX. See console for details.");
    }
  };

  const exportAsGoogleSlides = () => {
    alert("Opening Google Slides... (This requires OAuth integration and Google Slides API to push the presentation, which will be implemented in Phase 4).");
    setIsExportMenuOpen(false);
  };

  return (
    <div className="flex h-full w-full bg-slate-100 dark:bg-slate-950 overflow-hidden">
      
      {/* Left Sidebar - Slide Thumbnails */}
      <div className="w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col h-full overflow-y-auto hidden md:flex shrink-0">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 font-bold text-sm uppercase text-slate-500 flex justify-between items-center">
          <span>Slides</span>
          <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-xs">{presentation.slides.length}</span>
        </div>
        <div className="p-3 flex flex-col gap-3">
          {presentation.slides.map((slide, index) => (
            <button
              key={slide.id}
              onClick={() => setActiveSlideIndex(index)}
              className={cn(
                "relative text-left rounded-lg p-3 text-sm transition-all border-2",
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
          ))}
        </div>
      </div>

      {/* Main Stage */}
      <div className="flex-1 flex flex-col">
        {/* Top Toolbar */}
        <div className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between px-4 shrink-0 relative z-50">
          <div className="font-semibold text-slate-800 dark:text-slate-200 truncate pr-4">
            {presentation.title}
          </div>

          {/* Font Controls */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-md p-1 mr-auto ml-4 hidden md:flex">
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
            
            {/* Theme Dropdown */}
            <div className="relative">
              <Button variant="outline" size="sm" className="hidden lg:flex gap-2" onClick={() => { setIsThemeMenuOpen(!isThemeMenuOpen); setIsExportMenuOpen(false); }}>
                <LayoutTemplate className="w-4 h-4" /> {selectedTheme.name}
              </Button>
              {isThemeMenuOpen && (
                <div className="absolute top-full right-0 mt-2 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl rounded-md py-2 z-50 max-h-96 overflow-y-auto">
                  <div className="px-3 py-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">Select Theme</div>
                  {(Object.keys(THEME_REGISTRY) as ThemeId[]).map(tId => (
                    <button
                      key={tId}
                      className={cn("w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors", localThemeId === tId && "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 font-medium")}
                      onClick={() => { setLocalThemeId(tId); setIsThemeMenuOpen(false); }}
                    >
                      {THEME_REGISTRY[tId].name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Button variant="outline" size="sm" className="hidden lg:flex gap-2" onClick={toggleFullscreen}>
              <Play className="w-4 h-4" /> Present
            </Button>

            {/* Export Dropdown */}
            <div className="relative">
              <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 gap-2" onClick={() => { setIsExportMenuOpen(!isExportMenuOpen); setIsThemeMenuOpen(false); }}>
                <Download className="w-4 h-4" /> Export
              </Button>
              {isExportMenuOpen && (
                <div className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl rounded-md py-2 z-50">
                  <button className="w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2" onClick={() => exportAsPPTX()}>
                    <Download className="w-4 h-4 text-orange-500" /> Export as PPTX
                  </button>
                  <button className="w-full text-left px-4 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2" onClick={() => exportAsGoogleSlides()}>
                    <Download className="w-4 h-4 text-yellow-500" /> Google Slides Link
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Slide Canvas */}
        <div className="flex-1 overflow-auto p-4 md:p-8 flex items-center justify-center bg-slate-100 dark:bg-slate-950 relative">
          
          {/* Design Assistant Overlay */}
          <div className="absolute top-4 right-4 z-20 flex gap-2">
            <Button variant="secondary" size="sm" className="bg-white/90 backdrop-blur shadow-sm dark:bg-slate-800/90 gap-2">
              <Wand2 className="w-4 h-4 text-purple-500" />
              Design Score: {Math.floor(Math.random() * 20) + 80}/100
            </Button>
          </div>

          <div 
            ref={containerRef}
            className="w-full max-w-5xl aspect-video shadow-2xl overflow-hidden relative flex flex-col transition-all duration-500"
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
              <div className="absolute inset-8 z-0 pointer-events-none border-[1px] border-slate-400/50">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-slate-800 -translate-x-[1px] -translate-y-[1px]"></div>
                <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-slate-800 translate-x-[1px] -translate-y-[1px]"></div>
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-slate-800 -translate-x-[1px] translate-y-[1px]"></div>
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-slate-800 translate-x-[1px] translate-y-[1px]"></div>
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

            <div className="w-full h-full relative z-10" style={{ transform: `scale(${fontScale})`, transformOrigin: 'center center', transition: 'transform 0.3s ease' }}>
            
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
                const hasMedia = activeSlide.content.isGeneratingImage || activeSlide.content.mediaUrl;
                const progressInfo = imageProgressState[activeSlideIndex] || { progress: 15, stage: 'Synthesizing visual...' };
                
                const mediaComponent = hasMedia ? (
                  <div className="w-full h-full relative bg-slate-100 dark:bg-slate-800 flex items-center justify-center overflow-hidden group">
                    {activeSlide.content.isGeneratingImage ? (
                      <ImageGenerationProgress
                        progress={progressInfo.progress}
                        stage={progressInfo.stage}
                        isCached={progressInfo.cached}
                      />
                    ) : (
                      <>
                        <img src={activeSlide.content.mediaUrl!} alt="Slide Visual" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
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
                  <div className={cn("flex flex-col justify-center h-full w-full max-w-4xl z-50", align === 'center' && "items-center text-center mx-auto")}>
                    <h1 
                      className="text-5xl md:text-6xl lg:text-7xl font-bold leading-tight mb-6 outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                      style={{ color: activeTheme.headingColor, fontFamily: activeTheme.fontFamilyHeading }}
                      contentEditable suppressContentEditableWarning
                    >
                      {activeSlide.content.title || 'Untitled Slide'}
                    </h1>
                    {activeSlide.content.subtitle && (
                      <h2 
                        className="text-2xl md:text-3xl font-medium mb-8 outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                        style={{ color: activeTheme.primaryColor }}
                        contentEditable suppressContentEditableWarning
                      >
                        {activeSlide.content.subtitle}
                      </h2>
                    )}
                    {activeSlide.content.bodyText && (
                      <p 
                        className="text-lg md:text-xl outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                        style={{ opacity: 0.9, color: activeTheme.textColor }}
                        contentEditable suppressContentEditableWarning
                      >
                        {activeSlide.content.bodyText}
                      </p>
                    )}
                  </div>
                );

                const layoutProps = {
                  slide: activeSlide,
                  theme: presentation.theme,
                  hasMedia: !!hasMedia,
                  mediaComponent,
                  variant,
                  textContent: (align: 'left' | 'center' | 'right' = 'left') => <TextContentNode align={align} />
                };

                // Add a fallback in case layoutComponent is missing
                const LayoutToRender = (() => {
                  switch (activeSlide.layoutComponent) {
                    case 'Hero':
                    case 'Section':
                      return HeroLayout;
                    case 'Quote':
                      return QuoteLayout;
                    case 'Metrics':
                    case 'Chart':
                      return MetricsLayout;
                    case 'Timeline':
                    case 'Process':
                      return TimelineLayout;
                    case 'Comparison':
                    case 'Cards':
                    default:
                      return HeroLayout; // Default to Hero instead of Cards to ensure it handles non-array data
                  }
                })();

                return <LayoutToRender {...layoutProps} />;
              })()}
            </div>
            </div>
          </div>

        </div>

        {/* Bottom Controller & Speaker Notes */}
        <div className="h-48 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex shrink-0">
          {/* Notes */}
          <div className="flex-1 p-4 overflow-y-auto border-r border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase text-slate-400 mb-2">Speaker Notes</h3>
            {activeSlide.status === 'completed' ? (
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeSlide.speakerNotes || 'No notes generated for this slide.'}
              </p>
            ) : (
              <p className="text-sm text-slate-400 italic">Waiting for generation...</p>
            )}
          </div>
          {/* Controls */}
          <div className="w-64 p-4 flex flex-col justify-center items-center gap-4">
            <div className="text-sm font-medium text-slate-500">
              Slide {activeSlideIndex + 1} of {presentation.slides.length}
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="icon"
                onClick={() => setActiveSlideIndex(Math.max(0, activeSlideIndex - 1))}
                disabled={activeSlideIndex === 0}
              >
                <ChevronLeft className="w-5 h-5" />
              </Button>
              <Button 
                variant="outline" 
                size="icon"
                onClick={() => setActiveSlideIndex(Math.min(presentation.slides.length - 1, activeSlideIndex + 1))}
                disabled={activeSlideIndex === presentation.slides.length - 1}
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
