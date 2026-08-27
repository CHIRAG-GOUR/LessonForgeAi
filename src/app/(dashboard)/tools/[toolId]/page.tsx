"use client";

import { useEffect, useRef, useState, use } from 'react';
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
import { PresentationOutline, PresentationV2 } from '@/types/presentation-v2';
import { normalizeOutline } from '@/lib/presentation-pro/normalize-outline';
import { useAuth } from '@/lib/firebase/AuthContext';
import { getGeneration, saveGeneration } from '@/lib/firebase/firestore';
import { apiFetch } from '@/lib/api-client';
import { cn } from '@/lib/utils';
import { consumeEventStream } from '@/lib/streaming/protocol';
import { parsePartialJson } from '@/lib/streaming/partial-json';
import { normalizeOutput } from '@/lib/output/normalize';
import GenerationProgress, { humanizeKey } from '@/components/engine/GenerationProgress';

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

/**
 * Lists the document's top-level sections in the order the model writes them.
 * The response schema's property order is that order, so the checklist can be shown in full
 * before a single character has arrived.
 */
function schemaSectionOrder(schema: unknown): string[] {
  const properties = (schema as { properties?: Record<string, unknown> } | undefined)?.properties;
  if (!properties || typeof properties !== 'object') return [];
  return Object.keys(properties);
}

