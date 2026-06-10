"use client";

import { useEffect, useState, use } from 'react';
import { useSearchParams, notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Send } from 'lucide-react';
import { getToolConfig } from '@/config/tools';
import { ToolConfig } from '@/types/engine';
import DynamicForm from '@/components/engine/DynamicForm';
import OutputRenderer from '@/components/engine/OutputRenderer';
import { useAuth } from '@/lib/firebase/AuthContext';
import { saveGeneration, getGeneration } from '@/lib/firebase/firestore';
import { db } from '@/lib/firebase/config';
import { doc, getDoc } from 'firebase/firestore';

export default function ToolPage({ params }: { params: Promise<{ toolId: string }> }) {
  const { toolId } = use(params);
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const [tool, setTool] = useState<ToolConfig | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [output, setOutput] = useState<any>(null);
  const [lastInputs, setLastInputs] = useState<any>(null);
  const [refinementPrompt, setRefinementPrompt] = useState("");
  const [isRefining, setIsRefining] = useState(false);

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
    setLastInputs(data);
    try {
      let preContext = "";
      let teacherName = "";
      let classesTaught = "";
      if (user?.uid === 'hardcoded-admin') {
        const data = JSON.parse(localStorage.getItem('mock_admin_settings') || '{}');
        preContext = data.preContext || "";
        teacherName = data.teacherName || "";
        classesTaught = data.classesTaught || "";
      } else if (user?.uid) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            preContext = data.preContext || "";
            teacherName = data.teacherName || "";
            classesTaught = data.classesTaught || "";
          }
        } catch (e) {
          console.error("Failed to fetch context", e);
        }
      }

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId: tool.id,
          inputs: data,
          preContext,
          teacherName,
          classesTaught
        })
      });
      
      const result = await response.json();
      
      if (!response.ok) throw new Error(result.error);
      
      setOutput(result.output);

      // Save to Firestore if user is authenticated and not mock admin
      if (user && user.uid !== 'hardcoded-admin') {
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

  const handleRefine = async () => {
    if (!refinementPrompt.trim() || !output) return;
    
    setIsRefining(true);
    try {
      let preContext = "";
      let teacherName = "";
      let classesTaught = "";
      if (user?.uid === 'hardcoded-admin') {
        const data = JSON.parse(localStorage.getItem('mock_admin_settings') || '{}');
        preContext = data.preContext || "";
        teacherName = data.teacherName || "";
        classesTaught = data.classesTaught || "";
      } else if (user?.uid) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            preContext = data.preContext || "";
            teacherName = data.teacherName || "";
            classesTaught = data.classesTaught || "";
          }
        } catch (e) {
          console.error("Failed to fetch context", e);
        }
      }

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId: tool.id,
          inputs: lastInputs,
          previousOutput: output,
          refinementPrompt: refinementPrompt,
          preContext,
          teacherName,
          classesTaught
        })
      });
      
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      
      setOutput(result.output);
      setRefinementPrompt(""); // Clear the input after success
      
      if (user && user.uid !== 'hardcoded-admin') {
        await saveGeneration({
          userId: user.uid,
          toolId: tool.id,
          toolName: tool.name,
          inputs: lastInputs,
          output: result.output,
          status: 'completed',
        });
      }
    } catch (error) {
      console.error(error);
      alert('Refinement failed. Please try again.');
    } finally {
      setIsRefining(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-full">
      {/* Left Pane - Form */}
      <div className="w-full md:w-2/5 border-r border-slate-200 dark:border-slate-800 skeu-panel p-6 overflow-y-auto">
        
        <Link href="/dashboard" className="inline-flex items-center text-sm font-semibold text-slate-500 hover:text-indigo-600 transition-colors mb-6">
          <ChevronLeft className="w-4 h-4 mr-1" /> Back to Dashboard
        </Link>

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
        {isLoading || isRefining ? (
          <div className="h-full flex items-center justify-center">
            <div className="animate-pulse flex flex-col items-center">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin drop-shadow-md"></div>
              <p className="mt-4 text-slate-600 font-bold tracking-wide uppercase text-sm">
                {isRefining ? 'Refining your content...' : 'Forging your content...'}
              </p>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col">
            <div className="flex-1 overflow-y-auto">
              <OutputRenderer data={output} />
            </div>
            
            {/* Refinement Area */}
            {output && (
              <div className="mt-4 border-t border-slate-200 dark:border-slate-800 pt-4 px-4 pb-4 bg-white dark:bg-slate-900 shadow-sm rounded-xl">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Edit or Refine</p>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={refinementPrompt}
                    onChange={(e) => setRefinementPrompt(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleRefine(); }}
                    placeholder="e.g. Add 3 more multiple choice questions, make it simpler..."
                    className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                  <button 
                    onClick={handleRefine}
                    disabled={isRefining || !refinementPrompt.trim()}
                    className="bg-indigo-600 text-white rounded-lg px-4 py-2 flex items-center justify-center hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
