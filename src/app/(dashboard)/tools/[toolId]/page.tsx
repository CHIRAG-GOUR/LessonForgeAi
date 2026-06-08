"use client";

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { getToolConfig } from '@/config/tools';
import { ToolConfig } from '@/types/engine';
import DynamicForm from '@/components/engine/DynamicForm';
import OutputRenderer from '@/components/engine/OutputRenderer';
import { notFound } from 'next/navigation';
import { use } from 'react';
import { useAuth } from '@/lib/firebase/AuthContext';
import { saveGeneration, getGeneration } from '@/lib/firebase/firestore';

export default function ToolPage({ params }: { params: Promise<{ toolId: string }> }) {
  const { toolId } = use(params);
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [tool, setTool] = useState<ToolConfig | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [output, setOutput] = useState<any>(null);

  // Load tool config
  useEffect(() => {
    const config = getToolConfig(toolId);
    if (!config) {
      notFound();
    }
    setTool(config);
    setOutput(null);
  }, [toolId]);

  // Load from history if historyId is present
  useEffect(() => {
    const historyId = searchParams.get('historyId');
    if (historyId) {
      getGeneration(historyId).then((doc) => {
        if (doc) setOutput(doc.output);
      });
    }
  }, [searchParams]);

  if (!tool) return null;

  const handleSubmit = async (data: any) => {
    setIsLoading(true);
    setOutput(null);
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId: tool.id,
          inputs: data
        })
      });
      
      const result = await response.json();
      
      if (!response.ok) throw new Error(result.error);
      
      setOutput(result.output);

      // Save to Firestore if user is authenticated
      if (user) {
        await saveGeneration({
          userId: user.uid,
          toolId: tool.id,
          toolName: tool.name,
          inputs: data,
          output: result.output,
          status: 'completed',
        });
      }
    } catch (error) {
      console.error(error);
      // Save failed generation too
      if (user) {
        await saveGeneration({
          userId: user.uid,
          toolId: tool.id,
          toolName: tool.name,
          inputs: data,
          output: null,
          status: 'failed',
        });
      }
      alert('Generation failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-full">
      {/* Left Pane - Form */}
      <div className="w-full md:w-2/5 border-r border-slate-200 dark:border-slate-800 skeu-panel p-6 overflow-y-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white drop-shadow-sm">{tool.name}</h1>
          <p className="text-slate-500 mt-2 font-medium">{tool.description}</p>
        </div>
        
        <DynamicForm 
          tool={tool} 
          onSubmit={handleSubmit} 
          isLoading={isLoading} 
        />
      </div>

      {/* Right Pane - Output */}
      <div className="w-full md:w-3/5 bg-transparent p-6 overflow-y-auto relative">
        {isLoading ? (
          <div className="h-full flex items-center justify-center">
            <div className="animate-pulse flex flex-col items-center">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin drop-shadow-md"></div>
              <p className="mt-4 text-slate-600 font-bold tracking-wide uppercase text-sm">Forging your content...</p>
            </div>
          </div>
        ) : (
          <OutputRenderer data={output} />
        )}
      </div>
    </div>
  );
}
