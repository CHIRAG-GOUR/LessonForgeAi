"use client";

import { ToolConfig, ToolInput } from '@/types/engine';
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
  SlidersHorizontal,
  FileText,
  X,
  UploadCloud,
  CheckCircle2
} from 'lucide-react';
import { apiFetch } from '@/lib/api-client';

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
  const [showAdvanced, setShowAdvanced] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeInputForFile, setActiveInputForFile] = useState<string | null>(null);
  const [attachedImages, setAttachedImages] = useState<Record<string, {data: string, mimeType: string, name: string}[]>>({});
  const [attachedFiles, setAttachedFiles] = useState<Record<string, {name: string, text: string}[]>>({});
  const [isExtracting, setIsExtracting] = useState(false);

  // Group inputs into Essential vs Advanced
  const { essentialInputs, advancedInputs } = useMemo(() => {
    const essential: ToolInput[] = [];
    const advanced: ToolInput[] = [];

    tool.inputs.forEach((input, index) => {
      // First 2 inputs or any required input is essential
      if (input.required || index < 2 || input.id === 'topic' || input.id === 'grade' || input.id === 'gradeLevel') {
        essential.push(input);
      } else {
        advanced.push(input);
      }
    });

    return { essentialInputs: essential, advancedInputs: advanced };
  }, [tool.inputs]);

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
      setShowAdvanced(true);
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

    onSubmit({ ...modifiedData, inlineImages: allImages });
  };

  const renderInputField = (input: ToolInput) => {
    const hasAttachments = (attachedImages[input.id]?.length > 0) || (attachedFiles[input.id]?.length > 0);

    return (
      <div key={input.id} className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor={input.id} className="font-bold text-xs text-slate-800 dark:text-slate-200 flex items-center gap-1">
            <span>{input.label}</span>
            {input.required && <span className="text-teal-600 font-bold">*</span>}
          </Label>
        </div>
        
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
                className="w-full min-h-[95px] bg-transparent border-none focus-visible:ring-0 resize-y p-3 text-slate-800 dark:text-slate-100 text-xs leading-relaxed placeholder:text-slate-400 placeholder:text-[11px]"
              />
              
              {/* File Attachment Chips */}
              {hasAttachments && (
                <div className="p-2 border-t border-slate-100 dark:border-slate-800/80 flex gap-2 flex-wrap bg-white/60 dark:bg-slate-950/40">
                  {attachedImages[input.id]?.map((img, idx) => (
                    <div key={`img-${idx}`} className="relative w-9 h-9 rounded-lg border border-teal-500 overflow-hidden group shadow-2xs bg-white">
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
                    <div key={`file-${idx}`} className="h-7 px-2 rounded-lg border border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/60 flex items-center gap-1.5 shadow-2xs text-[11px]" title={f.name}>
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

              {/* Attach action bar */}
              <div className="border-t border-slate-100 dark:border-slate-800/80 p-1.5 px-3 flex items-center justify-between bg-slate-100/50 dark:bg-slate-900/50">
                <span className="text-[10px] text-slate-400">PDF, docs, images</span>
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
            <select 
              id={input.id}
              {...register(input.id, { required: input.required })}
              className="flex h-9 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/30 shadow-2xs"
            >
              <option value="">Select an option...</option>
              {input.options?.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          ) : input.type === 'multiselect' ? (
            <div className="grid grid-cols-1 gap-1 bg-slate-50/70 dark:bg-slate-900/50 p-2 rounded-xl border border-slate-200 dark:border-slate-800 max-h-48 overflow-y-auto custom-scrollbar">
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

        {input.description && (
          <p className="text-[10px] text-slate-400 dark:text-slate-500">{input.description}</p>
        )}
        {errors[input.id] && (
          <p className="text-[11px] text-red-500 font-semibold">This field is required</p>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        className="hidden" 
        accept=".pdf,.xlsx,.csv,.docx,.txt,image/*" 
      />

      {/* Exemplar Alert Banner */}
      {showingExemplar && (
        <div className="bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800/60 rounded-xl p-2.5 flex items-center justify-between text-teal-800 dark:text-teal-300 text-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-teal-600 shrink-0" />
            <span className="font-semibold text-[11px]">Exemplar values loaded & submitted</span>
          </div>
          <button onClick={() => setShowingExemplar(false)}><X className="w-3.5 h-3.5" /></button>
        </div>
      )}

      {/* Main Form */}
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        
        {/* Essential Primary Inputs */}
        <div className="space-y-3.5">
          {essentialInputs.map(renderInputField)}
        </div>

        {/* Advanced Options Accordion */}
        {advancedInputs.length > 0 && (
          <div className="border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden bg-slate-50/40 dark:bg-slate-900/30">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100/50 dark:hover:bg-slate-800/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-teal-600" />
                <span>Pedagogical Options & Customizations</span>
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  {advancedInputs.length}
                </span>
              </div>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${showAdvanced ? 'rotate-180' : ''}`} />
            </button>

            {showAdvanced && (
              <div className="p-3.5 pt-1 space-y-3.5 border-t border-slate-200/80 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 animate-in fade-in duration-150">
                {advancedInputs.map(renderInputField)}
              </div>
            )}
          </div>
        )}

        {/* Action Button */}
        <div className="pt-2">
          <Button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-[var(--lf-primary)] hover:bg-teal-700 text-white py-4.5 rounded-xl font-bold text-xs md:text-sm shadow-sm transition-all duration-150 hover:shadow-md cursor-pointer flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin text-teal-200" />
                <span>Forging Educational Material...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate {tool.name}</span>
                <kbd className="hidden sm:inline-block ml-1 text-[10px] font-mono bg-white/20 px-1.5 py-0.5 rounded text-white">
                  ⌘↵
                </kbd>
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
