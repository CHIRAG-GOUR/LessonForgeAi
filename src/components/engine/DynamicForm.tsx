"use client";

import { ToolConfig, ToolInput } from '@/types/engine';
import { IMAGE_SOURCE_OPTIONS, DEFAULT_IMAGE_SOURCE } from '@/lib/images/source';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useState, useRef, useEffect, useMemo } from 'react';
import {
  Paperclip,
  Sparkles,
  CornerUpLeft,
  ChevronDown,
  FileText,
  X,
  UploadCloud,
  CheckCircle2,
  ArrowRight,
  Plus
} from 'lucide-react';
import { apiFetch } from '@/lib/api-client';
import { CustomSelect } from '@/components/ui/CustomSelect';

/**
 * Second language for key vocabulary.
 *
 * Not a whole-deck translation, which the tools already offer separately. English-medium students
 * who think in another language need the key term in both at once — translating the slide removes
 * the English they are there to learn to read.
 */
const GLOSSARY_OPTIONS = [
  { label: 'English only', value: '' },
  { label: 'Hindi (हिंदी)', value: 'Hindi' },
  { label: 'Marathi (मराठी)', value: 'Marathi' },
  { label: 'Gujarati (ગુજરાતી)', value: 'Gujarati' },
  { label: 'Bengali (বাংলা)', value: 'Bengali' },
  { label: 'Tamil (தமிழ்)', value: 'Tamil' },
  { label: 'Telugu (తెలుగు)', value: 'Telugu' },
  { label: 'Kannada (ಕನ್ನಡ)', value: 'Kannada' },
  { label: 'Malayalam (മലയാളം)', value: 'Malayalam' },
  { label: 'Punjabi (ਪੰਜਾਬੀ)', value: 'Punjabi' },
  { label: 'Urdu (اردو)', value: 'Urdu' },
];

/** Where pictures come from. Derived from the module that defines the type so the two cannot drift. */
const IMAGE_SOURCE_SELECT = IMAGE_SOURCE_OPTIONS.map(o => ({ label: o.label, value: o.value }));

/** The boards this app anchors curriculum against. */
const BOARD_OPTIONS = [
  { label: 'CBSE / NCERT', value: 'CBSE' },
  { label: 'IB (MYP / DP)', value: 'IB' },
];

