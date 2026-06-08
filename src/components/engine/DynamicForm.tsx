"use client";

import { ToolConfig } from '@/types/engine';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useState, useRef } from 'react';
import { Paperclip, Upload, Cloud, Link as LinkIcon, Camera, ChevronDown } from 'lucide-react';

export default function DynamicForm({ tool, onSubmit, isLoading }: { tool: ToolConfig; onSubmit: (data: any) => void; isLoading: boolean }) {
  const { register, handleSubmit, setValue, getValues, formState: { errors } } = useForm();
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeInputForFile, setActiveInputForFile] = useState<string | null>(null);

  const triggerFileUpload = (inputId: string) => {
    setActiveInputForFile(inputId);
    fileInputRef.current?.click();
    setOpenMenuId(null);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeInputForFile) return;

    // For text-based files, we can read them. For PDFs/Excel, we just attach a reference for this UI demo.
    if (file.name.endsWith('.txt') || file.name.endsWith('.md') || file.name.endsWith('.csv')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        const currentValue = getValues(activeInputForFile) || '';
        setValue(activeInputForFile, currentValue + `\n\n--- Extracted from ${file.name} ---\n${content}`);
      };
      reader.readAsText(file);
    } else {
      // For PDF, DOCX, XLSX (Binary files)
      const currentValue = getValues(activeInputForFile) || '';
      setValue(activeInputForFile, currentValue + `\n\n[Attached Document: ${file.name}]`);
    }
    
    // reset input
    if (fileInputRef.current) fileInputRef.current.value = '';
    setOpenMenuId(null);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".pdf,.xlsx,.csv,.docx,.txt" />
      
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
                            <Upload className="w-4 h-4 text-slate-500 dark:text-slate-400" /> Upload File (.pdf, .xlsx, .docx)
                          </button>
                          <button type="button" onClick={() => {
                            const url = prompt('Enter Google Drive URL to attach:');
                            if (url) {
                              setValue(input.id, (getValues(input.id) || '') + `\n\n[Google Drive Attachment: ${url}]`);
                              setOpenMenuId(null);
                            }
                          }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors cursor-pointer">
                            <Cloud className="w-4 h-4 text-blue-500" /> Attach Google Drive
                          </button>
                          <button type="button" onClick={() => {
                            const url = prompt('Enter OneDrive URL to attach:');
                            if (url) {
                              setValue(input.id, (getValues(input.id) || '') + `\n\n[OneDrive Attachment: ${url}]`);
                              setOpenMenuId(null);
                            }
                          }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors cursor-pointer">
                            <Cloud className="w-4 h-4 text-indigo-500" /> Attach OneDrive
                          </button>
                          <button type="button" onClick={() => {
                            const url = prompt('Enter Website URL for the AI to analyze:');
                            if (url) {
                              setValue(input.id, (getValues(input.id) || '') + `\n\n[Website Reference: ${url}]`);
                              setOpenMenuId(null);
                            }
                          }} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors cursor-pointer">
                            <LinkIcon className="w-4 h-4 text-green-500" /> Attach Website URL
                          </button>
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-500 font-medium pr-2 uppercase tracking-wide">AI Context Limit: 0/75,000</span>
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
              ) : input.type === 'file' ? (
                <Input 
                  id={input.id}
                  type="file"
                  {...register(input.id, { required: input.required })}
                  className="w-full skeu-input cursor-pointer py-1.5"
                />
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
        className="w-full skeu-button py-6 rounded-xl font-bold text-lg"
      >
        {isLoading ? 'Forging Content...' : 'Generate Content'}
      </Button>
    </form>
  );
}
