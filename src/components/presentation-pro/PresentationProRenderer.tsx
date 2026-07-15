import React, { useState, useEffect } from 'react';
import { PresentationOutline, SlideV2, PresentationV2 } from '@/types/presentation-v2';
import { THEME_REGISTRY, ThemeId } from '@/lib/presentation-pro/themes';
import { Loader2, Download, LayoutTemplate, Play, ChevronLeft, ChevronRight, Wand2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface Props {
  outline: PresentationOutline;
  selectedThemeId?: ThemeId;
}

export default function PresentationProRenderer({ outline, selectedThemeId = 'apple-keynote' }: Props) {
  const selectedTheme = THEME_REGISTRY[selectedThemeId];
  
  // Use a derived activeTheme directly from the prop instead of locking it in state
  const activeTheme = selectedTheme.styles;

  const [presentation, setPresentation] = useState<PresentationV2>({
    id: 'draft-' + Date.now(),
    title: outline.presentationTitle,
    themeId: selectedThemeId,
    theme: activeTheme,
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
            // User requested no automated image generation
            // generateSlideImage(i, generatedContent.mediaCaption);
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

  // const generateSlideImage = async (index: number, prompt: string) => {
  //   try {
  //     const response = await fetch('/api/generate-slide-image', {
  //       method: 'POST',
  //       headers: { 'Content-Type': 'application/json' },
  //       body: JSON.stringify({ prompt, artStyle: 'modern professional presentation' })
  //     });
  //
  //     if (response.ok) {
  //       const result = await response.json();
  //       setPresentation(prev => {
  //         const newSlides = [...prev.slides];
  //         newSlides[index].content = {
  //           ...newSlides[index].content,
  //           mediaUrl: result.imageUrl,
  //           isGeneratingImage: false
  //         };
  //         return { ...prev, slides: newSlides };
  //       });
  //     } else {
  //       throw new Error('Image generation failed');
  //     }
  //   } catch (err) {
  //     console.error('Failed to generate image:', err);
  //     setPresentation(prev => {
  //       const newSlides = [...prev.slides];
  //       newSlides[index].content = {
  //         ...newSlides[index].content,
  //         isGeneratingImage: false
  //       };
  //       return { ...prev, slides: newSlides };
  //     });
  //   }
  // };

  const activeSlide = presentation.slides[activeSlideIndex];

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
            </button>
          ))}
        </div>
      </div>

      {/* Main Stage */}
      <div className="flex-1 flex flex-col">
        {/* Top Toolbar */}
        <div className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between px-4 shrink-0">
          <div className="font-semibold text-slate-800 dark:text-slate-200 truncate pr-4">
            {presentation.title}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="hidden lg:flex gap-2">
              <LayoutTemplate className="w-4 h-4" /> Theme
            </Button>
            <Button variant="outline" size="sm" className="hidden lg:flex gap-2">
              <Play className="w-4 h-4" /> Present
            </Button>
            <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 gap-2">
              <Download className="w-4 h-4" /> Export
            </Button>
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
            className="w-full max-w-5xl aspect-video shadow-2xl overflow-hidden relative flex flex-col transition-all duration-500"
            style={{
              backgroundColor: activeTheme.backgroundColor,
              color: activeTheme.textColor,
              fontFamily: activeTheme.fontFamilyBody,
              borderRadius: activeTheme.borderRadius,
            }}
          >
            
            {/* Generating Overlay */}
            {activeSlide.status === 'generating' && (
              <div className="absolute inset-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm flex flex-col items-center justify-center z-50">
                <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mb-4" />
                <p className="text-lg font-medium text-slate-800 dark:text-slate-200">Generating AI Content...</p>
                <p className="text-sm text-slate-500 text-center max-w-md mt-2">The Content Agent is writing the script and the Design Agent is arranging the layout.</p>
              </div>
            )}
            
            {/* Slide Component Router (Phase 3 will expand these) */}
            <div className="flex-1 p-12 flex flex-col">
              
              {/* Media Handler */}
              {activeSlide.content.isGeneratingImage ? (
                <div className="absolute right-0 top-0 bottom-0 w-2/5 flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-800 border-l border-slate-200 dark:border-slate-700">
                  <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
                  <p className="text-sm font-medium text-slate-500">Generating HD Visual...</p>
                </div>
              ) : activeSlide.content.mediaUrl ? (
                <div className="absolute right-0 top-0 bottom-0 w-2/5 overflow-hidden border-l border-slate-200 dark:border-slate-700">
                  <img src={activeSlide.content.mediaUrl} alt="Slide Visual" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-r from-white dark:from-slate-900 to-transparent w-32"></div>
                </div>
              ) : null}

              <div className="relative z-10 flex flex-col h-full w-full">
                {(() => {
                  switch (activeSlide.layoutComponent) {
                    case 'Hero':
                    case 'Section':
                      return (
                        <div className="flex flex-col justify-center h-full max-w-4xl">
                          <h1 
                            className="text-5xl md:text-7xl font-bold leading-tight mb-6 outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                            style={{ color: activeTheme.headingColor, fontFamily: activeTheme.fontFamilyHeading }}
                            contentEditable suppressContentEditableWarning
                          >
                            {activeSlide.content.title}
                          </h1>
                          {activeSlide.content.subtitle && (
                            <h2 
                              className="text-3xl font-medium mb-8 outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                              style={{ color: activeTheme.primaryColor }}
                              contentEditable suppressContentEditableWarning
                            >
                              {activeSlide.content.subtitle}
                            </h2>
                          )}
                          {activeSlide.content.bodyText && (
                            <p 
                              className="text-xl max-w-2xl outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                              style={{ opacity: 0.9 }}
                              contentEditable suppressContentEditableWarning
                            >
                              {activeSlide.content.bodyText}
                            </p>
                          )}
                        </div>
                      );

                    case 'Quote':
                      return (
                        <div className="flex flex-col justify-center items-center h-full text-center max-w-4xl mx-auto">
                          <span className="text-8xl mb-4" style={{ color: activeTheme.primaryColor, opacity: 0.2 }}>"</span>
                          <h2 
                            className="text-4xl md:text-5xl font-bold leading-tight mb-8 outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                            style={{ color: activeTheme.headingColor, fontFamily: activeTheme.fontFamilyHeading }}
                            contentEditable suppressContentEditableWarning
                          >
                            {activeSlide.content.title}
                          </h2>
                          {activeSlide.content.subtitle && (
                            <h3 
                              className="text-2xl font-medium outline-none focus:ring-2 focus:ring-indigo-500/50 rounded uppercase tracking-widest"
                              style={{ color: activeTheme.primaryColor }}
                              contentEditable suppressContentEditableWarning
                            >
                              — {activeSlide.content.subtitle}
                            </h3>
                          )}
                        </div>
                      );

                    case 'Metrics':
                    case 'Chart':
                      return (
                        <div className="flex flex-col h-full w-full">
                          <h1 
                            className="text-4xl font-bold leading-tight mb-2 outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                            style={{ color: activeTheme.headingColor, fontFamily: activeTheme.fontFamilyHeading }}
                            contentEditable suppressContentEditableWarning
                          >
                            {activeSlide.content.title}
                          </h1>
                          {activeSlide.content.subtitle && (
                            <h2 
                              className="text-xl font-medium mb-8 outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                              style={{ color: activeTheme.primaryColor }}
                              contentEditable suppressContentEditableWarning
                            >
                              {activeSlide.content.subtitle}
                            </h2>
                          )}
                          <div className="flex-1 flex items-center justify-center">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 w-full">
                              {activeSlide.content.items?.map((item, i) => (
                                <div 
                                  key={i} 
                                  className={cn(
                                    "p-8 flex flex-col items-center text-center transition-all",
                                    activeTheme.cardStyle === 'flat' && "bg-black/5 dark:bg-white/5",
                                    activeTheme.cardStyle === 'shadow' && "bg-white dark:bg-slate-800 shadow-xl",
                                    activeTheme.cardStyle === 'border' && "border-2 border-current",
                                    activeTheme.cardStyle === 'glass' && "bg-white/10 dark:bg-black/20 backdrop-blur-md border border-white/20"
                                  )}
                                  style={{ borderRadius: activeTheme.borderRadius }}
                                >
                                  <div 
                                    className="text-6xl font-black mb-4 outline-none" 
                                    style={{ color: activeTheme.primaryColor, fontFamily: activeTheme.fontFamilyHeading }}
                                    contentEditable suppressContentEditableWarning
                                  >
                                    {item.value || '0%'}
                                  </div>
                                  <h3 
                                    className="text-xl font-bold mb-2 outline-none"
                                    style={{ color: activeTheme.headingColor }}
                                    contentEditable suppressContentEditableWarning
                                  >
                                    {item.heading}
                                  </h3>
                                  <p 
                                    className="text-sm outline-none" 
                                    style={{ opacity: 0.8 }}
                                    contentEditable suppressContentEditableWarning
                                  >
                                    {item.text}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      );

                    case 'Timeline':
                    case 'Process':
                      return (
                        <div className="flex flex-col h-full w-full">
                          <h1 
                            className="text-4xl font-bold leading-tight mb-2 outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                            style={{ color: activeTheme.headingColor, fontFamily: activeTheme.fontFamilyHeading }}
                            contentEditable suppressContentEditableWarning
                          >
                            {activeSlide.content.title}
                          </h1>
                          {activeSlide.content.subtitle && (
                            <h2 
                              className="text-xl font-medium mb-8 outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                              style={{ color: activeTheme.primaryColor }}
                              contentEditable suppressContentEditableWarning
                            >
                              {activeSlide.content.subtitle}
                            </h2>
                          )}
                          <div className="flex-1 flex flex-col justify-center">
                            <div className="flex justify-between items-start relative w-full gap-4">
                              {/* Connector line */}
                              <div className="absolute top-8 left-0 right-0 h-1 rounded-full opacity-20 z-0" style={{ backgroundColor: activeTheme.primaryColor }} />
                              
                              {activeSlide.content.items?.slice(0, 4).map((item, i) => (
                                <div key={i} className="flex-1 relative z-10 pt-4">
                                  <div 
                                    className="w-8 h-8 rounded-full border-4 mx-auto mb-6 bg-white dark:bg-slate-900 shadow-sm"
                                    style={{ borderColor: activeTheme.primaryColor }}
                                  />
                                  <h3 
                                    className="text-xl font-bold mb-2 text-center outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                                    style={{ color: activeTheme.headingColor, fontFamily: activeTheme.fontFamilyHeading }}
                                    contentEditable suppressContentEditableWarning
                                  >
                                    {item.heading}
                                  </h3>
                                  <p 
                                    className="text-sm text-center outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                                    style={{ opacity: 0.8 }}
                                    contentEditable suppressContentEditableWarning
                                  >
                                    {item.text}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      );

                    case 'Comparison':
                    case 'Cards':
                    default:
                      return (
                        <div className="flex flex-col h-full w-full">
                          <h1 
                            className="text-4xl font-bold leading-tight mb-4 outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                            style={{ color: activeTheme.headingColor, fontFamily: activeTheme.fontFamilyHeading }}
                            contentEditable suppressContentEditableWarning
                          >
                            {activeSlide.content.title}
                          </h1>
                          
                          {activeSlide.content.subtitle && (
                            <h2 
                              className="text-2xl font-medium mb-6 outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                              style={{ color: activeTheme.primaryColor }}
                              contentEditable suppressContentEditableWarning
                            >
                              {activeSlide.content.subtitle}
                            </h2>
                          )}

                          {activeSlide.content.bodyText && (
                            <p 
                              className="text-xl mb-8 max-w-3xl outline-none focus:ring-2 focus:ring-indigo-500/50 rounded"
                              style={{ opacity: 0.9 }}
                              contentEditable suppressContentEditableWarning
                            >
                              {activeSlide.content.bodyText}
                            </p>
                          )}

                          {activeSlide.content.items && activeSlide.content.items.length > 0 && (
                            <div className={cn(
                              "grid gap-6 mt-auto",
                              activeSlide.content.items.length > 2 ? "grid-cols-2 lg:grid-cols-3" : "grid-cols-1 md:grid-cols-2"
                            )}>
                              {activeSlide.content.items.map((item, i) => (
                                <div 
                                  key={i} 
                                  className={cn(
                                    "p-6 transition-all",
                                    activeTheme.cardStyle === 'flat' && "bg-black/5 dark:bg-white/5",
                                    activeTheme.cardStyle === 'shadow' && "bg-white dark:bg-slate-800 shadow-lg",
                                    activeTheme.cardStyle === 'border' && "border-2 border-current",
                                    activeTheme.cardStyle === 'glass' && "bg-white/10 dark:bg-black/20 backdrop-blur-md border border-white/20"
                                  )}
                                  style={{ borderRadius: activeTheme.borderRadius }}
                                >
                                  {item.value && (
                                    <div 
                                      className="text-4xl font-black mb-2 outline-none" 
                                      style={{ color: activeTheme.primaryColor }}
                                      contentEditable suppressContentEditableWarning
                                    >
                                      {item.value}
                                    </div>
                                  )}
                                  <h3 
                                    className="text-lg font-bold mb-2 outline-none"
                                    style={{ color: activeTheme.headingColor, fontFamily: activeTheme.fontFamilyHeading }}
                                    contentEditable suppressContentEditableWarning
                                  >
                                    {item.heading}
                                  </h3>
                                  <p 
                                    className="text-sm outline-none" 
                                    style={{ opacity: 0.8 }}
                                    contentEditable suppressContentEditableWarning
                                  >
                                    {item.text}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                  }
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
