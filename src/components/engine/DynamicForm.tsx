"use client";

import { ToolConfig } from '@/types/engine';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useState, useRef, useEffect } from 'react';
import { Paperclip, Upload, Cloud, Link as LinkIcon, Camera, ChevronDown, Sparkles, CornerUpLeft } from 'lucide-react';

export default function DynamicForm({ tool, onSubmit, isLoading, userProfile }: { tool: ToolConfig; onSubmit: (data: any) => void; isLoading: boolean; userProfile?: any }) {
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
      // Auto-submit after setting values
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
      
      const res = await fetch('/api/extract-text', {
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
    } catch (error) {
      console.error(error);
      alert('Error extracting file content.');
    } finally {
      setIsExtracting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setOpenMenuId(null);
    }
  };

  const handleUrlAttach = async (type: 'Website' | 'Google Drive' | 'OneDrive', inputId: string) => {
    const url = prompt(`Enter ${type} URL to attach/analyze:`);
    if (!url) return;
    
    setIsExtracting(true);
    try {
      const formData = new FormData();
      formData.append('url', url);
      
      const res = await fetch('/api/extract-text', {
        method: 'POST',
        body: formData,
      });
      
      const data = await res.json();
      if (data.text !== undefined) {
        setAttachedFiles(prev => ({
          ...prev,
          [inputId]: [...(prev[inputId] || []), { name: type, text: data.text }]
        }));
      } else {
        alert(data.error || `Failed to extract text from ${type}. Note: Private links might not be accessible.`);
        setAttachedFiles(prev => ({
          ...prev,
          [inputId]: [...(prev[inputId] || []), { name: type, text: `[Attached link: ${url}]` }]
        }));
      }
    } catch (error) {
      console.error(error);
      alert(`Error extracting content from ${type}.`);
    } finally {
      setIsExtracting(false);
      setOpenMenuId(null);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="mb-6 flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">{tool.name}</h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm">{tool.description}</p>
        </div>
        {tool.exemplarInputs && (
          <button 
            type="button"
            onClick={handleShowExemplar}
            className="text-[13px] text-indigo-500 hover:text-indigo-700 dark:text-indigo-400 font-medium flex items-center shrink-0 mt-1 transition-colors"
          >
            <CornerUpLeft className="w-4 h-4 mr-1.5" /> Show exemplar
          </button>
        )}
      </div>

      {showingExemplar && (
        <div className="mb-6 bg-purple-50 dark:bg-purple-900/20 border-l-4 border-purple-500 rounded-r-lg p-4 flex gap-3">
          <Sparkles className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-purple-900 dark:text-purple-300">Exemplar is ready!</h4>
            <p className="text-sm text-purple-700 dark:text-purple-400 mt-1">We've filled in example inputs and generated an example output.</p>
            <p className="text-xs text-purple-600 dark:text-purple-500 mt-2 font-medium">Scroll to view output &rarr;</p>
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
      })} className="space-y-6">
        <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".pdf,.xlsx,.csv,.docx,.txt,image/*" />
        
        <div className="space-y-5">
        {tool.inputs.map((input) => (
          <div key={input.id} className="space-y-2">
            <Label htmlFor={input.id} className="font-medium text-sm text-slate-700 dark:text-slate-200">
              {input.label} {input.required && <span className="text-red-500">*</span>}
            </Label>
            
            <div className="relative">
              {input.type === 'text' || input.type === 'number' ? (
                <Input 
                  id={input.id}
                  type={input.type}
                  placeholder={input.placeholder}
                  {...register(input.id, { required: input.required })}
                  className="w-full skeu-input text-slate-800 dark:text-slate-200"
                />
              ) : input.type === 'textarea' ? (
                <div className="relative border border-slate-200 dark:border-slate-800 rounded-lg skeu-input focus-within:ring-2 focus-within:ring-blue-500/50 transition-all">
                  <Textarea 
                    id={input.id}
                    placeholder={input.placeholder}
                    {...register(input.id, { required: input.required })}
                    className="w-full min-h-[120px] bg-transparent border-none focus-visible:ring-0 resize-y p-3 pb-12 text-slate-800 dark:text-slate-200"
                  />
                  
                  {/* MagicSchool-style Add File Menu attached to textarea */}
                  {((attachedImages[input.id]?.length > 0) || (attachedFiles[input.id]?.length > 0)) && (
                    <div className="absolute bottom-12 left-2 right-2 flex gap-2 flex-wrap z-10">
                      {attachedImages[input.id]?.map((img, idx) => (
                        <div key={`img-${idx}`} className="relative w-10 h-10 rounded border-2 border-indigo-400 overflow-hidden group shadow-sm bg-white">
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
                        <div key={`file-${idx}`} className="relative h-10 px-3 rounded border-2 border-green-400 flex items-center group shadow-sm bg-white/90" title={f.name}>
                           <span className="text-xs font-semibold text-slate-700 truncate max-w-[120px]">{f.name}</span>
                           <button type="button" onClick={() => setAttachedFiles(prev => ({
                            ...prev,
                            [input.id]: prev[input.id].filter((_, i) => i !== idx)
                          }))} className="absolute inset-0 bg-black/60 text-white text-[10px] font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="absolute bottom-0 left-0 right-0 bg-slate-50 dark:bg-slate-950 border-t border-slate-300 dark:border-slate-700 p-2 flex items-center justify-between rounded-b-lg shadow-sm z-20">
                    <div className="relative">
                      <button 
                        type="button" 
                        onClick={() => setOpenMenuId(openMenuId === input.id ? null : input.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-md transition-colors bg-blue-50 dark:bg-blue-900/30"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        Add File / Link <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      
                      {openMenuId === input.id && (
                        <div className="absolute bottom-full left-0 mb-2 w-60 bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-600 rounded-lg shadow-[0_10px_30px_-5px_rgba(0,0,0,0.3)] z-50 py-1.5 backdrop-filter-none opacity-100 transform origin-bottom">
                          <button type="button" onClick={() => triggerFileUpload(input.id)} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors cursor-pointer">
                            <Camera className="w-4 h-4 text-slate-500 dark:text-slate-400" /> Upload File or Image
                          </button>
                          <button type="button" onClick={() => handleUrlAttach('Google Drive', input.id)} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors cursor-pointer">
                            <Cloud className="w-4 h-4 text-blue-500" /> Attach Google Drive
                          </button>
                          <button type="button" onClick={() => handleUrlAttach('OneDrive', input.id)} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors cursor-pointer">
                            <Cloud className="w-4 h-4 text-indigo-500" /> Attach OneDrive
                          </button>
                          <button type="button" onClick={() => handleUrlAttach('Website', input.id)} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors cursor-pointer">
                            <LinkIcon className="w-4 h-4 text-green-500" /> Attach Website URL
                          </button>
                        </div>
                      )}
                    </div>
                    {isExtracting && <span className="text-xs text-blue-600 font-medium animate-pulse">Extracting text...</span>}
                    <span className="text-[10px] text-slate-500 font-medium pr-2 uppercase tracking-wide">Context Limit: {String(watch(input.id) || '').length.toLocaleString()}/75,000</span>
                  </div>
                </div>
              ) : input.type === 'select' ? (
                <select 
                  id={input.id}
                  {...register(input.id, { required: input.required })}
                  className="flex h-10 w-full rounded-md skeu-input px-3 py-2 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <option value="">Select...</option>
                  {input.options?.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              ) : input.type === 'multiselect' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  {input.options?.map(opt => (
                    <label key={opt.value} className="flex items-center space-x-3 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 p-2 rounded-md transition-colors">
                      <input 
                        type="checkbox" 
                        value={opt.value}
                        {...register(input.id, { required: input.required })}
                        className="w-4 h-4 rounded border-slate-300 text-[#1877F2] focus:ring-[#1877F2] dark:border-slate-600 dark:bg-slate-700"
                      />
                      <span>{opt.label}</span>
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
                        const res = await fetch('/api/extract-text', { method: 'POST', body: formData });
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
                    className="w-full skeu-input cursor-pointer py-1.5"
                  />
                  {attachedFiles[input.id]?.map((f, idx) => (
                    <div key={`file-input-${idx}`} className="flex items-center justify-between p-2 rounded-lg bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 text-xs text-green-800 dark:text-green-300">
                      <span className="font-semibold truncate">✓ Attached: {f.name}</span>
                      <button type="button" onClick={() => setAttachedFiles(prev => ({
                        ...prev,
                        [input.id]: prev[input.id].filter((_, i) => i !== idx)
                      }))} className="text-red-500 font-bold hover:text-red-700 ml-2">✕</button>
                    </div>
                  ))}
                  {isExtracting && <p className="text-xs text-blue-600 font-medium animate-pulse">Extracting file text...</p>}
                </div>
              ) : null}
            </div>

            {input.description && (
              <p className="text-xs text-slate-500 dark:text-slate-400">{input.description}</p>
            )}
            {errors[input.id] && (
              <p className="text-xs text-red-500">This field is required</p>
            )}
          </div>
        ))}
      </div>

      <Button 
        type="submit" 
        disabled={isLoading}
        className="w-full bg-[#1877F2] hover:bg-[#166FE5] text-white py-6 rounded-xl font-bold text-lg shadow-md border-none transition-colors"
      >
        {isLoading ? (
          <span className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 animate-pulse" /> Generating...
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" /> Generate
          </span>
        )}
      </Button>
    </form>
  </div>
  );
}
