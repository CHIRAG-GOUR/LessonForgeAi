"use client";

import { useEffect, useState, use } from 'react';
import { useSearchParams, notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Send } from 'lucide-react';
import { getToolConfig } from '@/config/tools';
import { ToolConfig } from '@/types/engine';
import DynamicForm from '@/components/engine/DynamicForm';
import OutputRenderer from '@/components/engine/OutputRenderer';
import PresentationRenderer from '@/components/engine/PresentationRenderer';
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
  const [generationId, setGenerationId] = useState<string | null>(null);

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
        if (doc) {
           setOutput(doc.output);
           setGenerationId(doc.id || historyId);
        }
      });
    }
  }, [searchParams]);

  if (!tool) return null;

  const isPresentationTool = tool.id === 'presentation-generator';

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

      // Route presentation-generator to premium API
      const apiUrl = isPresentationTool ? '/api/generate-presentation' : '/api/generate';
      const apiBody = isPresentationTool
        ? { topic: data.topic, gradeLevel: data.gradeLevel, numberOfSlides: data.numberOfSlides, presentationStyle: data.presentationStyle, designMood: data.designMood, presentationDepth: data.presentationDepth, additionalCriteria: data.additionalCriteria }
        : { toolId: tool.id, inputs: data, preContext, teacherName, classesTaught };

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiBody)
      });
      
      if (!response.ok) {
        // If it's a 504 Gateway Timeout or an HTML error page from Vercel
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const errorResult = await response.json();
          throw new Error(errorResult.error || 'Generation failed');
        } else {
          throw new Error(`Server timeout or error: ${response.statusText}. Please try simplifying your prompt or reducing slide count.`);
        }
      }
      
      const result = await response.json();
      
      setOutput(result.output);

      // Save to Firestore if user is authenticated and not mock admin
      if (user && user.uid !== 'hardcoded-admin') {
        try {
          const genId = await saveGeneration({
            userId: user.uid,
            toolId: tool.id,
            toolName: tool.name,
            inputs: data,
            output: result.output,
            status: 'completed',
          });
          setGenerationId(genId);
          // Also save to localStorage as a cache/backup
          localStorage.setItem(`latest_gen_${tool.id}`, JSON.stringify({ id: genId, output: result.output }));
        } catch (e) {
          console.error("Failed to save generation to history:", e);
        }
      } else {
         // Save to localStorage for unauthenticated / mock admins too
         localStorage.setItem(`latest_gen_${tool.id}`, JSON.stringify({ output: result.output }));
      }
    } catch (error) {
      console.error(error);
      // Save failed generation too
      if (user && user.uid !== 'hardcoded-admin') {
        try {
          await saveGeneration({
            userId: user.uid,
            toolId: tool.id,
            toolName: tool.name,
            inputs: data,
            output: null,
            status: 'failed'
          });
        } catch (e) {
          console.error("Failed to save failed generation to history:", e);
        }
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
      
      if (!response.ok) {
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const errorResult = await response.json();
          throw new Error(errorResult.error || 'Refinement failed');
        } else {
          throw new Error(`Server timeout or error: ${response.statusText}`);
        }
      }
      
      const result = await response.json();
      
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
      {/* Left Pane - Prompt Editor */}
      <div className="w-full md:w-[340px] lg:w-[380px] border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shrink-0">
        <div className="p-5 overflow-y-auto flex-1">
          <Link href="/dashboard" className="inline-flex items-center text-xs font-semibold text-slate-400 hover:text-[#1877F2] transition-colors mb-4">
            <ChevronLeft className="w-3.5 h-3.5 mr-0.5" /> Back
          </Link>

          {/* Explainer Video */}
          <div className="mb-6 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-800/50">
            <details className="group">
              <summary className="px-4 py-3 flex justify-between items-center cursor-pointer list-none select-none">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-widest flex items-center">
                  <span className="w-2 h-2 rounded-full bg-red-500 mr-2 animate-pulse"></span>
                  1-Min Explainer Video
                </span>
                <span className="text-slate-400 group-open:rotate-180 transition-transform duration-200">▼</span>
              </summary>
              <div className="aspect-video w-full bg-slate-900 relative border-t border-slate-200 dark:border-slate-800">
                <iframe 
                  width="100%" 
                  height="100%" 
                  src="" 
                  title="Explainer Video" 
                  frameBorder="0" 
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                  allowFullScreen>
                </iframe>
              </div>
            </details>
          </div>

          <DynamicForm 
            tool={tool} 
            onSubmit={handleSubmit} 
            isLoading={isLoading} 
          />
        </div>

        {/* Refinement Area — pinned to bottom of sidebar */}
        {output && (
          <div className="border-t border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-950 shrink-0">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Continue the conversation...</p>
            <div className="flex gap-2">
              <input 
                type="text" 
                value={refinementPrompt}
                onChange={(e) => setRefinementPrompt(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleRefine(); }}
                placeholder="e.g. Add 3 more questions, make it simpler..."
                className="flex-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#1877F2]/50"
              />
              <button 
                onClick={handleRefine}
                disabled={isRefining || !refinementPrompt.trim()}
                className="bg-[#1877F2] text-white rounded-lg px-3 py-2 flex items-center justify-center hover:bg-[#166FE5] disabled:opacity-50 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Pane - Fullscreen Document Editor */}
      <div className="flex-1 flex flex-col min-w-0 bg-white dark:bg-slate-950">
        {isLoading || isRefining ? (
          <div className="h-full flex items-center justify-center">
            <div className="animate-pulse flex flex-col items-center">
              <div className="w-12 h-12 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="mt-4 text-purple-600 font-bold tracking-wide uppercase text-sm">
                {isRefining ? 'Refining your content...' : isPresentationTool ? 'Designing your presentation...' : 'Forging your content...'}
              </p>
              {isPresentationTool && isLoading && (
                <p className="mt-2 text-slate-400 text-xs max-w-xs text-center">Researching topic, generating visuals, and designing slides...</p>
              )}
            </div>
          </div>
        ) : isPresentationTool && output ? (
          <PresentationRenderer data={output} generationId={generationId} />
        ) : (
          <OutputRenderer data={output} />
        )}
      </div>
    </div>
  );
}
