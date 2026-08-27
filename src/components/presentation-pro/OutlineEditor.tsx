import React from 'react';
import { PresentationOutline, OutlineSlide } from '@/types/presentation-v2';
import { ThemeId } from '@/lib/presentation-pro/themes';
import ThemeGallery from './ThemeGallery';
import { Button } from '@/components/ui/button';
import { MoveUp, MoveDown, Trash2, Plus, Edit2, PlayCircle, Route } from 'lucide-react';

interface OutlineEditorProps {
  outline: PresentationOutline;
  selectedThemeId: ThemeId;
  onThemeSelect: (id: ThemeId) => void;
  onUpdate: (updatedOutline: PresentationOutline) => void;
  onGenerateSlides: () => void;
}

export default function OutlineEditor({ outline, selectedThemeId, onThemeSelect, onUpdate, onGenerateSlides }: OutlineEditorProps) {
  const handleSlideChange = (index: number, field: keyof OutlineSlide, value: string) => {
    const updatedSlides = [...outline.slides];
    updatedSlides[index] = { ...updatedSlides[index], [field]: value };
    onUpdate({ ...outline, slides: updatedSlides });
  };

  const moveSlide = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === outline.slides.length - 1) return;
    
    const updatedSlides = [...outline.slides];
    const swapIndex = direction === 'up' ? index - 1 : index + 1;
    [updatedSlides[index], updatedSlides[swapIndex]] = [updatedSlides[swapIndex], updatedSlides[index]];
    
    // Update slide numbers
    updatedSlides.forEach((s, i) => s.slideNumber = i + 1);
    
    onUpdate({ ...outline, slides: updatedSlides });
  };

  const deleteSlide = (index: number) => {
    const updatedSlides = outline.slides.filter((_, i) => i !== index);
    updatedSlides.forEach((s, i) => s.slideNumber = i + 1);
    onUpdate({ ...outline, slides: updatedSlides });
  };

  const slideCount = outline.slides?.length || 0;
  // Read from where the teacher set it, on the form they came from.
  const imageSource = typeof window !== 'undefined'
    ? (() => { try { return localStorage.getItem('lessonforge_image_source') || 'generated'; } catch { return 'generated'; } })()
    : 'generated';

  const addSlide = () => {
    const newSlide: OutlineSlide = {
      // Not `Math.random().toString(36).substring(7)`: that yields an empty string whenever the
      // random value is short enough to print in few digits, and an empty key reproduces exactly
      // the missing-key warning this id exists to prevent.
      id: `slide-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
      slideNumber: outline.slides.length + 1,
      title: 'New Slide',
      intent: 'Describe what this slide should cover.',
      suggestedLayout: 'Standard'
    };
    onUpdate({ ...outline, slides: [...outline.slides, newSlide] });
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 p-6 overflow-y-auto">
      <div className="max-w-4xl mx-auto w-full">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Presentation Outline</h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Review and edit your presentation blueprint before generating slides.
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Button 
              onClick={onGenerateSlides}
              className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-md flex items-center gap-2"
            >
              <PlayCircle className="w-5 h-5" />
              Generate Slides
            </Button>
            {/* What the run will actually do, before it starts. Pictures are the slow and costly
                part, and the setting that turns them off sits on the previous screen — so the
                number is only useful here, where the teacher can still go back and change it. */}
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {slideCount} slide{slideCount === 1 ? '' : 's'}
              {imageSource === 'none'
                ? ' · no pictures'
                : imageSource === 'vault'
                  ? ' · vault pictures only'
                  : ` · up to ${slideCount} pictures`}
            </span>
          </div>
        </div>

        <ThemeGallery 
          selectedThemeId={selectedThemeId} 
          onSelectTheme={onThemeSelect} 
        />

        {/* The arc the planner chose. It is what makes the deck read as one lesson rather than a
            list of topics, and it was being generated and then never shown — so a teacher could
            neither check it nor argue with it. */}
        {outline.narrative && (
          <div className="bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 rounded-xl p-4 mb-6">
            <div className="flex items-start gap-2">
              <Route className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <span className="block text-[11px] font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-300 mb-0.5">
                  How this lesson runs
                </span>
                <p className="text-sm text-indigo-900/90 dark:text-indigo-200/90 leading-relaxed">{outline.narrative}</p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Presentation Title</label>
              <input 
                type="text" 
                value={outline.presentationTitle || ''}
                onChange={(e) => onUpdate({ ...outline, presentationTitle: e.target.value })}
                className="w-full bg-transparent border-b border-slate-300 dark:border-slate-700 pb-1 text-lg font-medium focus:outline-none focus:border-indigo-500 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Target Audience</label>
              <input 
                type="text" 
                value={outline.targetAudience || ''}
                onChange={(e) => onUpdate({ ...outline, targetAudience: e.target.value })}
                className="w-full bg-transparent border-b border-slate-300 dark:border-slate-700 pb-1 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {outline.slides?.map((slide, index) => (
            <div key={slide.id || index} className="group relative bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-slate-200 dark:border-slate-800 p-5 flex gap-4 transition-all hover:border-indigo-300 hover:shadow-md">
              <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
                <button onClick={() => moveSlide(index, 'up')} disabled={index === 0} className="hover:text-indigo-600 disabled:opacity-30"><MoveUp className="w-4 h-4" /></button>
                <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-sm font-bold text-slate-700 dark:text-slate-300">
                  {index + 1}
                </div>
                <button onClick={() => moveSlide(index, 'down')} disabled={index === outline.slides.length - 1} className="hover:text-indigo-600 disabled:opacity-30"><MoveDown className="w-4 h-4" /></button>
              </div>
              
              <div className="flex-1">
                <div className="flex justify-between items-start mb-2">
                  <input 
                    type="text" 
                    value={slide.title}
                    onChange={(e) => handleSlideChange(index, 'title', e.target.value)}
                    className="text-lg font-bold text-slate-900 dark:text-white bg-transparent focus:outline-none focus:bg-slate-50 dark:focus:bg-slate-800 rounded px-2 -ml-2 w-full"
                    placeholder="Slide Title"
                  />
                  <div className="flex gap-2">
                    {/* The slide's job in the lesson. Editable, because a teacher rearranging the
                        outline is the person best placed to say what a slide is for. */}
                    <select
                      value={slide.role || ''}
                      onChange={(e) => handleSlideChange(index, 'role', e.target.value)}
                      title="What this slide is for in the lesson"
                      className="text-xs bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 rounded-full px-3 py-1 border border-indigo-200 dark:border-indigo-800 focus:outline-none cursor-pointer"
                    >
                      <option value="">Role…</option>
                      <option value="hook">Hook</option>
                      <option value="context">Context</option>
                      <option value="concept">Concept</option>
                      <option value="example">Example</option>
                      <option value="practice">Practice</option>
                      <option value="check">Check</option>
                      <option value="summary">Summary</option>
                    </select>
                    <select 
                      value={slide.suggestedLayout || 'Standard'}
                      onChange={(e) => handleSlideChange(index, 'suggestedLayout', e.target.value)}
                      className="text-xs bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-full px-3 py-1 border border-slate-200 dark:border-slate-700 focus:outline-none cursor-pointer"
                    >
                      <option value="Hero">Hero</option>
                      <option value="Section">Section Divider</option>
                      <option value="Standard">Standard Text</option>
                      <option value="Timeline">Timeline</option>
                      <option value="Metrics">Metrics</option>
                      <option value="Cards">Cards</option>
                      <option value="Comparison">Comparison</option>
                      <option value="Chart">Chart</option>
                    </select>
                    <button onClick={() => deleteSlide(index)} className="text-slate-400 hover:text-red-500 transition-colors p-1"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="relative">
                  <Edit2 className="w-3 h-3 absolute left-2 top-2 text-slate-400" />
                  <textarea 
                    value={slide.intent}
                    onChange={(e) => handleSlideChange(index, 'intent', e.target.value)}
                    className="w-full text-sm text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/50 rounded-lg p-2 pl-7 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 resize-none min-h-[60px]"
                    placeholder="Describe what content should go on this slide..."
                  />
                </div>
              </div>
            </div>
          ))}

          <button 
            onClick={addSlide}
            className="w-full py-4 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl text-slate-500 hover:text-indigo-600 hover:border-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors flex items-center justify-center gap-2 font-medium"
          >
            <Plus className="w-5 h-5" /> Add Slide
          </button>
        </div>
      </div>
    </div>
  );
}
