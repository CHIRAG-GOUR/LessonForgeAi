"use client";

import { useEffect, useState, use } from 'react';
import { useSearchParams, notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Send, PanelLeftOpen, PanelLeftClose, CheckCircle2 } from 'lucide-react';
import { getToolConfig } from '@/config/tools';
import { ToolConfig } from '@/types/engine';
import DynamicForm from '@/components/engine/DynamicForm';
import { getUserProfile } from '@/data/users';
import OutputRenderer from '@/components/engine/OutputRenderer';
import { CustomVideoPlayer } from "@/components/CustomVideoPlayer";
import PresentationRenderer from '@/components/engine/PresentationRenderer';
import OutlineEditor from '@/components/presentation-pro/OutlineEditor';
import PresentationProRenderer from '@/components/presentation-pro/PresentationProRenderer';
import { ThemeId } from '@/lib/presentation-pro/themes';
import { useAuth } from '@/lib/firebase/AuthContext';
import { saveGeneration, getGeneration } from '@/lib/firebase/firestore';
import { db } from '@/lib/firebase/config';
import { doc, getDoc } from 'firebase/firestore';

export default function ToolPage({ params }: { params: Promise<{ toolId: string }> }) {
  const { toolId } = use(params);
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const [tool, setTool] = useState<ToolConfig | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [output, setOutput] = useState<any>(null);
  const [outline, setOutline] = useState<any>(null);
  const [isGeneratingSlides, setIsGeneratingSlides] = useState(false);
  const [lastInputs, setLastInputs] = useState<any>(null);
  const [refinementPrompt, setRefinementPrompt] = useState("");
  const [isRefining, setIsRefining] = useState(false);
  const [generationId, setGenerationId] = useState<string | null>(null);
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(1);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedThemeId, setSelectedThemeId] = useState<ThemeId>('apple-keynote');

  const [streamCharCount, setStreamCharCount] = useState<number>(0);
  const [generationCompleted, setGenerationCompleted] = useState<boolean>(false);

  const [mobileTab, setMobileTab] = useState<'form' | 'output'>('form');

  // Load tool config
  useEffect(() => {
    const config = getToolConfig(toolId);
    if (!config) {
      notFound();
    }
    setTool(config);
    setOutput(null);
    setOutline(null);
    setIsGeneratingSlides(false);
    setMobileTab('form');
  }, [toolId]);

  // Load user profile for default values
  useEffect(() => {
    if (user?.uid) {
      if (user.uid === 'hardcoded-admin') {
        setUserProfile(JSON.parse(localStorage.getItem('mock_admin_settings') || '{}'));
      } else {
        getUserProfile(user.uid).then((data) => {
          if (data) {
            setUserProfile(data);
          }
        }).catch(e => console.error("Failed to fetch user profile", e));
      }
    }
  }, [user]);

  // Check if user has seen tutorial before
  useEffect(() => {
    if (tool && typeof window !== 'undefined') {
      const hasSeen = localStorage.getItem('hasSeenVideoTutorial');
      if (!hasSeen) {
        setShowTutorial(true);
      }
    }
  }, [tool]);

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

  if (!authLoading && tool.id === 'presentation-pro') {
    if (user?.email?.toLowerCase() !== 'pa1@skillizee.io') {
      return (
        <div className="flex flex-col items-center justify-center h-full w-full text-center p-8 bg-slate-50 dark:bg-slate-950">
          <div className="max-w-md">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-2">Access Restricted</h2>
            <p className="text-slate-500 mb-6">Presentation Pro is currently in exclusive closed beta. You do not have permission to access this tool.</p>
            <Link href="/dashboard" className="bg-[#1877F2] text-white px-6 py-2.5 rounded-xl font-medium hover:bg-blue-600 transition-colors">
              Return to Dashboard
            </Link>
          </div>
        </div>
      );
    }
  }

  const isPresentationTool = tool.id === 'presentation-generator';
  const isPresentationPro = tool.id === 'presentation-pro';

  const handleSubmit = async (data: any) => {
    setIsLoading(true);
    setStreamCharCount(0);
    setGenerationCompleted(false);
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
      } else if (userProfile) {
        preContext = userProfile.preContext || "";
        teacherName = userProfile.teacherName || "";
        classesTaught = userProfile.classesTaught || "";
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
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const errorResult = await response.json();
          throw new Error(errorResult.error || 'Generation failed');
        } else {
          throw new Error(`Server timeout or error: ${response.statusText}. Please try simplifying your prompt or reducing the number of questions.`);
        }
      }

      let parsedOutput: any;

      // Automatically switch to output tab on mobile devices when generation starts streaming
      setMobileTab('output');

      // Both APIs stream raw JSON text — read all chunks and attempt live repair during stream
      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');
      
      const decoder = new TextDecoder();
      let fullText = '';
      
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        fullText += decoder.decode(value, { stream: true });
        setStreamCharCount(fullText.length);
        
        // Live JSON repair preview during stream
        const cleanText = fullText.trim();
        if (cleanText.length > 20) {
           try {
              const liveParsed = JSON.parse(cleanText);
              if (liveParsed && typeof liveParsed === 'object' && !liveParsed.error) {
                 if (isPresentationPro) setOutline(liveParsed);
                 else setOutput(liveParsed);
              }
           } catch {
              const liveRepaired = attemptJsonRepair(cleanText);
              if (liveRepaired && typeof liveRepaired === 'object' && !liveRepaired.error) {
                 if (isPresentationPro) setOutline(liveRepaired);
                 else setOutput(liveRepaired);
              }
           }
        }
      }
      
      // Final flush
      fullText += decoder.decode();
      setStreamCharCount(fullText.length);
      
      if (!fullText.trim()) {
        throw new Error('The AI returned an empty response. Please try again.');
      }
      
      const cleanText = fullText.trim();
      try {
        parsedOutput = JSON.parse(cleanText);
      } catch (parseErr) {
        console.error('JSON parse failed on', cleanText.length, 'chars. Attempting repair...');
        parsedOutput = attemptJsonRepair(cleanText);
        if (!parsedOutput) {
          throw new Error('The AI generated content was incomplete. Please try again.');
        }
      }

      if (parsedOutput && parsedOutput.error) {
        throw new Error(parsedOutput.error);
      }

      if (isPresentationPro) {
        setOutline(parsedOutput);
      } else {
        setOutput(parsedOutput);
      }

      // Trigger completion green tick state
      setGenerationCompleted(true);
      setTimeout(() => {
        setGenerationCompleted(false);
      }, 4500);

      // Auto-collapse sidebar when presentation or outline is generated
      if (isPresentationTool || isPresentationPro) {
        setSidebarCollapsed(true);
      }

      // Save to Firestore if user is authenticated and not mock admin
      if (user && user.uid !== 'hardcoded-admin') {
        try {
          const genId = await saveGeneration({
            userId: user.uid,
            toolId: tool.id,
            toolName: tool.name,
            inputs: data,
            output: parsedOutput,
            status: 'completed',
          });
          setGenerationId(genId);
          localStorage.setItem(`latest_gen_${tool.id}`, JSON.stringify({ id: genId, output: parsedOutput }));
        } catch (e) {
          console.error("Failed to save generation to history:", e);
        }
      } else {
        localStorage.setItem(`latest_gen_${tool.id}`, JSON.stringify({ output: parsedOutput }));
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
      alert(error instanceof Error ? error.message : 'Generation failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefine = async (overridePrompt?: string) => {
    const promptToUse = overridePrompt || refinementPrompt;
    if (!promptToUse.trim() || !output) return;

    setIsRefining(true);
    setStreamCharCount(0);
    setGenerationCompleted(false);
    if (overridePrompt) setRefinementPrompt(overridePrompt);
    try {
      let preContext = "";
      let teacherName = "";
      let classesTaught = "";
      if (user?.uid === 'hardcoded-admin') {
        const data = JSON.parse(localStorage.getItem('mock_admin_settings') || '{}');
        preContext = data.preContext || "";
        teacherName = data.teacherName || "";
        classesTaught = data.classesTaught || "";
      } else if (userProfile) {
        preContext = userProfile.preContext || "";
        teacherName = userProfile.teacherName || "";
        classesTaught = userProfile.classesTaught || "";
      }

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId: tool.id,
          inputs: lastInputs,
          previousOutput: output,
          refinementPrompt: promptToUse,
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

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');

      const decoder = new TextDecoder();
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        fullText += decoder.decode(value, { stream: true });
        setStreamCharCount(fullText.length);
        const cleanText = fullText.trim();
        if (cleanText.length > 20) {
          try {
            const liveParsed = JSON.parse(cleanText);
            if (liveParsed && typeof liveParsed === 'object' && !liveParsed.error) {
              setOutput(liveParsed);
            }
          } catch {
            const liveRepaired = attemptJsonRepair(cleanText);
            if (liveRepaired && typeof liveRepaired === 'object' && !liveRepaired.error) {
              setOutput(liveRepaired);
            }
          }
        }
      }

      fullText += decoder.decode();
      setStreamCharCount(fullText.length);
      const cleanText = fullText.trim();
      let parsedOutput = attemptJsonRepair(cleanText) || JSON.parse(cleanText);

      if (!parsedOutput) {
        throw new Error('Refinement output was cut off. Please try a simpler refinement request.');
      }

      if (parsedOutput && parsedOutput.error) {
        throw new Error(parsedOutput.error);
      }

      setOutput(parsedOutput);
      setRefinementPrompt(""); // Clear the input after success
      setGenerationCompleted(true);
      setTimeout(() => {
        setGenerationCompleted(false);
      }, 4500);

      if (user && user.uid !== 'hardcoded-admin') {
        await saveGeneration({
          userId: user.uid,
          toolId: tool.id,
          toolName: tool.name,
          inputs: lastInputs,
          output: parsedOutput,
          status: 'completed',
        });
      }
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : 'Refinement failed. Please try again.');
    } finally {
      setIsRefining(false);
    }
  };

  // Utility: sanitize any runaway LLM looping text or hallucinated repetitive sentences
  function sanitizeLoopingText(val: any): any {
    if (val === null || val === undefined) return val;
    if (typeof val === 'string') {
      let str = val;
      // 1. Detect extreme runaway list loops (e.g. "Or a ... Or a ..." repeated 12+ times)
      const listMatch = str.match(/((?:Or a|And a|Or an|And an|Or the|And the)\s+[^.!?]{1,35}){12,}/i);
      if (listMatch && listMatch.index !== undefined) {
        str = str.substring(0, listMatch.index).trim();
      }

      // 2. Detect EXACT consecutive sentence repetition (e.g. exact same sentence repeated 3+ times in a row)
      const sentences = str.split(/(?<=[.!?])\s+/);
      const cleanedSentences: string[] = [];
      let lastSentence = '';
      let repeatCount = 0;

      for (const sentence of sentences) {
        const trimmed = sentence.trim();
        if (trimmed === lastSentence && trimmed.length > 25) {
          repeatCount++;
          if (repeatCount >= 2) {
            // Stop at exact consecutive duplicate sentence!
            break;
          }
        } else {
          lastSentence = trimmed;
          repeatCount = 0;
        }
        cleanedSentences.push(sentence);
      }
      return cleanedSentences.join(' ').trim();
    }

    if (Array.isArray(val)) {
      return val.map(item => sanitizeLoopingText(item));
    }

    if (typeof val === 'object') {
      const cleanedObj: Record<string, any> = {};
      for (const [k, v] of Object.entries(val)) {
        cleanedObj[k] = sanitizeLoopingText(v);
      }
      return cleanedObj;
    }

    return val;
  }

  // Utility: attempt to repair truncated JSON from streaming output
  function attemptJsonRepair(raw: string): any | null {
    try { 
      const parsed = JSON.parse(raw);
      return sanitizeLoopingText(parsed);
    } catch { /* continue */ }
    try {
      let text = raw.trim();
      // Close open string
      let inString = false;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === '\\' && inString) { i++; continue; }
        if (ch === '"') inString = !inString;
      }
      if (inString) text += '"';
      // Remove trailing incomplete key-value pairs and commas
      text = text.replace(/,\s*"[^"]*"\s*:\s*"[^"]*$/, '');
      text = text.replace(/,\s*"[^"]*"\s*:\s*$/, '');
      text = text.replace(/,\s*"[^"]*$/, '');
      text = text.replace(/,\s*$/, '');
      // Close open brackets/braces
      let braces = 0, brackets = 0, inStr = false;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === '\\' && inStr) { i++; continue; }
        if (ch === '"') { inStr = !inStr; continue; }
        if (inStr) continue;
        if (ch === '{') braces++;
        if (ch === '}') braces--;
        if (ch === '[') brackets++;
        if (ch === ']') brackets--;
      }
      for (let i = 0; i < brackets; i++) text += ']';
      for (let i = 0; i < braces; i++) text += '}';
      const parsed = JSON.parse(text);
      return sanitizeLoopingText(parsed);
    } catch { return null; }
  }

  const videoSrcMap: Record<string, string> = {
    'assessment-studio': '/videos/Assesment Studio.mp4',
    'lesson-plan-generator': '/videos/LessonPlan.mp4',
    'lesson-forge': '/videos/LessonPlan.mp4',
    'presentation-generator': '/videos/PPT Generator.mp4',
    'academic-content': '/videos/Academic Content.mp4',
    'lesson-hook': '/videos/Lesson Hook.mp4',
    'letter-of-recommendation': '/videos/Letter Of Recommendation.mp4',
    'project-based-learning': '/videos/Project Based Learning - PBL.mp4',
    'text-proofreader': '/videos/Proof Reader.mp4',
    'rubric-generator': '/videos/Rubric.mp4',
    'unit-plan-generator': '/videos/Unit Plan Generator.mp4',
    'worksheet-generator': '/videos/Worksheet Generator.mp4',
  };
  const videoSrc = videoSrcMap[tool.id];

  return (
    <div className="flex flex-col md:flex-row h-full relative">
      {/* Mobile Top Navigation Tabs — visible on mobile phones */}
      <div className="md:hidden flex border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-1 shrink-0 z-30">
        <button
          onClick={() => setMobileTab('form')}
          className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            mobileTab === 'form' 
              ? 'bg-white dark:bg-slate-800 text-[#1877F2] shadow-sm' 
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <span>📝</span> Prompt Form
        </button>
        <button
          onClick={() => setMobileTab('output')}
          className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 relative ${
            mobileTab === 'output' 
              ? 'bg-white dark:bg-slate-800 text-[#1877F2] shadow-sm' 
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <span>📄</span> Generated Document
          {(output || outline) && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>}
        </button>
      </div>

      {/* Sidebar Toggle Button — always visible on desktop when collapsed */}
      {sidebarCollapsed && (
        <button
          onClick={() => setSidebarCollapsed(false)}
          className="hidden md:flex absolute top-3 left-3 z-50 p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg hover:shadow-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-all group"
          title="Show sidebar"
        >
          <PanelLeftOpen className="w-4 h-4 text-slate-600 dark:text-slate-300 group-hover:text-[#1877F2] transition-colors" />
        </button>
      )}

      {/* Left Pane - Prompt Editor (collapsible on desktop, tabbed on mobile) */}
      <div className={`border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex-col shrink-0 transition-all duration-300 ease-in-out overflow-hidden ${
        mobileTab === 'form' ? 'flex flex-1 md:flex-initial' : 'hidden md:flex'
      } ${
        sidebarCollapsed ? 'md:w-0 md:min-w-0 md:border-r-0' : 'w-full md:w-[340px] lg:w-[380px]'
      }`}>
        <div className="p-5 overflow-y-auto flex-1 min-w-[340px]">
          <div className="flex items-center justify-between mb-4">
            <Link href="/dashboard" className="inline-flex items-center text-xs font-semibold text-slate-400 hover:text-[#1877F2] transition-colors">
              <ChevronLeft className="w-3.5 h-3.5 mr-0.5" /> Back
            </Link>
            {output && (
              <button
                onClick={() => setSidebarCollapsed(true)}
                className="hidden md:block p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors"
                title="Collapse sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Explainer Video */}
          {videoSrc && (
            <div className={`mb-6 rounded-xl overflow-visible border border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-800/50 transition-all duration-300 ${showTutorial ? 'relative z-50 ring-4 ring-[#1877F2]' : ''}`}>
              <details 
                className="group overflow-visible" 
                open={showTutorial && tutorialStep === 2 ? true : undefined}
                onClick={(e) => {
                  if (showTutorial && tutorialStep === 1) {
                    setTutorialStep(2);
                  }
                }}
              >
                <summary className="px-4 py-3 flex justify-between items-center cursor-pointer list-none select-none relative">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-widest flex items-center">
                    <span className="w-2 h-2 rounded-full bg-[#1877F2] mr-2 animate-pulse"></span>
                    Short Explainer Video
                  </span>
                  <span className="text-slate-400 group-open:rotate-180 transition-transform duration-200">▼</span>
                  
                  {/* Step 1 Tooltip */}
                  {showTutorial && tutorialStep === 1 && (
                    <div className="absolute top-full left-1/2 -translate-x-1/2 mt-4 w-64 bg-[#1877F2] text-white text-sm font-medium p-3 rounded-lg shadow-xl text-center z-[60] animate-bounce">
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-[#1877F2] rotate-45" />
                      Click here to see the explainer video!
                    </div>
                  )}
                </summary>
                
                <div className="aspect-video w-full bg-slate-900 relative border-t border-slate-200 dark:border-slate-800 rounded-b-xl overflow-hidden">
                  <CustomVideoPlayer 
                    src={videoSrc} 
                    title={tool.name} 
                    onPlay={() => {
                      if (showTutorial) {
                        localStorage.setItem('hasSeenVideoTutorial', 'true');
                        setShowTutorial(false);
                      }
                    }} 
                  />
                  
                  {/* Step 2 Tooltip */}
                  {showTutorial && tutorialStep === 2 && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[60]">
                      <div className="bg-[#1877F2] text-white text-sm font-medium p-4 rounded-lg shadow-2xl text-center mb-16 animate-bounce border-2 border-white/20">
                        Now click Play to learn how to use this tool!
                        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-[#1877F2] rotate-45 border-r-2 border-b-2 border-white/20" />
                      </div>
                    </div>
                  )}
                </div>
              </details>
            </div>
          )}

          {/* Tutorial Backdrop */}
          {showTutorial && (
            <div className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300 pointer-events-auto" />
          )}

          <DynamicForm
            tool={tool}
            onSubmit={handleSubmit}
            isLoading={isLoading}
            userProfile={userProfile}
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
                onClick={() => handleRefine()}
                disabled={isRefining || !refinementPrompt.trim()}
                className="bg-[#1877F2] text-white rounded-lg px-3 py-2 flex items-center justify-center hover:bg-[#166FE5] disabled:opacity-50 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Pane - Fullscreen Document Editor (tabbed on mobile) */}
      <div className={`flex-1 flex-col min-w-0 bg-white dark:bg-slate-950 ${
        mobileTab === 'output' ? 'flex' : 'hidden md:flex'
      }`}>
        {(!output && !outline && (isLoading || isRefining)) ? (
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
        ) : (
          <div className="flex-1 flex flex-col relative h-full overflow-hidden">
            <div className="flex-1 overflow-y-auto">
              {isPresentationPro && outline && !isGeneratingSlides ? (
                <OutlineEditor 
                  outline={outline}
                  selectedThemeId={selectedThemeId}
                  onThemeSelect={setSelectedThemeId}
                  onUpdate={setOutline} 
                  onGenerateSlides={() => setIsGeneratingSlides(true)} 
                />
              ) : isPresentationPro && outline && isGeneratingSlides ? (
                <PresentationProRenderer outline={outline} selectedThemeId={selectedThemeId} />
              ) : isPresentationTool && output ? (
                <PresentationRenderer data={output} generationId={generationId} />
              ) : (
                <OutputRenderer data={output} onRefineSection={(prompt) => handleRefine(prompt)} />
              )}
            </div>
            
            {/* Progress Bar Chunk Loader - Shown at bottom when partial output exists but still loading */}
            {(isLoading || isRefining) && (output || outline) && (
              <div className="sticky bottom-0 left-0 right-0 bg-gradient-to-t from-white via-white/90 to-transparent dark:from-slate-950 dark:via-slate-950/90 p-4 pt-8 flex justify-center pointer-events-none z-30">
                <div className="bg-white dark:bg-slate-900 shadow-2xl border border-purple-200 dark:border-purple-900/60 rounded-2xl p-3 px-5 flex flex-col gap-2 min-w-[280px] max-w-sm pointer-events-auto backdrop-blur-md">
                  <div className="flex items-center justify-between text-xs font-bold text-purple-700 dark:text-purple-300">
                    <span className="flex items-center gap-2">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-purple-600"></span>
                      </span>
                      Generating next section...
                    </span>
                    <span className="text-[10px] bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded-full font-mono font-semibold">
                      AI Streaming
                    </span>
                  </div>
                  {/* Glowing Animated Filling Progress Bar */}
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden relative border border-slate-200/80 dark:border-slate-700/80">
                    <div className="h-full bg-gradient-to-r from-purple-600 via-indigo-500 to-purple-400 rounded-full animate-[shimmer_1.5s_infinite] transition-all duration-300 w-full"
                         style={{
                           backgroundImage: 'linear-gradient(90deg, #9333ea 0%, #6366f1 50%, #c084fc 100%)',
                           backgroundSize: '200% 100%'
                         }}>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
