"use client";

import { useEffect, useState, use } from 'react';
import { useSearchParams, notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft, Send, PanelLeftOpen, PanelLeftClose, X, AlertCircle, AlertTriangle } from 'lucide-react';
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
import { getGeneration } from '@/lib/firebase/firestore';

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
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(1);
  const [isExplainerOpen, setIsExplainerOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedThemeId, setSelectedThemeId] = useState<ThemeId>('apple-keynote');
  const [mobileTab, setMobileTab] = useState<'form' | 'output'>('form');
  // Set when the model's JSON had to be repaired, which means generation stopped mid-document
  // and one or more sections are incomplete. Teachers must be told rather than handed a
  // silently truncated lesson plan.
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

  // Check if user has seen tutorial before
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasSeen = localStorage.getItem('hasSeenVideoTutorial');
      if (!hasSeen) {
        queueMicrotask(() => {
          setShowTutorial(true);
        });
      }
    }
  }, [toolId]);

  // Load from history if historyId is present
  useEffect(() => {
    const historyId = searchParams.get('historyId');
    if (historyId) {
      getGeneration(historyId).then((doc) => {
        if (doc) {
          setOutput(doc.output as Record<string, unknown>);
          setGenerationId(doc.id || historyId);
        }
      });
    }
  }, [searchParams]);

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

  const dismissTutorial = () => {
    localStorage.setItem('hasSeenVideoTutorial', 'true');
    setShowTutorial(false);
  };

  const handleSubmit = async (data: Record<string, unknown>) => {
    if (userData && userData.isVerified === false) {
      alert('Your teacher account is pending administrator verification. Please wait for an Admin or Sub-Admin to approve your account before generating materials.');
      return;
    }

    setIsLoading(true);
    setOutput(null);
    setLastInputs(data);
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

      let parsedOutput: Record<string, unknown> | null = null;
      setMobileTab('output');

      if (response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let accumulatedJsonString = '';

        // Re-parsing the whole accumulated string on every chunk is O(n^2) and janks the UI on
        // long documents, so the live preview only refreshes once enough new text has arrived
        // to be worth re-rendering.
        let lastPreviewLength = 0;
        const PREVIEW_GROWTH_CHARS = 2000;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          accumulatedJsonString += chunk;

          if (accumulatedJsonString.length - lastPreviewLength < PREVIEW_GROWTH_CHARS) continue;
          lastPreviewLength = accumulatedJsonString.length;

          const repaired = attemptJsonRepair(accumulatedJsonString);
          if (repaired && Object.keys(repaired).length > 0) {
            if (isPresentationPro) {
              setOutline(repaired as unknown as PresentationOutline);
            } else {
              setOutput(repaired);
            }
          }
        }

        try {
          parsedOutput = JSON.parse(accumulatedJsonString);
          setWasTruncated(false);
        } catch {
          // Valid JSON never needs repair, so reaching here means the stream ended mid-document.
          parsedOutput = attemptJsonRepair(accumulatedJsonString);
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
      }
    } catch (err: unknown) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to generate content. Please try again.';
      alert(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefine = async (customPrompt?: string) => {
    const promptToSend = customPrompt || refinementPrompt;
    if (!promptToSend.trim() || isRefining || !output) return;

    setIsRefining(true);
    setRefinementPrompt("");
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

      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId: tool.id,
          inputs: lastInputs,
          previousOutput: output,
          refinementPrompt: promptToSend,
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
          throw new Error(`Server error: ${response.statusText}`);
        }
      }

      let parsedOutput: Record<string, unknown> | null = null;
      if (response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let accumulatedJsonString = '';

        // Same growth-budgeted preview as the generation path; see the note there.
        let lastPreviewLength = 0;
        const PREVIEW_GROWTH_CHARS = 2000;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          accumulatedJsonString += chunk;

          if (accumulatedJsonString.length - lastPreviewLength < PREVIEW_GROWTH_CHARS) continue;
          lastPreviewLength = accumulatedJsonString.length;

          const repaired = attemptJsonRepair(accumulatedJsonString);
          if (repaired && Object.keys(repaired).length > 0) {
            setOutput(repaired);
          }
        }

        try {
          parsedOutput = JSON.parse(accumulatedJsonString);
          setWasTruncated(false);
        } catch {
          parsedOutput = attemptJsonRepair(accumulatedJsonString);
          setWasTruncated(true);
        }
      } else {
        parsedOutput = await response.json();
      }

      if (parsedOutput) {
        const sanitized = sanitizeLoopingText(parsedOutput) as Record<string, unknown>;
        setOutput(sanitized);
      }
    } catch (err: unknown) {
      console.error(err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to refine document.';
      alert(errorMessage);
    } finally {
      setIsRefining(false);
    }
  };

  function sanitizeLoopingText(val: unknown): unknown {
    if (typeof val === 'string') {
      let str = val;
      const listMatch = str.match(/((?:Or a|And a|Or an|And an|Or the|And the)\s+[^.!?]{1,35}){12,}/i);
      if (listMatch && listMatch.index !== undefined) {
        str = str.substring(0, listMatch.index).trim();
      }

      const sentences = str.split(/(?<=[.!?])\s+/);
      const cleanedSentences: string[] = [];
      let lastSentence = '';
      let repeatCount = 0;

      for (const sentence of sentences) {
        const trimmed = sentence.trim();
        if (trimmed === lastSentence && trimmed.length > 25) {
          repeatCount++;
          if (repeatCount >= 2) break;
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

    if (typeof val === 'object' && val !== null) {
      const cleanedObj: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        cleanedObj[k] = sanitizeLoopingText(v);
      }
      return cleanedObj;
    }

    return val;
  }

  function attemptJsonRepair(raw: string): Record<string, unknown> | null {
    try { 
      const parsed = JSON.parse(raw);
      return sanitizeLoopingText(parsed) as Record<string, unknown>;
    } catch { /* continue */ }
    try {
      let text = raw.trim();
      let inString = false;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (ch === '\\' && inString) { i++; continue; }
        if (ch === '"') inString = !inString;
      }
      if (inString) text += '"';
      text = text.replace(/,\s*"[^"]*"\s*:\s*"[^"]*$/, '');
      text = text.replace(/,\s*"[^"]*"\s*:\s*$/, '');
      text = text.replace(/,\s*"[^"]*$/, '');
      text = text.replace(/,\s*$/, '');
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
      return sanitizeLoopingText(parsed) as Record<string, unknown>;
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
      {/* Mobile Top Navigation Tabs */}
      <div className="md:hidden flex border-b border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-1 shrink-0 z-30">
        <button
          onClick={() => setMobileTab('form')}
          className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            mobileTab === 'form' 
              ? 'bg-white dark:bg-slate-800 text-[var(--lf-primary)] shadow-sm' 
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <span>📝</span> Prompt Form
        </button>
        <button
          onClick={() => setMobileTab('output')}
          className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 relative ${
            mobileTab === 'output' 
              ? 'bg-white dark:bg-slate-800 text-[var(--lf-primary)] shadow-sm' 
              : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <span>📄</span> Generated Document
          {(output || outline) && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>}
        </button>
      </div>

      {/* Sidebar Toggle Button on Desktop */}
      {sidebarCollapsed && (
        <button
          onClick={() => setSidebarCollapsed(false)}
          className="hidden md:flex absolute top-3 left-3 z-50 p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg hover:shadow-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-all group"
          title="Show sidebar"
        >
          <PanelLeftOpen className="w-4 h-4 text-slate-600 dark:text-slate-300 group-hover:text-[var(--lf-primary)] transition-colors" />
        </button>
      )}

      {/* Left Pane - Prompt Editor */}
      <div className={`border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex-col shrink-0 transition-all duration-300 ease-in-out overflow-hidden ${
        mobileTab === 'form' ? 'flex flex-1 md:flex-initial' : 'hidden md:flex'
      } ${
        sidebarCollapsed ? 'md:w-0 md:min-w-0 md:border-r-0' : 'w-full md:w-85 lg:w-95'
      }`}>
        <div className="p-5 overflow-y-auto flex-1 min-w-85">
          <div className="flex items-center justify-between mb-4">
            <Link href="/dashboard" className="inline-flex items-center text-xs font-semibold text-slate-400 hover:text-[var(--lf-primary)] transition-colors">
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

          {/* Explainer Video Accordion */}
          {videoSrc && (
            <div className={`mb-6 rounded-xl overflow-visible border border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-800/50 transition-all duration-300 ${showTutorial ? 'relative z-50 ring-4 ring-teal-500/80' : ''}`}>
              <details 
                className="group overflow-visible" 
                open={isExplainerOpen || (showTutorial && tutorialStep === 2)}
                onToggle={(e) => setIsExplainerOpen((e.target as HTMLDetailsElement).open)}
                onClick={() => {
                  if (showTutorial && tutorialStep === 1) {
                    setTutorialStep(2);
                  }
                }}
              >
                <summary className="px-4 py-3 flex justify-between items-center cursor-pointer list-none select-none relative">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-widest flex items-center">
                    <span className="w-2 h-2 rounded-full bg-[var(--lf-primary)] mr-2 animate-pulse"></span>
                    Short Explainer Video
                  </span>
                  <div className="flex items-center gap-2">
                    {showTutorial && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.preventDefault();
                          dismissTutorial();
                        }}
                        className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
                        title="Skip Tutorial"
                      >
                        Skip
                      </button>
                    )}
                    <span className="text-slate-400 group-open:rotate-180 transition-transform duration-200">▼</span>
                  </div>
                  
                  {/* Step 1 Tooltip with Cross Button */}
                  {showTutorial && tutorialStep === 1 && (
                    <div className="absolute top-full left-1/2 -translate-x-1/2 mt-4 w-72 bg-teal-600 text-white text-sm font-medium p-3.5 rounded-xl shadow-2xl text-center z-60 animate-bounce">
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-teal-600 rotate-45" />
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-xs uppercase tracking-wider text-teal-100">Tutorial Step 1 of 2</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            dismissTutorial();
                          }}
                          className="text-white hover:text-teal-200 p-0.5 rounded-full"
                          aria-label="Close tutorial"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      Click here to open the video explainer!
                    </div>
                  )}
                </summary>
                
                <div className="aspect-video w-full bg-slate-900 relative border-t border-slate-200 dark:border-slate-800 rounded-b-xl overflow-hidden">
                  <CustomVideoPlayer 
                    src={videoSrc} 
                    title={tool.name} 
                    onPlay={() => {
                      // Only dismiss the tutorial prompt overlay, do NOT close the video player
                      if (showTutorial) {
                        localStorage.setItem('hasSeenVideoTutorial', 'true');
                        setShowTutorial(false);
                      }
                    }} 
                  />
                  
                  {/* Step 2 Tooltip with Cross Button */}
                  {showTutorial && tutorialStep === 2 && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-60">
                      <div className="bg-teal-600 text-white text-sm font-medium p-4 rounded-xl shadow-2xl text-center mb-16 animate-bounce border-2 border-white/20 pointer-events-auto relative max-w-xs">
                        <button
                          type="button"
                          onClick={dismissTutorial}
                          className="absolute top-2 right-2 text-white hover:text-teal-200 p-0.5 rounded-full"
                          aria-label="Close tutorial"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <p className="font-bold text-xs uppercase tracking-wider text-teal-100 mb-1">Tutorial Step 2</p>
                        Click Play to watch how to use this tool!
                        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-teal-600 rotate-45 border-r-2 border-b-2 border-white/20" />
                      </div>
                    </div>
                  )}
                </div>
              </details>
            </div>
          )}

          {/* Tutorial Backdrop — click to dismiss */}
          {showTutorial && (
            <div 
              onClick={dismissTutorial}
              className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300 pointer-events-auto cursor-pointer"
              title="Click anywhere to dismiss tutorial"
            />
          )}

          {userData && userData.isVerified === false && (
            <div className="mb-5 p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl text-amber-800 dark:text-amber-300 text-xs flex items-start gap-3 shadow-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
              <div>
                <p className="font-bold">Verification Pending</p>
                <p className="mt-0.5 text-amber-700/90 dark:text-amber-400 leading-relaxed">
                  Your educator account has been registered and is currently awaiting verification by an administrator or sub-admin. Content generation is disabled until verified.
                </p>
              </div>
            </div>
          )}

          <DynamicForm
            tool={tool}
            onSubmit={handleSubmit}
            isLoading={isLoading || (userData?.isVerified === false)}
            userProfile={userProfile}
          />
        </div>

        {/* Refinement Area */}
        {output && (
          <div className="border-t border-slate-200 dark:border-slate-800 p-4 bg-slate-50 dark:bg-slate-950 shrink-0">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Continue the conversation...</p>
            <div className="flex gap-2">
              <input
                type="text"
                value={refinementPrompt}
                onChange={(e) => setRefinementPrompt(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleRefine(); }}
                placeholder="e.g. Add 3 more questions, make it simpler..."
                className="flex-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
              />
              <button
                onClick={() => handleRefine()}
                disabled={isRefining || !refinementPrompt.trim()}
                className="bg-[var(--lf-primary)] text-white rounded-lg px-3.5 py-2 flex items-center justify-center hover:bg-teal-700 disabled:opacity-50 transition-colors shadow-sm"
                aria-label="Send refinement"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right Pane - Fullscreen Document Editor */}
      <div className={`flex-1 flex-col min-w-0 bg-white dark:bg-slate-950 ${
        mobileTab === 'output' ? 'flex' : 'hidden md:flex'
      }`}>
        {(!output && !outline && (isLoading || isRefining)) ? (
          <div className="h-full flex items-center justify-center">
            <div className="animate-pulse flex flex-col items-center">
              <div className="w-12 h-12 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="mt-4 text-teal-700 dark:text-teal-400 font-bold tracking-wide uppercase text-sm">
                {isRefining ? 'Refining your content...' : isPresentationTool ? 'Designing your presentation...' : 'Forging your educational material...'}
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

              {wasTruncated && !isLoading && !isRefining && (
                <div className="no-print mx-4 mb-4 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 px-4 py-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="min-w-0 text-xs">
                    <p className="font-semibold text-amber-900 dark:text-amber-200">
                      This document stopped early and may be incomplete.
                    </p>
                    <p className="mt-0.5 text-amber-800 dark:text-amber-300">
                      Generation hit its length limit, so later sections may be missing or cut off.
                      Review the end of the document, or narrow the topic and generate again.
                    </p>
                  </div>
                  <button
                    onClick={() => setWasTruncated(false)}
                    className="ml-auto shrink-0 text-amber-500 hover:text-amber-700"
                    aria-label="Dismiss"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
            
            {/* Progress Bar Chunk Loader */}
            {(isLoading || isRefining) && (output || outline) && (
              <div className="sticky bottom-0 left-0 right-0 bg-gradient-to-t from-white via-white/90 to-transparent dark:from-slate-950 dark:via-slate-950/90 p-4 pt-8 flex justify-center pointer-events-none z-30">
                <div className="bg-white dark:bg-slate-900 shadow-2xl border border-teal-200 dark:border-teal-900/60 rounded-2xl p-3 px-5 flex flex-col gap-2 min-w-70 max-w-sm pointer-events-auto backdrop-blur-md">
                  <div className="flex items-center justify-between text-xs font-bold text-teal-800 dark:text-teal-300">
                    <span className="flex items-center gap-2">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-teal-600"></span>
                      </span>
                      Generating next section...
                    </span>
                    <span className="text-[10px] bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 px-2 py-0.5 rounded-full font-mono font-semibold">
                      AI Streaming
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden relative border border-slate-200/80 dark:border-slate-700/80">
                    <div className="h-full bg-gradient-to-r from-teal-600 via-teal-400 to-amber-400 rounded-full animate-[shimmer_1.5s_infinite] transition-all duration-300 w-full"
                         style={{
                           backgroundImage: 'linear-gradient(90deg, #0D9488 0%, #14B8A6 50%, #F59E0B 100%)',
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

export default function ToolPage({ params }: { params: Promise<{ toolId: string }> }) {
  const { toolId } = use(params);
  return <ToolView key={toolId} toolId={toolId} />;
}
