"use client";

import { useEffect, useState, use } from 'react';
import { useSearchParams, notFound } from 'next/navigation';
import Link from 'next/link';
import { 
  ChevronLeft, Send, X, AlertCircle, AlertTriangle,
  Sparkles, BookOpen, CalendarDays, Rocket, CheckSquare, FileSpreadsheet, LayoutGrid,
  GraduationCap, Flame, SpellCheck, Award, Presentation, Wand2, Play, CheckCircle2,
  Layers, Lightbulb, Clock, Compass, Target, HelpCircle, ArrowRight, RotateCcw,
  Edit3
} from 'lucide-react';
import { getToolConfig } from '@/config/tools';
import DynamicForm from '@/components/engine/DynamicForm';
import { getUserProfile } from '@/data/users';
import OutputRenderer from '@/components/engine/OutputRenderer';
import { CustomVideoPlayer } from "@/components/CustomVideoPlayer";
import PresentationRenderer from '@/components/engine/PresentationRenderer';
import OutlineEditor from '@/components/presentation-pro/OutlineEditor';
import PresentationProRenderer from '@/components/presentation-pro/PresentationProRenderer';
import { ThemeId } from '@/lib/presentation-pro/themes';
import { PresentationOutline } from '@/types/presentation-v2';
import { useAuth } from '@/lib/firebase/AuthContext';
import { getGeneration, saveGeneration } from '@/lib/firebase/firestore';
import { apiFetch } from '@/lib/api-client';
import { consumeEventStream } from '@/lib/streaming/protocol';

