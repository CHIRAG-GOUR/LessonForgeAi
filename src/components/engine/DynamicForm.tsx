"use client";

import { ToolConfig } from '@/types/engine';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useState, useRef, useEffect } from 'react';
import {
  Paperclip,
  Sparkles,
  CornerUpLeft
} from 'lucide-react';
import { apiFetch } from '@/lib/api-client';

export default function DynamicForm({ tool, onSubmit, isLoading, userProfile }: { tool: ToolConfig; onSubmit: (data: Record<string, unknown>) => void; isLoading: boolean; userProfile?: Record<string, unknown> | null }) {
  const { register, handleSubmit, setValue, getValues, watch, formState: { errors }, reset } = useForm();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [showingExemplar, setShowingExemplar] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeInputForFile, setActiveInputForFile] = useState<string | null>(null);
  const [attachedImages, setAttachedImages] = useState<Record<string, {data: string, mimeType: string, name: string}[]>>({});
  const [attachedFiles, setAttachedFiles] = useState<Record<string, {name: string, text: string}[]>>({});

  // Reset form when tool changes or userProfile loads
  useEffect(() => {
    reset();
    // Mount-time sync of external state (storage / auth / props) — the effect runs once and settles.
    // eslint-disable-next-line react-hooks/set-state-in-effect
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

  const handleShowExemplar = () => {
    if (tool.exemplarInputs) {
      Object.entries(tool.exemplarInputs).forEach(([key, value]) => {
        setValue(key, value);
      });
      setShowingExemplar(true);
      setTimeout(() => {
        handleSubmit(onSubmit)();
      }, 100);
    }
  };

  const triggerFileUpload = (inputId: string) => {
    setActiveInputForFile(inputId);
    fileInputRef.current?.click();
    setOpenMenuId(null);
  };

  const [isExtracting, setIsExtracting] = useState(false);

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
        setOpenMenuId(null);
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
      setOpenMenuId(null);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="mb-5 flex justify-between items-start">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">{tool.name}</h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">{tool.description}</p>
        </div>
        {tool.exemplarInputs && (
          <button 
            type="button"
            onClick={handleShowExemplar}
            className="text-xs text-teal-600 hover:text-teal-700 dark:text-teal-400 font-semibold flex items-center shrink-0 mt-0.5 transition-colors bg-teal-50 dark:bg-teal-900/30 px-2.5 py-1 rounded-md"
          >
            <CornerUpLeft className="w-3.5 h-3.5 mr-1" /> Show exemplar
          </button>
        )}
      </div>

      {showingExemplar && (
        <div className="mb-5 bg-amber-50 dark:bg-amber-900/20 border-l-4 border-amber-500 rounded-r-lg p-3 flex gap-2.5">
          <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-xs font-bold text-amber-900 dark:text-amber-300">Exemplar Loaded!</h4>
            <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">Example inputs filled & submitted automatically.</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit((data) => {
        const allImages = Object.values(attachedImages).flat();
        
        // Append attached file texts to their respective inputs behind the scenes
        const modifiedData = { ...data };
        Object.entries(attachedFiles).forEach(([inputId, files]) => {
          if (files.length > 0) {
            let combinedText = modifiedData[inputId] || '';
            files.forEach(f => {
               combinedText += `\n\n--- Content from attached file/link: ${f.name} ---\n${f.text}`;
            });
            modifiedData[inputId] = combinedText;
          }
        });

        onSubmit({ ...modifiedData, inlineImages: allImages });
      })} className="space-y-5">
        <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".pdf,.xlsx,.csv,.docx,.txt,image/*" />
        
        <div className="space-y-4">
        {tool.inputs.map((input) => (
          <div key={input.id} className="space-y-1.5">
            <Label htmlFor={input.id} className="font-semibold text-xs text-slate-700 dark:text-slate-300">
              {input.label} {input.required && <span className="text-red-500">*</span>}
            </Label>
            
            <div className="relative">
              {input.type === 'text' || input.type === 'number' ? (
                <Input 
                  id={input.id}
                  type={input.type}
                  placeholder={input.placeholder}
                  {...register(input.id, { required: input.required })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-teal-500/40 text-sm"
                />
              ) : input.type === 'textarea' ? (
                <div className="relative border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 focus-within:ring-2 focus-within:ring-teal-500/40 transition-all overflow-hidden shadow-xs">
                  <Textarea 
                    id={input.id}
                    placeholder={input.placeholder}
                    {...register(input.id, { required: input.required })}
                    className="w-full min-h-[110px] bg-transparent border-none focus-visible:ring-0 resize-y p-3 pb-12 text-slate-800 dark:text-slate-200 text-sm leading-relaxed"
                  />
                  
                  {/* File Previews */}
                  {((attachedImages[input.id]?.length > 0) || (attachedFiles[input.id]?.length > 0)) && (
                    <div className="absolute bottom-12 left-2 right-2 flex gap-2 flex-wrap z-10">
                      {attachedImages[input.id]?.map((img, idx) => (
                        <div key={`img-${idx}`} className="relative w-10 h-10 rounded-lg border-2 border-teal-500 overflow-hidden group shadow-sm bg-white">
                          <img src={`data:${img.mimeType};base64,${img.data}`} alt={img.name} className="w-full h-full object-cover" />
                          <button type="button" onClick={() => setAttachedImages(prev => ({
                            ...prev,
                            [input.id]: prev[input.id].filter((_, i) => i !== idx)
                          }))} className="absolute inset-0 bg-black/60 text-white text-[10px] font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            ✕
                          </button>
                        </div>
                      ))}
                      {attachedFiles[input.id]?.map((f, idx) => (
                        <div key={`file-${idx}`} className="relative h-9 px-2.5 rounded-lg border border-teal-400 bg-teal-50 dark:bg-teal-950/60 flex items-center group shadow-xs" title={f.name}>
                           <span className="text-xs font-semibold text-teal-800 dark:text-teal-300 truncate max-w-[120px]">{f.name}</span>
                           <button type="button" onClick={() => setAttachedFiles(prev => ({
                            ...prev,
                            [input.id]: prev[input.id].filter((_, i) => i !== idx)
                          }))} className="text-red-500 font-bold hover:text-red-700 ml-1.5 text-xs">✕</button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="absolute bottom-0 left-0 right-0 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-1.5 px-2.5 flex items-center justify-between z-20">
                    <span className="text-[11px] text-slate-400">Attach source material</span>
                    <button
                      type="button"
                      onClick={() => triggerFileUpload(input.id)}
                      className="text-xs text-slate-600 dark:text-slate-300 hover:text-teal-600 flex items-center gap-1 font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2 py-0.5 rounded-md"
                    >
                      <Paperclip className="w-3 h-3" /> Upload File
                    </button>
                  </div>
                </div>
              ) : input.type === 'select' ? (
                <select 
                  id={input.id}
                  {...register(input.id, { required: input.required })}
                  className="flex h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500/40"
                >
                  <option value="">Select...</option>
                  {input.options?.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              ) : input.type === 'multiselect' ? (
                <div className="grid grid-cols-1 gap-2 mt-1 bg-slate-50/70 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-200 dark:border-slate-800 max-h-56 overflow-y-auto">
                  {input.options?.map(opt => (
                    <label key={opt.value} className="flex items-center space-x-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer hover:bg-white dark:hover:bg-slate-800 p-2 rounded-lg transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-700">
                      <input 
                        type="checkbox" 
                        value={opt.value}
                        {...register(input.id, { required: input.required })}
                        className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 dark:border-slate-600 dark:bg-slate-700 accent-teal-600"
                      />
                      <span className="leading-snug">{opt.label}</span>
                    </label>
                  ))}
                </div>
              ) : input.type === 'file' ? (
                <div className="space-y-2">
                  <Input 
                    id={input.id}
                    type="file"
                    accept=".pdf,.xlsx,.csv,.docx,.txt,image/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setIsExtracting(true);
                      try {
                        const formData = new FormData();
                        formData.append('file', file);
                        const res = await apiFetch('/api/extract-text', { method: 'POST', body: formData });
                        const data = await res.json();
                        if (data.text !== undefined) {
                          setAttachedFiles(prev => ({
                            ...prev,
                            [input.id]: [...(prev[input.id] || []), { name: file.name, text: data.text }]
                          }));
                        } else {
                          alert(data.error || 'Failed to extract text from file.');
                        }
                      } catch (err) {
                        console.error(err);
                        alert('Error processing file.');
                      } finally {
                        setIsExtracting(false);
                      }
                    }}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer py-1.5 text-sm"
                  />
                  {attachedFiles[input.id]?.map((f, idx) => (
                    <div key={`file-input-${idx}`} className="flex items-center justify-between p-2 rounded-lg bg-teal-50 dark:bg-teal-900/30 border border-teal-200 dark:border-teal-800 text-xs text-teal-800 dark:text-teal-300">
                      <span className="font-semibold truncate">✓ Attached: {f.name}</span>
                      <button type="button" onClick={() => setAttachedFiles(prev => ({
                        ...prev,
                        [input.id]: prev[input.id].filter((_, i) => i !== idx)
                      }))} className="text-red-500 font-bold hover:text-red-700 ml-2">✕</button>
                    </div>
                  ))}
                  {isExtracting && <p className="text-xs text-teal-600 font-medium animate-pulse">Extracting file text...</p>}
                </div>
              ) : null}
            </div>

            {input.description && (
              <p className="text-[11px] text-slate-400 dark:text-slate-500">{input.description}</p>
            )}
            {errors[input.id] && (
              <p className="text-xs text-red-500 font-medium">This field is required</p>
            )}
          </div>
        ))}
      </div>

      <Button 
        type="submit" 
        disabled={isLoading}
        className="w-full bg-[var(--lf-primary)] hover:bg-teal-700 text-white py-5 rounded-xl font-bold text-base shadow-sm border-none transition-all duration-200 hover:shadow-md cursor-pointer"
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 animate-pulse" /> Generating...
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> Generate Material
          </span>
        )}
      </Button>
    </form>
  </div>
  );
}