export default function DynamicForm({ 
  tool, 
  onSubmit, 
  isLoading, 
  userProfile 
}: { 
  tool: ToolConfig; 
  onSubmit: (data: Record<string, unknown>) => void; 
  isLoading: boolean; 
  userProfile?: Record<string, unknown> | null 
}) {
  const { register, handleSubmit, setValue, getValues, watch, formState: { errors }, reset } = useForm();
  const [showingExemplar, setShowingExemplar] = useState(false);

  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeInputForFile, setActiveInputForFile] = useState<string | null>(null);
  const [attachedImages, setAttachedImages] = useState<Record<string, {data: string, mimeType: string, name: string}[]>>({});
  const [attachedFiles, setAttachedFiles] = useState<Record<string, {name: string, text: string}[]>>({});
  const [isExtracting, setIsExtracting] = useState(false);

  // Separate inputs into primary/essential vs secondary/advanced
  const { gradeInput, topicInput, primarySelects, otherPrimaryInputs, advancedInputs } = useMemo<{
    gradeInput: ToolInput | null;
    topicInput: ToolInput | null;
    primarySelects: ToolInput[];
    otherPrimaryInputs: ToolInput[];
    advancedInputs: ToolInput[];
  }>(() => {
    let grade: ToolInput | null = null;
    let topic: ToolInput | null = null;
    const primarySel: ToolInput[] = [];
    const otherPrimary: ToolInput[] = [];
    const advanced: ToolInput[] = [];

    // Find grade input
    tool.inputs.forEach((input: ToolInput) => {
      if (input.id === 'grade' || input.id === 'gradeLevel') {
        grade = input;
      }
    });

    // Find main prompt / topic input
    const topicKeywords = ['topic', 'prompt', 'topicOrStandard', 'unitTopic', 'contentTopic', 'lessonTopic', 'concept', 'learningObjective', 'assignmentDescription'];
    tool.inputs.forEach((input: ToolInput) => {
      if (input === grade) return;
      if (!topic && topicKeywords.includes(input.id)) {
        topic = input;
      }
    });

    // If still no topic, use the first textarea
    if (!topic) {
      const firstTextarea = tool.inputs.find(i => i.type === 'textarea' && i !== grade);
      if (firstTextarea) {
        topic = firstTextarea;
      }
    }

    // Partition remaining inputs
    tool.inputs.forEach((input: ToolInput) => {
      if (input === grade || input === topic) return;
      if (input.type === 'select' && (input.required || input.id === 'lengthOfUnit' || input.id === 'subject' || input.id === 'bloomsLevel')) {
        primarySel.push(input);
      } else {
        // All remaining inputs are treated as primary (always visible & required)
        otherPrimary.push(input);
      }
    });

    return { 
      gradeInput: grade, 
      topicInput: topic, 
      primarySelects: primarySel, 
      otherPrimaryInputs: otherPrimary, 
      advancedInputs: advanced 
    };
  }, [tool.inputs]);

  // The board a school follows changes what "curriculum-aligned" means, so it is remembered
  // rather than re-chosen on every generation: the teacher's saved profile wins, then whatever
  // they last picked here, then CBSE — which is what most of these schools follow.
  const [board, setBoardState] = useState<string>('CBSE');

  useEffect(() => {
    const fromProfile = typeof userProfile?.board === 'string' ? userProfile.board : '';
    let remembered = '';
    try {
      remembered = localStorage.getItem('lessonforge_board') || '';
    } catch { /* storage can be unavailable */ }
    // Mount-time sync of external state — runs once and settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBoardState(fromProfile || remembered || 'CBSE');
  }, [userProfile]);

  const setBoard = (value: string) => {
    setBoardState(value);
    try {
      localStorage.setItem('lessonforge_board', value);
    } catch { /* not fatal */ }
  };

  // Image generation is the slowest and costliest part of a generation, and a teacher printing a
  // black-and-white handout does not want it at all. Remembered like the board, because whoever
  // turns it off is usually turning it off for the rest of the afternoon.
  const [imageSource, setImageSourceState] = useState<string>(DEFAULT_IMAGE_SOURCE);

  useEffect(() => {
    let remembered = '';
    try {
      remembered = localStorage.getItem('lessonforge_image_source') || '';
    } catch { /* storage can be unavailable */ }
    if (!remembered) return;
    // Mount-time sync of external state — runs once and settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setImageSourceState(remembered);
  }, []);

  const setImageSource = (value: string) => {
    setImageSourceState(value);
    try {
      localStorage.setItem('lessonforge_image_source', value);
    } catch { /* not fatal */ }
  };

  // The class's second language. A property of the school, not of one lesson, so it is remembered.
  const [glossaryLanguage, setGlossaryLanguageState] = useState<string>('');

  useEffect(() => {
    let remembered = '';
    try {
      remembered = localStorage.getItem('lessonforge_glossary_language') || '';
    } catch { /* storage can be unavailable */ }
    if (!remembered) return;
    // Mount-time sync of external state — runs once and settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setGlossaryLanguageState(remembered);
  }, []);

  const setGlossaryLanguage = (value: string) => {
    setGlossaryLanguageState(value);
    try {
      localStorage.setItem('lessonforge_glossary_language', value);
    } catch { /* not fatal */ }
  };

  // Reset form when tool changes or userProfile loads
  useEffect(() => {
    reset();
    setShowingExemplar(false);
    setAttachedImages({});
    setAttachedFiles({});

    if (userProfile?.defaultGrade) {
      const hasGrade = tool.inputs.find(i => i.id === 'grade');
      const hasGradeLevel = tool.inputs.find(i => i.id === 'gradeLevel');
      if (hasGrade) setValue('grade', userProfile.defaultGrade);
      if (hasGradeLevel) setValue('gradeLevel', userProfile.defaultGrade);
    }
  }, [tool.id, reset, userProfile, setValue]);

  // Keyboard shortcut: Ctrl/Cmd + Enter to submit
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (!isLoading) {
          handleSubmit(handleFormSubmit)();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLoading]);

  const handleShowExemplar = () => {
    if (tool.exemplarInputs) {
      Object.entries(tool.exemplarInputs).forEach(([key, value]) => {
        setValue(key, value);
      });
      setShowingExemplar(true);

      setTimeout(() => {
        handleSubmit(handleFormSubmit)();
      }, 150);
    }
  };

  const triggerFileUpload = (inputId: string) => {
    setActiveInputForFile(inputId);
    fileInputRef.current?.click();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeInputForFile) return;

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        const base64Data = result.split(',')[1];
        setAttachedImages(prev => {
          const currentList = prev[activeInputForFile] || [];
          if (currentList.length >= 3) {
            alert('Maximum of 3 images allowed per field.');
            return prev;
          }
          return {
            ...prev,
            [activeInputForFile]: [...currentList, { data: base64Data, mimeType: file.type, name: file.name }]
          };
        });
        if (fileInputRef.current) fileInputRef.current.value = '';
      };
      reader.readAsDataURL(file);
      return;
    }

    setIsExtracting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const res = await apiFetch('/api/extract-text', {
        method: 'POST',
        body: formData,
      });
      
      const data = await res.json();
      if (data.text !== undefined) {
        setAttachedFiles(prev => ({
          ...prev,
          [activeInputForFile]: [...(prev[activeInputForFile] || []), { name: file.name, text: data.text }]
        }));
      } else {
        alert(data.error || 'Failed to extract text from file.');
      }
    } catch (err) {
      console.error(err);
      alert('Error uploading and parsing file.');
    } finally {
      setIsExtracting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFormSubmit = (data: Record<string, unknown>) => {
    const allImages = Object.values(attachedImages).flat();
    const modifiedData = { ...data };
    
    Object.entries(attachedFiles).forEach(([inputId, files]) => {
      if (files.length > 0) {
        let combinedText = String(modifiedData[inputId] || '');
        files.forEach(f => {
          combinedText += `\n\n--- Content from attached file: ${f.name} ---\n${f.text}`;
        });
        modifiedData[inputId] = combinedText;
      }
    });

    onSubmit({ ...modifiedData, board, imageSource, glossaryLanguage, inlineImages: allImages });
  };

  const renderSingleInput = (input: ToolInput) => {
    const hasAttachments = (attachedImages[input.id]?.length > 0) || (attachedFiles[input.id]?.length > 0);

    return (
      <div key={input.id} className="space-y-1.5">
        <Label htmlFor={input.id} className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1">
          <span>{input.label}</span>
          {input.required && <span className="text-teal-600 font-bold">*</span>}
        </Label>
        
        <div className="relative">
          {input.type === 'text' || input.type === 'number' ? (
            <Input 
              id={input.id}
              type={input.type}
              placeholder={input.placeholder}
              {...register(input.id, { required: input.required })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-teal-500/30 text-xs py-2 shadow-2xs transition-all"
            />
          ) : input.type === 'textarea' ? (
            <div className="border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-900/80 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-teal-500/30 focus-within:border-teal-500/50 transition-all overflow-hidden shadow-2xs">
              <Textarea 
                id={input.id}
                placeholder={input.placeholder}
                {...register(input.id, { required: input.required })}
                className="w-full min-h-[90px] bg-transparent border-none focus-visible:ring-0 resize-y p-3 text-slate-800 dark:text-slate-100 text-xs leading-relaxed placeholder:text-slate-400 placeholder:text-[11px]"
              />
              
              {hasAttachments && (
                <div className="p-2 border-t border-slate-100 dark:border-slate-800/80 flex gap-2 flex-wrap bg-white/60 dark:bg-slate-950/40">
                  {attachedImages[input.id]?.map((img, idx) => (
                    <div key={`img-${idx}`} className="relative w-8 h-8 rounded-lg border border-teal-500 overflow-hidden group shadow-2xs bg-white">
                      <img src={`data:${img.mimeType};base64,${img.data}`} alt={img.name} className="w-full h-full object-cover" />
                      <button 
                        type="button" 
                        onClick={() => setAttachedImages(prev => ({
                          ...prev,
                          [input.id]: prev[input.id].filter((_, i) => i !== idx)
                        }))} 
                        className="absolute inset-0 bg-black/60 text-white text-[10px] font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  {attachedFiles[input.id]?.map((f, idx) => (
                    <div key={`file-${idx}`} className="h-6 px-2 rounded-md border border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/60 flex items-center gap-1.5 shadow-2xs text-[10px]" title={f.name}>
                      <span className="font-semibold text-teal-800 dark:text-teal-300 truncate max-w-[120px]">{f.name}</span>
                      <button 
                        type="button" 
                        onClick={() => setAttachedFiles(prev => ({
                          ...prev,
                          [input.id]: prev[input.id].filter((_, i) => i !== idx)
                        }))} 
                        className="text-red-500 hover:text-red-700 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="border-t border-slate-100 dark:border-slate-800/80 p-1.5 px-3 flex items-center justify-between bg-slate-100/50 dark:bg-slate-900/50">
                <span className="text-[10px] text-slate-400">Attach source PDF / doc</span>
                <button
                  type="button"
                  onClick={() => triggerFileUpload(input.id)}
                  className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded-lg shadow-2xs transition-colors"
                >
                  <Paperclip className="w-3 h-3 text-teal-600" />
                  <span>Attach</span>
                </button>
              </div>
            </div>
          ) : input.type === 'select' ? (
            <CustomSelect
              id={input.id}
              value={watch(input.id)}
              placeholder={input.placeholder || 'Select an option...'}
              options={input.options || []}
              onChange={(val) => setValue(input.id, val, { shouldValidate: true })}
              required={input.required}
            />
          ) : input.type === 'multiselect' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-slate-50/70 dark:bg-slate-900/50 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 max-h-48 overflow-y-auto custom-scrollbar">
              {input.options?.map(opt => (
                <label key={opt.value} className="flex items-center space-x-2 text-[11px] font-medium text-slate-700 dark:text-slate-300 cursor-pointer hover:bg-white dark:hover:bg-slate-800 p-1.5 rounded-lg transition-colors">
                  <input 
                    type="checkbox" 
                    value={opt.value}
                    {...register(input.id, { required: input.required })}
                    className="w-3.5 h-3.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500 dark:border-slate-600 dark:bg-slate-700 accent-teal-600"
                  />
                  <span className="leading-snug">{opt.label}</span>
                </label>
              ))}
            </div>
          ) : null}
        </div>

        {errors[input.id] && (
          <p className="text-[11px] text-red-500 font-semibold">This field is required</p>
        )}
      </div>
    );
  };

  const topicInputId = topicInput?.id || 'topic';
  const hasTopicAttachments = (attachedImages[topicInputId]?.length > 0) || (attachedFiles[topicInputId]?.length > 0);

  return (
    <div className="w-full">
      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        className="hidden" 
        accept=".pdf,.xlsx,.csv,.docx,.txt,image/*" 
      />

      {/* Main Centered Horizontal Form Card */}
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 md:p-6 shadow-sm hover:shadow-md transition-all space-y-4">
          
          {/* Top Row: Grade Level, Unit Length / Primary Selectors, & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/80">
            <div className="flex items-center gap-3 flex-wrap">
              {/* Board sits here rather than in each tool's own inputs: it applies to every tool
                  equally, and twelve copies of the same field would drift apart the first time
                  one of them was edited. */}
              <div className="flex items-center gap-2 min-w-40">
                <Label htmlFor="board" className="text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
                  Board:
                </Label>
                <CustomSelect
                  id="board"
                  value={board}
                  placeholder="Select Board..."
                  options={BOARD_OPTIONS}
                  onChange={setBoard}
                />
              </div>

              <div className="flex items-center gap-2 min-w-44">
                <Label htmlFor="glossaryLanguage" className="text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
                  Key terms:
                </Label>
                <CustomSelect
                  id="glossaryLanguage"
                  value={glossaryLanguage}
                  placeholder="English only"
                  options={GLOSSARY_OPTIONS}
                  onChange={setGlossaryLanguage}
                />
              </div>

              <div className="flex items-center gap-2 min-w-44">
                <Label htmlFor="imageSource" className="text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
                  Images:
                </Label>
                <CustomSelect
                  id="imageSource"
                  value={imageSource}
                  placeholder="Image source..."
                  options={IMAGE_SOURCE_SELECT}
                  onChange={setImageSource}
                />
              </div>

              {gradeInput && (
                <div className="flex items-center gap-2 min-w-44">
                  <Label htmlFor={gradeInput.id} className="text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
                    Grade:
                  </Label>
                  <CustomSelect
                    id={gradeInput.id}
                    value={watch(gradeInput.id)}
                    placeholder="Select Grade Level..."
                    options={gradeInput.options || []}
                    onChange={(val) => setValue(gradeInput.id, val, { shouldValidate: true })}
                    required={gradeInput.required}
                  />
                </div>
              )}

              {primarySelects.map((sel) => (
                <div key={sel.id} className="flex items-center gap-2 min-w-44">
                  <Label htmlFor={sel.id} className="text-xs font-bold text-slate-700 dark:text-slate-300 shrink-0">
                    {sel.label.replace(':', '').replace('*', '').trim()}:
                  </Label>
                  <CustomSelect
                    id={sel.id}
                    value={watch(sel.id)}
                    placeholder={sel.placeholder || `Select ${sel.label.replace(':', '').replace('*', '').trim()}...`}
                    options={sel.options || []}
                    onChange={(val) => setValue(sel.id, val, { shouldValidate: true })}
                    required={sel.required}
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {tool.exemplarInputs && (
                <button 
                  type="button"
                  onClick={handleShowExemplar}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl hover:bg-amber-100 transition-colors"
                  title="Auto-fill with sample lesson prompt"
                >
                  <CornerUpLeft className="w-3.5 h-3.5 text-amber-600" />
                  <span>Exemplar</span>
                </button>
              )}
            </div>
          </div>

          {/* Main Wide Topic Textarea */}
          {topicInput ? (
            <div className="relative border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50/50 dark:bg-slate-950/40 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-teal-500/30 focus-within:border-teal-500/50 transition-all overflow-hidden">
              <Textarea 
                id={topicInput.id}
                placeholder={topicInput.placeholder || "Describe topic, standards, or key learning milestones (e.g. Photosynthesis and cellular respiration with interactive lab experiments)..."}
                {...register(topicInput.id, { required: topicInput.required })}
                className="w-full min-h-[105px] bg-transparent border-none focus-visible:ring-0 resize-y p-3.5 text-slate-800 dark:text-slate-100 text-xs md:text-sm leading-relaxed placeholder:text-slate-400 placeholder:text-xs"
              />

              {/* Attachments Chips */}
              {hasTopicAttachments && (
                <div className="p-2.5 border-t border-slate-100 dark:border-slate-800 flex gap-2 flex-wrap bg-white/70 dark:bg-slate-900/70">
                  {attachedImages[topicInputId]?.map((img, idx) => (
                    <div key={`img-${idx}`} className="relative w-9 h-9 rounded-lg border border-teal-500 overflow-hidden group shadow-2xs bg-white">
                      <img src={`data:${img.mimeType};base64,${img.data}`} alt={img.name} className="w-full h-full object-cover" />
                      <button 
                        type="button" 
                        onClick={() => setAttachedImages(prev => ({
                          ...prev,
                          [topicInputId]: prev[topicInputId].filter((_, i) => i !== idx)
                        }))} 
                        className="absolute inset-0 bg-black/60 text-white text-[10px] font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  {attachedFiles[topicInputId]?.map((f, idx) => (
                    <div key={`file-${idx}`} className="h-7 px-2.5 rounded-lg border border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/60 flex items-center gap-1.5 shadow-2xs text-[11px]" title={f.name}>
                      <span className="font-semibold text-teal-800 dark:text-teal-300 truncate max-w-[140px]">{f.name}</span>
                      <button 
                        type="button" 
                        onClick={() => setAttachedFiles(prev => ({
                          ...prev,
                          [topicInputId]: prev[topicInputId].filter((_, i) => i !== idx)
                        }))} 
                        className="text-red-500 hover:text-red-700 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Bottom Card Controls: Attachment & Generate CTA */}
              <div className="border-t border-slate-100 dark:border-slate-800/80 p-2.5 px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-100/60 dark:bg-slate-900/60">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => triggerFileUpload(topicInputId)}
                    className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-xl shadow-2xs transition-colors"
                  >
                    <Paperclip className="w-3.5 h-3.5 text-teal-600" />
                    <span>Attach Curriculum / File</span>
                  </button>
                  <span className="text-[10px] text-slate-400 hidden sm:inline">Supports PDF, DOCX, XLSX, images</span>
                </div>

                <Button 
                  type="submit" 
                  disabled={isLoading}
                  className="bg-[var(--lf-primary)] hover:bg-teal-700 text-white px-5 py-2.5 rounded-xl font-bold text-xs md:text-sm shadow-sm transition-all duration-150 hover:shadow-md cursor-pointer flex items-center justify-center gap-2 shrink-0"
                >
                  {isLoading ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-spin text-teal-200" />
                      <span>Forging Material...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Generate {tool.name}</span>
                      <kbd className="hidden md:inline-block ml-1 text-[10px] font-mono bg-white/20 px-1.5 py-0.5 rounded text-white">
                        ⌘↵
                      </kbd>
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            /* Fallback for tools without standard topic input */
            <div className="space-y-3">
              {otherPrimaryInputs.map(renderSingleInput)}
              <Button 
                type="submit" 
                disabled={isLoading}
                className="w-full bg-[var(--lf-primary)] hover:bg-teal-700 text-white py-3.5 rounded-xl font-bold text-xs md:text-sm"
              >
                {isLoading ? 'Generating...' : `Generate ${tool.name}`}
              </Button>
            </div>
          )}

          {/* Other Primary Inputs (if any) */}
          {topicInput && otherPrimaryInputs.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {otherPrimaryInputs.map(renderSingleInput)}
            </div>
          )}


        </div>
      </form>
    </div>
  );
}