const TOOL_ICONS: Record<string, { icon: any; color: string; bg: string }> = {
  'lesson-forge': { icon: BookOpen, color: 'text-teal-600 dark:text-teal-400', bg: 'bg-teal-50 dark:bg-teal-950/40' },
  'unit-plan-generator': { icon: CalendarDays, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-950/40' },
  'project-based-learning': { icon: Rocket, color: 'text-cyan-600 dark:text-cyan-400', bg: 'bg-cyan-50 dark:bg-cyan-950/40' },
  'assessment-studio': { icon: CheckSquare, color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-950/40' },
  'worksheet-generator': { icon: FileSpreadsheet, color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-950/40' },
  'rubric-builder': { icon: LayoutGrid, color: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-50 dark:bg-violet-950/40' },
  'academic-content': { icon: GraduationCap, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/40' },
  'lesson-hook': { icon: Flame, color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-50 dark:bg-orange-950/40' },
  'text-proofreader': { icon: SpellCheck, color: 'text-rose-600 dark:text-rose-400', bg: 'bg-rose-50 dark:bg-rose-950/40' },
  'letter-of-recommendation': { icon: Award, color: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-50 dark:bg-yellow-950/40' },
  'presentation-generator': { icon: Presentation, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-950/40' },
  'presentation-pro': { icon: Wand2, color: 'text-amber-500 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-950/40' },
};

function attemptJsonRepair(jsonString: string): Record<string, unknown> | null {
  try {
    return JSON.parse(jsonString);
  } catch {
    try {
      let cleaned = jsonString.trim();
      if (!cleaned.endsWith('}')) cleaned += '}';
      return JSON.parse(cleaned);
    } catch {
      return null;
    }
  }
}

function sanitizeLoopingText(obj: unknown): unknown {
  if (typeof obj === 'string') {
    return obj.replace(/(.{15,})\1{3,}/g, '$1');
  }
  if (Array.isArray(obj)) {
    return obj.map(sanitizeLoopingText);
  }
  if (obj && typeof obj === 'object') {
    const res: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
      res[k] = sanitizeLoopingText(v);
    }
    return res;
  }
  return obj;
}

function ToolView({ toolId }: { toolId: string }) {
  const searchParams = useSearchParams();
  const { user, userData, loading: authLoading } = useAuth();
  const tool = getToolConfig(toolId);
  const [userProfile, setUserProfile] = useState<Record<string, unknown> | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [output, setOutput] = useState<Record<string, unknown> | null>(null);
  const [outline, setOutline] = useState<PresentationOutline | null>(null);
  const [isGeneratingSlides, setIsGeneratingSlides] = useState(false);
  const [lastInputs, setLastInputs] = useState<Record<string, unknown> | null>(null);
  const [refinementPrompt, setRefinementPrompt] = useState("");
  const [isRefining, setIsRefining] = useState(false);
  const [generationId, setGenerationId] = useState<string | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showPromptEditor, setShowPromptEditor] = useState(false);
  const [selectedThemeId, setSelectedThemeId] = useState<ThemeId>('apple-keynote');
  const [wasTruncated, setWasTruncated] = useState(false);

  // Load user profile for default values
  useEffect(() => {
    let isMounted = true;
    if (user?.uid) {
      if (user.uid === 'hardcoded-admin') {
        queueMicrotask(() => {
          if (isMounted) {
            try {
              setUserProfile(JSON.parse(localStorage.getItem('mock_admin_settings') || '{}'));
            } catch {
              setUserProfile({});
            }
          }
        });
      } else {
        getUserProfile(user.uid).then((data) => {
          if (isMounted && data) {
            setUserProfile(data);
          }
        }).catch(e => console.error("Failed to fetch user profile", e));
      }
    }
    return () => {
      isMounted = false;
    };
  }, [user]);

  // Load from history if historyId is present
  useEffect(() => {
    const historyId = searchParams.get('historyId');
    if (historyId) {
      setIsLoading(true);
      setShowPromptEditor(false);
      
      getGeneration(historyId)
        .then((doc) => {
          if (doc && doc.output) {
            setOutput(doc.output as Record<string, unknown>);
            if (doc.inputs) setLastInputs(doc.inputs as Record<string, unknown>);
            setGenerationId(doc.id || historyId);
            setIsLoading(false);
            return;
          }

          // Fallback to local storage
          try {
            const localList = JSON.parse(localStorage.getItem('lessonforge_local_generations') || '[]');
            const found = localList.find((item: any) => item.id === historyId || (item.toolId === toolId && item.output));
            if (found && found.output) {
              setOutput(found.output);
              if (found.inputs) setLastInputs(found.inputs);
              setGenerationId(found.id || historyId);
            }
          } catch {}
          setIsLoading(false);
        })
        .catch(() => {
          try {
            const localList = JSON.parse(localStorage.getItem('lessonforge_local_generations') || '[]');
            const found = localList.find((item: any) => item.id === historyId || (item.toolId === toolId && item.output));
            if (found && found.output) {
              setOutput(found.output);
              if (found.inputs) setLastInputs(found.inputs);
              setGenerationId(found.id || historyId);
            }
          } catch {}
          setIsLoading(false);
        });
    }
  }, [searchParams, toolId]);

  if (!tool) {
    notFound();
  }

  if (!authLoading && tool.id === 'presentation-pro') {
    const allowedEmails = ['pa1@skillizee.io', 'aarna@cambridgecourtgroup.com', 'tech@skillizee.io', 'pm@skillizee.io'];
    const userEmail = user?.email?.toLowerCase();
    if (!userEmail || !allowedEmails.includes(userEmail)) {
      return (
        <div className="flex flex-col items-center justify-center h-full w-full text-center p-8 bg-slate-50 dark:bg-slate-950">
          <div className="max-w-md">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-2">Access Restricted</h2>
            <p className="text-slate-500 mb-6">Presentation Pro is currently in exclusive closed beta. You do not have permission to access this tool.</p>
            <Link href="/dashboard" className="bg-[var(--lf-primary)] text-white px-6 py-2.5 rounded-xl font-medium hover:bg-teal-700 transition-colors">
              Return to Dashboard
            </Link>
          </div>
        </div>
      );
    }
  }

  const isPresentationTool = tool.id === 'presentation-generator';
  const isPresentationPro = tool.id === 'presentation-pro';
  const meta = TOOL_ICONS[tool.id] || { icon: BookOpen, color: 'text-teal-600', bg: 'bg-teal-50' };
  const ToolIcon = meta.icon;

  const handleSubmit = async (data: Record<string, unknown>) => {
    if (userData && userData.isVerified === false) {
      alert('Your teacher account is pending administrator verification. Please wait for an Admin or Sub-Admin to approve your account before generating materials.');
      return;
    }

    setIsLoading(true);
    setOutput(null);
    setLastInputs(data);
    setShowPromptEditor(false);

    try {
      let preContext = "";
      let teacherName = "";
      let classesTaught = "";
      if (user?.uid === 'hardcoded-admin') {
        const adminData = JSON.parse(localStorage.getItem('mock_admin_settings') || '{}');
        preContext = adminData.preContext || "";
        teacherName = adminData.teacherName || "";
        classesTaught = adminData.classesTaught || "";
      } else if (userProfile) {
        preContext = (userProfile.preContext as string) || "";
        teacherName = (userProfile.teacherName as string) || "";
        classesTaught = (userProfile.classesTaught as string) || "";
      }

      // Route presentation-generator to premium API
      const apiUrl = isPresentationTool ? '/api/generate-presentation' : '/api/generate';
      const apiBody = isPresentationTool
        ? { topic: data.topic, gradeLevel: data.gradeLevel, numberOfSlides: data.numberOfSlides, presentationStyle: data.presentationStyle, designMood: data.designMood, presentationDepth: data.presentationDepth, additionalCriteria: data.additionalCriteria }
        : { toolId: tool.id, inputs: data, preContext, teacherName, classesTaught };

      const response = await apiFetch(apiUrl, {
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
          throw new Error(`Server timeout or error: ${response.statusText}. Please try simplifying your prompt.`);
        }
      }

      let parsedOutput: Record<string, unknown> | null = null;

      if (response.body) {
        let lastPreviewLength = 0;
        const PREVIEW_GROWTH_CHARS = 2000;

        const result = await consumeEventStream(response.body, (accumulated) => {
          if (accumulated.length - lastPreviewLength < PREVIEW_GROWTH_CHARS) return;
          lastPreviewLength = accumulated.length;

          const repaired = attemptJsonRepair(accumulated);
          if (repaired && Object.keys(repaired).length > 0) {
            if (isPresentationPro) {
              setOutline(repaired as unknown as PresentationOutline);
            } else {
              setOutput(repaired);
            }
          }
        });

        if (result.error) throw new Error(result.error);

        try {
          parsedOutput = JSON.parse(result.text);
          setWasTruncated(result.truncated);
        } catch {
          parsedOutput = attemptJsonRepair(result.text);
          setWasTruncated(true);
        }
      } else {
        parsedOutput = await response.json();
      }

      if (parsedOutput) {
        const sanitized = sanitizeLoopingText(parsedOutput) as Record<string, unknown>;
        if (isPresentationPro) {
          setOutline(sanitized as unknown as PresentationOutline);
        } else {
          setOutput(sanitized);
        }

        // Save to Firestore and local history for cross-device sync
        const userId = user?.uid || 'hardcoded-admin';
        const userEmail = user?.email || (userProfile?.email as string) || '';
        const teacherName = (userProfile?.teacherName as string) || (userProfile?.name as string) || user?.displayName || 'Educator';
        
        try {
          const genId = await saveGeneration({
            userId,
            userEmail,
            teacherName,
            toolId: tool.id,
            toolName: tool.name,
            inputs: data,
            output: sanitized,
            status: 'completed'
          });
          if (genId) setGenerationId(genId);
        } catch (saveErr) {
          console.warn('Firestore generation save fallback:', saveErr);
        }

        try {
          const localItem = {
            id: `gen_${Date.now()}`,
            userId,
            userEmail,
            teacherName,
            toolId: tool.id,
            toolName: tool.name,
            inputs: data,
            output: sanitized,
            createdAt: new Date().toISOString(),
            status: 'completed'
          };
          const existing = JSON.parse(localStorage.getItem('lessonforge_local_generations') || '[]');
          localStorage.setItem('lessonforge_local_generations', JSON.stringify([localItem, ...existing].slice(0, 50)));
        } catch {}
      }
    } catch (err: unknown) {
      const anyErr = err as { message?: string };
      console.error(err);
      alert(anyErr.message || 'Generation failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefine = async (customPrompt?: string) => {
    const promptToSend = customPrompt || refinementPrompt;
    if (!promptToSend.trim() || !lastInputs) return;

    setIsRefining(true);
    try {
      const response = await apiFetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId: tool.id,
          inputs: lastInputs,
          previousOutput: output,
          refinementPrompt: promptToSend
        })
      });

      if (!response.ok) throw new Error('Refinement failed');
      const data = await response.json();
      setOutput(data);
      if (!customPrompt) setRefinementPrompt("");
    } catch (err) {
      console.error(err);
      alert('Refinement failed. Please try again.');
    } finally {
      setIsRefining(false);
    }
  };

  const videoSrc = (tool as any).videoSrc || (tool as any).explainerVideo;

  return (
    <div className="h-screen w-full overflow-y-auto custom-scrollbar bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      
      {/* Top Header Bar */}
      <div className="border-b border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 sticky top-0 z-30 px-4 md:px-8 py-3.5 shadow-2xs backdrop-blur-md">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link 
              href="/dashboard" 
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-[var(--lf-primary)] hover:border-teal-500/40 transition-colors shadow-2xs"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>

            <div className="flex items-center gap-2">
              <div className={`p-1.5 rounded-xl ${meta.bg}`}>
                <ToolIcon className={`w-4 h-4 ${meta.color}`} />
              </div>
              <div>
                <h1 className="text-sm md:text-base font-bold text-slate-900 dark:text-white tracking-tight leading-tight">
                  {tool.name}
                </h1>
                <p className="text-[10px] text-slate-400 hidden sm:block truncate max-w-sm">
                  {tool.description}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {videoSrc && (
              <button
                type="button"
                onClick={() => setShowVideoModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 hover:bg-teal-100 transition-colors border border-teal-200/60 dark:border-teal-800/60"
                title="Watch 1-min Explainer Video"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span className="hidden sm:inline">Explainer Video</span>
              </button>
            )}

            {(output || outline) && (
              <button
                onClick={() => setShowPromptEditor(!showPromptEditor)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{showPromptEditor ? 'Hide Prompt' : 'Edit Prompt'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 max-w-6xl mx-auto w-full px-4 md:px-8 py-6 space-y-6">
        
        {/* Verification Warning */}
        {userData && userData.isVerified === false && (
          <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl text-amber-800 dark:text-amber-300 text-xs flex items-start gap-3 shadow-2xs max-w-4xl mx-auto">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="font-bold">Verification Pending</p>
              <p className="mt-0.5 text-amber-700/90 dark:text-amber-400 leading-relaxed">
                Your educator account has been registered and is currently awaiting verification by an administrator or sub-admin. Content generation is disabled until verified.
              </p>
            </div>
          </div>
        )}

        {/* LOADING SPINNER SCREEN */}
        {(!output && !outline && (isLoading || isRefining)) ? (
          <div className="py-24 flex items-center justify-center">
            <div className="flex flex-col items-center text-center space-y-4 max-w-sm">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-teal-200 dark:border-teal-900/60 border-t-teal-600 rounded-full animate-spin" />
                <Sparkles className="w-7 h-7 text-teal-600 absolute inset-0 m-auto animate-pulse" />
              </div>
              <div className="space-y-1.5">
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  {isRefining ? 'Refining Educational Material...' : isPresentationTool ? 'Designing Slide Deck...' : 'Forging Comprehensive Material...'}
                </p>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Synthesizing learning objectives, timeline, instructional flow, and pedagogy in real time.
                </p>
              </div>
            </div>
          </div>
        ) : (!output && !outline) || showPromptEditor ? (
          
          /* CENTERED HERO INPUT SECTION */
          <div className="max-w-4xl mx-auto space-y-6">
            
            {/* Main Centered Horizontal Dynamic Form */}
            <DynamicForm
              tool={tool}
              onSubmit={handleSubmit}
              isLoading={isLoading || (userData?.isVerified === false)}
              userProfile={userProfile}
            />

            {/* 1-Click Quick Starter Presets */}
            {tool.exemplarInputs && !output && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    1-Click Quick Starter
                  </span>
                </div>

                <div 
                  onClick={() => handleSubmit(tool.exemplarInputs as any)}
                  className="p-4 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-teal-500/50 dark:hover:border-teal-500/50 rounded-2xl cursor-pointer hover:shadow-md transition-all group flex items-center justify-between gap-4 shadow-2xs"
                >
                  <div className="space-y-1 min-w-0">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 uppercase">
                      {(tool.exemplarInputs as any).grade || (tool.exemplarInputs as any).gradeLevel || 'Sample Grade'}
                    </span>
                    <p className="text-xs md:text-sm font-bold text-slate-800 dark:text-slate-100 group-hover:text-teal-600 transition-colors truncate">
                      {(tool.exemplarInputs as any).topic || 'Sample Topic Blueprint'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-teal-600 text-xs font-bold shrink-0">
                    <span>Try Sample</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </div>
            )}

            {/* Deliverables Preview Cards */}
            {!output && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-teal-600" />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    Deliverable Highlights
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <Compass className="w-4 h-4 text-teal-600" />
                      <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">Standardized Objectives</h3>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Clear Bloom's Taxonomy aligned milestones tailored for your student grade level.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-emerald-600" />
                      <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">Timed Sequence & Board Work</h3>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Minute-by-minute classroom rhythm with ready-to-write chalkboard notes and diagrams.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-blue-600" />
                      <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">Differentiated Scaffolds</h3>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Support activities for struggling learners, extensions for advanced students, and ELL guidance.
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5 shadow-2xs">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-purple-600" />
                      <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">Rubrics & Assessments</h3>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                      Formative exit tickets, worksheets, and 4-tier evaluation rubrics ready to print or export.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : null}

        {/* OUTPUT RENDERED DOCUMENT VIEW */}
        {(output || outline) && (
          <div className="space-y-6 max-w-5xl mx-auto">
            
            {/* Output Component */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-sm">
              {isPresentationPro && outline && !isGeneratingSlides ? (
                <OutlineEditor 
                  outline={outline}
                  selectedThemeId={selectedThemeId}
                  onThemeSelect={setSelectedThemeId}
                  onUpdate={setOutline} 
                  onGenerateSlides={() => setIsGeneratingSlides(true)} 
                />
              ) : isPresentationPro && outline && isGeneratingSlides ? (
                <PresentationProRenderer outline={outline} selectedThemeId={selectedThemeId} toolId={tool.id} inputs={lastInputs} generationId={generationId} />
              ) : isPresentationTool && output ? (
                <PresentationRenderer data={output} generationId={generationId} toolId={tool.id} inputs={lastInputs} />
              ) : (
                <OutputRenderer data={output} onRefineSection={(prompt) => handleRefine(prompt)} autoFactCheck={!!tool.autoFactCheck} toolId={tool.id} inputs={lastInputs} generationId={generationId} />
              )}

              {wasTruncated && !isLoading && !isRefining && (
                <div className="no-print mt-6 flex items-start gap-2 rounded-2xl border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 px-4 py-3 text-xs">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="min-w-0">
                    <p className="font-semibold text-amber-900 dark:text-amber-200">
                      Document completed up to section limit.
                    </p>
                    <p className="mt-0.5 text-amber-800 dark:text-amber-300">
                      You can ask the AI to expand any section using the refinement prompt box below.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Floating Refinement Bar */}
            <div className="sticky bottom-4 z-20 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3 shadow-xl flex items-center gap-3">
              <input
                type="text"
                value={refinementPrompt}
                onChange={(e) => setRefinementPrompt(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleRefine(); }}
                placeholder="Continue conversation with AI (e.g., Add 3 more questions, simplify vocabulary, add homework task)..."
                className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
              <button
                onClick={() => handleRefine()}
                disabled={isRefining || !refinementPrompt.trim()}
                className="bg-[var(--lf-primary)] hover:bg-teal-700 text-white rounded-xl px-4 py-2.5 text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50 shadow-2xs shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Refine</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Explainer Video Modal */}
      {showVideoModal && videoSrc && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden max-w-3xl w-full shadow-2xl space-y-3 p-4">
            <div className="flex items-center justify-between text-white px-2">
              <span className="text-xs font-bold tracking-wide uppercase flex items-center gap-2">
                <Play className="w-3.5 h-3.5 text-teal-400" />
                {tool.name} — Video Tutorial
              </span>
              <button 
                onClick={() => setShowVideoModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-900">
              <CustomVideoPlayer src={videoSrc} title={tool.name} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ToolPage({ params }: { params: Promise<{ toolId: string }> }) {
  const { toolId } = use(params);
  return <ToolView key={toolId} toolId={toolId} />;
}