function sanitizeLoopingText(obj: unknown): unknown {
  if (typeof obj === 'string') {
    return obj.replace(/(.{15,})\1{3,}/g, '$1');
  }
  // A number the model ran away with parses to `Infinity`, and every renderer that prints a
  // count then puts "Infinity marks" — or a NaN SVG coordinate — on the page. Normalise it here,
  // once, rather than defending against it in each of the eleven renderers.
  if (typeof obj === 'number') {
    return Number.isFinite(obj) ? obj : 0;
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
  // A deck saved on a previous visit. Reopening from history used to return only the outline, so
  // every slide had to be generated again — minutes of waiting and real spend for work that had
  // already been done once.
  const [savedDeck, setSavedDeck] = useState<PresentationV2 | null>(null);
  const [isGeneratingSlides, setIsGeneratingSlides] = useState(false);
  const [lastInputs, setLastInputs] = useState<Record<string, unknown> | null>(null);
  const [refinementPrompt, setRefinementPrompt] = useState("");
  const [isRefining, setIsRefining] = useState(false);
  const [generationId, setGenerationId] = useState<string | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [showPromptEditor, setShowPromptEditor] = useState(false);
  const [selectedThemeId, setSelectedThemeId] = useState<ThemeId>('apple-keynote');
  const [wasTruncated, setWasTruncated] = useState(false);
  // Live build-out state: which sections have landed and how much text has arrived.
  const [streamedSections, setStreamedSections] = useState<string[]>([]);
  const [streamedChars, setStreamedChars] = useState(0);
  const [showVariantMenu, setShowVariantMenu] = useState(false);
  // Lets the teacher abandon a generation that is going nowhere instead of navigating away.
  const generationAbortRef = useRef<AbortController | null>(null);

  const cancelGeneration = () => {
    generationAbortRef.current?.abort();
    generationAbortRef.current = null;
  };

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
            if (doc.deck) setSavedDeck(doc.deck as unknown as PresentationV2);
            // For the Pro builder the stored output *is* the outline, and nothing was putting it
            // back into outline state — so reopening one from history rendered an empty page
            // regardless of what had been saved.
            if (doc.toolId === 'presentation-pro') {
              setOutline(normalizeOutline(doc.output));
            }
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

  if (!authLoading) {
    const isRootAdmin = user?.email && ['pa1@skillizee.io', 'pa2@skillizee.io', 'aarna@cambridgecourtgroup.com', 'tech@skillizee.io', 'pm@skillizee.io'].includes(user.email.toLowerCase());
    const isSuper = isRootAdmin || userData?.role === 'superadmin';

    if (tool.id === 'presentation-pro') {
      const allowedEmails = ['pa1@skillizee.io', 'pa2@skillizee.io', 'aarna@cambridgecourtgroup.com', 'tech@skillizee.io', 'pm@skillizee.io'];
      const userEmail = user?.email?.toLowerCase();
      const isProAllowed = (userEmail && allowedEmails.includes(userEmail)) || isSuper || (userData?.allowedTools && userData.allowedTools.includes('presentation-pro'));
      if (!isProAllowed) {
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
    } else if (!isSuper && userData?.allowedTools && !userData.allowedTools.includes(tool.id)) {
      return (
        <div className="flex flex-col items-center justify-center h-full w-full text-center p-8 bg-slate-50 dark:bg-slate-950">
          <div className="max-w-md">
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-2">Tool Not Assigned</h2>
            <p className="text-slate-500 mb-6">This tool ({tool.name}) has not been assigned to your account. Please contact your school administrator to request access.</p>
            <Link href="/dashboard" className="bg-[var(--lf-primary)] text-white px-6 py-2.5 rounded-xl font-medium hover:bg-teal-700 transition-colors">
              Return to Dashboard
            </Link>
          </div>
        </div>
      );
    }
  }

  const sectionOrder = schemaSectionOrder(tool.outputSchema);
  const missingSections = output ? sectionOrder.filter(key => !(key in output)) : [];
  const isPresentationTool = tool.id === 'presentation-generator';
  const isPresentationPro = tool.id === 'presentation-pro';
  const meta = TOOL_ICONS[tool.id] || { icon: BookOpen, color: 'text-teal-600', bg: 'bg-teal-50' };
  const ToolIcon = meta.icon;

  /**
   * Reads a generation stream, repainting the document as each section lands.
   *
   * Two gates keep the repaint rate sane without ever stalling it: the accumulated text must
   * have grown by a small character budget, and at least `MIN_REPAINT_GAP_MS` must have passed.
   * The character budget is small on purpose — the model emits roughly 250 characters per
   * chunk, so the old 2,000-character gate meant several seconds of frozen screen between
   * repaints.
   *
   * Deliberately *not* `requestAnimationFrame`: a browser suspends animation frames for a tab
   * that is not compositing, so coalescing onto one turned a backgrounded generation into a
   * single jump at the end — the exact behaviour this is meant to replace.
   */
  const consumeGeneration = async (
    body: ReadableStream<Uint8Array>,
    apply: (doc: Record<string, unknown>) => void
  ) => {
    const PREVIEW_GROWTH_CHARS = 240;
    const MIN_REPAINT_GAP_MS = 60;

    let lastPreviewLength = 0;
    let lastPaintedAt = 0;
    let latest: Record<string, unknown> | null = null;

    const paint = (doc: Record<string, unknown>) => {
      latest = doc;
      lastPaintedAt = Date.now();
      apply(doc);
      setStreamedSections(Object.keys(doc));
    };

    const result = await consumeEventStream(body, (accumulated) => {
      setStreamedChars(accumulated.length);
      if (accumulated.length - lastPreviewLength < PREVIEW_GROWTH_CHARS) return;
      if (Date.now() - lastPaintedAt < MIN_REPAINT_GAP_MS) return;
      lastPreviewLength = accumulated.length;

      const partial = normalizeOutput(tool.id, parsePartialJson(accumulated));
      if (!partial || Object.keys(partial).length === 0) return;
      paint(partial);
    });

    // The tail of the stream can fall inside the throttle window; make sure the last state the
    // parser produced is on screen before the caller swaps in the fully-parsed document.
    if (latest) setStreamedSections(Object.keys(latest));
    return result;
  };

  const handleSubmit = async (data: Record<string, unknown>) => {
    if (userData && userData.isVerified === false) {
      alert('Your teacher account is pending administrator verification. Please wait for an Admin or Sub-Admin to approve your account before generating materials.');
      return;
    }

    setIsLoading(true);
    setOutput(null);
    setStreamedSections([]);
    setStreamedChars(0);
    setWasTruncated(false);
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
        // The board travels as its own field rather than inside `inputs`: it is not a prompt
        // input, it selects which curriculum the document is anchored against.
        : {
            toolId: tool.id,
            inputs: data,
            board: data.board ?? userProfile?.board ?? null,
            preContext,
            teacherName,
            classesTaught
          };

      const controller = new AbortController();
      generationAbortRef.current = controller;

      const response = await apiFetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiBody),
        signal: controller.signal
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
        const result = await consumeGeneration(response.body, (partial) => {
          if (isPresentationPro) {
            setOutline(normalizeOutline(partial));
          } else {
            setOutput(partial);
          }
        });

        if (result.error) throw new Error(result.error);

        try {
          parsedOutput = JSON.parse(result.text);
          setWasTruncated(result.truncated);
        } catch {
          parsedOutput = parsePartialJson(result.text);
          setWasTruncated(true);
        }
      } else {
        parsedOutput = await response.json();
      }

      if (parsedOutput) {
        const sanitized = normalizeOutput(
          tool.id,
          sanitizeLoopingText(parsedOutput) as Record<string, unknown>
        );
        if (isPresentationPro) {
          setOutline(normalizeOutline(sanitized));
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
      // Cancelling is a deliberate act, not a failure — whatever streamed in so far stays on
      // screen and stays editable.
      if (err instanceof DOMException && err.name === 'AbortError') {
        setWasTruncated(true);
      } else {
        const anyErr = err as { message?: string };
        console.error(err);
        alert(anyErr.message || 'Generation failed. Please try again.');
      }
    } finally {
      generationAbortRef.current = null;
      setIsLoading(false);
    }
  };

  const handleRefine = async (customPrompt?: string) => {
    const promptToSend = customPrompt || refinementPrompt;
    if (!promptToSend.trim() || !lastInputs) return;

    setIsRefining(true);
    setStreamedSections([]);
    setStreamedChars(0);
    try {
      const controller = new AbortController();
      generationAbortRef.current = controller;

      const response = await apiFetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId: tool.id,
          inputs: lastInputs,
          board: lastInputs?.board ?? userProfile?.board ?? null,
          previousOutput: output,
          refinementPrompt: promptToSend
        }),
        signal: controller.signal
      });

      if (!response.ok) throw new Error('Refinement failed');

      // `/api/generate` answers with the same newline-framed event stream as a first
      // generation. Reading it with `response.json()` threw on the very first heartbeat frame,
      // which is why every refinement reported failure — decode the frames instead, and repaint
      // the document as the revision streams in.
      if (!response.body) throw new Error('Refinement returned an empty response');

      const result = await consumeGeneration(response.body, (partial) => {
        if (isPresentationPro) {
          setOutline(normalizeOutline(partial));
        } else {
          setOutput(partial);
        }
      });
      if (result.error) throw new Error(result.error);

      let refined: Record<string, unknown> | null;
      try {
        refined = JSON.parse(result.text);
        setWasTruncated(result.truncated);
      } catch {
        refined = parsePartialJson(result.text);
        setWasTruncated(true);
      }
      if (!refined) throw new Error('Refinement returned an unreadable document');

      const sanitized = normalizeOutput(
        tool.id,
        sanitizeLoopingText(refined) as Record<string, unknown>
      );
      if (isPresentationPro) {
        setOutline(normalizeOutline(sanitized));
      } else {
        setOutput(sanitized);
      }
      if (!customPrompt) setRefinementPrompt("");
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        console.error(err);
        const message = err instanceof Error ? err.message : 'Refinement failed. Please try again.';
        alert(message);
      }
    } finally {
      generationAbortRef.current = null;
      setIsRefining(false);
    }
  };

  /**
   * Finishes a document that was cut short — by the token ceiling, by the loop guard, or by the
   * teacher pressing Stop.
   *
   * The truncation banner used to just tell the teacher to write their own refinement prompt,
   * which meant knowing which sections the schema expected and which never arrived. The gap is
   * computable: compare the schema's field list against what actually came back.
   */
  const handleContinue = async () => {
    if (!output) return;
    const present = new Set(Object.keys(output));
    const missing = sectionOrder.filter(key => !present.has(key));

    const instruction = missing.length
      ? `The document is incomplete. Complete it by writing these missing sections in full: ` +
        `${missing.join(', ')}. Keep every existing section exactly as it is, word for word.`
      : `The document was cut off mid-way. Finish any section that ends abruptly or is thinner ` +
        `than it should be, and keep every complete section exactly as it is, word for word.`;

    await handleRefine(instruction);
  };

  /**
   * Derivative versions of a finished document.
   *
   * These are the two things teachers rebuild by hand today: a parallel paper so two sections of
   * the same class cannot copy from each other, and the same material pitched up or down for the
   * range of readers in one room. Both are the existing document plus a constraint, so they run
   * through the same refinement path — the original stays in History, and the variant takes over
   * the editor.
   */
  const VARIANTS: { id: string; label: string; hint: string; instruction: string }[] = [
    {
      id: 'parallel',
      label: 'Parallel version (Set B)',
      hint: 'Same skills, different questions',
      instruction:
        'Produce a PARALLEL VERSION of this document for a second group of students. Assess exactly ' +
        'the same objectives, skills and difficulty, but change every specific: use different numbers, ' +
        'names, contexts, examples and scenarios, and reorder the questions. A student who has seen ' +
        'the original must not be able to reuse any answer. Keep the structure, section headings, ' +
        'question count and mark allocation identical. Retitle the document as "Set B".'
    },
    {
      id: 'support',
      label: 'Support tier',
      hint: 'Lower reading level, more scaffolding',
      instruction:
        'Rewrite this document as a SUPPORT TIER version for students working below grade level. ' +
        'Lower the reading level by roughly two years: shorter sentences, everyday vocabulary, and a ' +
        'glossed term the first time any technical word appears. Break multi-step tasks into numbered ' +
        'steps, add a worked example before each new task type, and add sentence starters where ' +
        'students must write. Assess the same objectives — do not remove content or lower the ' +
        'expectations, only the barriers to reaching them. Retitle the document as "Support Tier".'
    },
    {
      id: 'extension',
      label: 'Extension tier',
      hint: 'Greater challenge for advanced students',
      instruction:
        'Rewrite this document as an EXTENSION TIER version for students working above grade level. ' +
        'Keep the same objectives but raise the cognitive demand: prefer analysis, evaluation and ' +
        'creation over recall, remove scaffolds that give the method away, add at least one open-ended ' +
        'task with more than one defensible answer, and add a question that connects this topic to ' +
        'another discipline. Retitle the document as "Extension Tier".'
    }
  ];

  const [variantNotice, setVariantNotice] = useState<string | null>(null);

  const handleMakeVariant = async (variantId: string) => {
    const variant = VARIANTS.find(item => item.id === variantId);
    if (!variant || !output) return;
    const originalTitle = typeof output.title === 'string' ? output.title : 'the original';
    setShowVariantMenu(false);
    await handleRefine(variant.instruction);
    setVariantNotice(`${variant.label} created. "${originalTitle}" is saved in your History.`);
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
      <div className={cn(
        'flex-1 w-full py-6 space-y-6',
        // A generated deck gets the window. Every other tool produces a document, which reads
        // badly at full width, so those keep the measure.
        isPresentationPro && (outline || savedDeck)
          ? 'px-3 md:px-6'
          : 'max-w-6xl mx-auto px-4 md:px-8'
      )}>
        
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

        {/* LIVE BUILD-OUT PANEL — shown until the first section lands */}
        {(!output && !outline && (isLoading || isRefining)) ? (
          <div className="py-16 flex items-center justify-center">
            <GenerationProgress
              sections={sectionOrder}
              completed={streamedSections}
              charCount={streamedChars}
              onCancel={cancelGeneration}
              label={
                isRefining
                  ? 'Refining your document'
                  : isPresentationTool
                    ? 'Designing your slide deck'
                    : 'Forging your document'
              }
            />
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
          <div className={cn(
            'space-y-6',
            isPresentationPro && (outline || savedDeck) ? 'w-full' : 'max-w-5xl mx-auto'
          )}>

            {/* Still streaming — keep the checklist in view above the growing document */}
            {(isLoading || isRefining) && (
              <div className="no-print rounded-2xl border border-teal-200/70 dark:border-teal-900/70 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md p-4 shadow-2xs">
                <GenerationProgress
                  sections={sectionOrder}
                  completed={streamedSections}
                  charCount={streamedChars}
                  onCancel={cancelGeneration}
                  label={isRefining ? 'Refining your document' : 'Forging your document'}
                />
              </div>
            )}
            
            {/* Output Component */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-2.5 sm:p-5 md:p-8 shadow-sm">
              {/* A generation reopened with a saved deck goes straight to the deck. Sending it to
                  the outline editor instead would leave the only way forward a "Generate Slides"
                  button that rebuilds everything already saved — which is the cost the saving was
                  there to avoid. */}
              {isPresentationPro && savedDeck && outline ? (
                <PresentationProRenderer outline={outline} selectedThemeId={selectedThemeId} toolId={tool.id} inputs={lastInputs} generationId={generationId} savedDeck={savedDeck} />
              ) : isPresentationPro && outline && !isGeneratingSlides ? (
                <OutlineEditor 
                  outline={outline}
                  selectedThemeId={selectedThemeId}
                  onThemeSelect={setSelectedThemeId}
                  onUpdate={setOutline} 
                  onGenerateSlides={() => setIsGeneratingSlides(true)} 
                />
              ) : isPresentationPro && outline && isGeneratingSlides ? (
                <PresentationProRenderer outline={outline} selectedThemeId={selectedThemeId} toolId={tool.id} inputs={lastInputs} generationId={generationId} savedDeck={savedDeck} />
              ) : isPresentationTool && output ? (
                <PresentationRenderer data={output} generationId={generationId} toolId={tool.id} inputs={lastInputs} />
              ) : (
                <OutputRenderer data={output} onRefineSection={(prompt) => handleRefine(prompt)} autoFactCheck={!!tool.autoFactCheck} toolId={tool.id} inputs={lastInputs} generationId={generationId} isStreaming={isLoading || isRefining} userProfile={userProfile} />
              )}

              {wasTruncated && !isLoading && !isRefining && (
                <div className="no-print mt-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 px-4 py-3 text-xs">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-amber-900 dark:text-amber-200">
                      This document stopped early.
                    </p>
                    <p className="mt-0.5 text-amber-800 dark:text-amber-300">
                      {missingSections.length > 0
                        ? `Still missing: ${missingSections.map(humanizeKey).join(', ')}.`
                        : 'One or more sections may be cut off mid-sentence.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleContinue}
                    className="shrink-0 self-center inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 font-bold text-white shadow-2xs transition-colors hover:bg-amber-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Finish it
                  </button>
                </div>
              )}
            </div>

            {/* Variant notice */}
            {variantNotice && (
              <div className="no-print flex items-start gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs dark:border-teal-800 dark:bg-teal-950/40">
                <Layers className="mt-0.5 h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400" />
                <p className="flex-1 text-teal-900 dark:text-teal-200">{variantNotice}</p>
                <button type="button" onClick={() => setVariantNotice(null)} aria-label="Dismiss">
                  <X className="h-3.5 w-3.5 text-teal-500" />
                </button>
              </div>
            )}

            {/* Bottom Floating Refinement Bar */}
            <div className="sticky bottom-4 z-20 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3 shadow-xl flex items-center gap-3">
              {/* Derivative versions of this document */}
              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setShowVariantMenu(!showVariantMenu)}
                  disabled={isRefining}
                  title="Create a parallel paper or a tiered version of this document"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 transition-colors hover:border-teal-400 hover:text-teal-700 disabled:opacity-50"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Variants</span>
                </button>

                {showVariantMenu && (
                  <div className="absolute bottom-full left-0 mb-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
                    {VARIANTS.map(variant => (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => handleMakeVariant(variant.id)}
                        className="block w-full px-4 py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">{variant.label}</span>
                        <span className="block text-[10px] text-slate-400">{variant.hint}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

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
