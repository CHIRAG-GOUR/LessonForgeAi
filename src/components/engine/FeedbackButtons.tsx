"use client";

import { useEffect, useState } from "react";
import { ThumbsUp, ThumbsDown } from "lucide-react";
import { apiFetch } from "@/lib/api-client";

type Sentiment = "like" | "dislike" | null;

interface FeedbackButtonsProps {
  toolId: string;
  inputs: Record<string, unknown> | null | undefined;
  generationId?: string | null;
  className?: string;
}

/**
 * Thumbs up/down on a piece of generated content. Feeds the per-user preference profile that
 * personalizes tool ranking on the dashboard — clicking the same sentiment again un-votes it.
 */
export default function FeedbackButtons({ toolId, inputs, generationId, className = "" }: FeedbackButtonsProps) {
  const [sentiment, setSentiment] = useState<Sentiment>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    // Defer the reset out of the synchronous effect body to avoid cascading renders.
    queueMicrotask(() => {
      if (cancelled) return;
      setLoaded(false);
      setSentiment(null);
    });
    if (!toolId) return;

    const params = new URLSearchParams({ toolId });
    if (generationId) params.set("generationId", generationId);
    if (inputs) params.set("inputs", JSON.stringify(inputs));

    apiFetch(`/api/feedback?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setSentiment(data.sentiment ?? null);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolId, generationId, JSON.stringify(inputs || {})]);

  const vote = async (next: "like" | "dislike") => {
    if (isBusy || !toolId) return;
    setIsBusy(true);
    const previous = sentiment;
    // Optimistic update: same click toggles off, opposite click switches.
    setSentiment(previous === next ? null : next);
    try {
      const res = await apiFetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toolId, inputs: inputs || {}, generationId: generationId || null, sentiment: next }),
      });
      if (!res.ok) throw new Error("Feedback request failed");
      const data = await res.json();
      setSentiment(data.sentiment ?? null);
    } catch {
      setSentiment(previous); // roll back on failure
    } finally {
      setIsBusy(false);
    }
  };

  if (!toolId) return null;

  return (
    <div className={`no-print flex items-center gap-1 ${className}`} title="Help us recommend better content for you">
      <button
        type="button"
        onClick={() => vote("like")}
        disabled={isBusy || !loaded}
        aria-pressed={sentiment === "like"}
        className={`inline-flex items-center justify-center h-8 w-8 rounded-md border transition-colors disabled:opacity-50 ${
          sentiment === "like"
            ? "bg-emerald-50 border-emerald-300 text-emerald-600 dark:bg-emerald-950/40 dark:border-emerald-700"
            : "border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
        }`}
        title="I like this"
      >
        <ThumbsUp className="w-3.5 h-3.5" fill={sentiment === "like" ? "currentColor" : "none"} />
      </button>
      <button
        type="button"
        onClick={() => vote("dislike")}
        disabled={isBusy || !loaded}
        aria-pressed={sentiment === "dislike"}
        className={`inline-flex items-center justify-center h-8 w-8 rounded-md border transition-colors disabled:opacity-50 ${
          sentiment === "dislike"
            ? "bg-rose-50 border-rose-300 text-rose-600 dark:bg-rose-950/40 dark:border-rose-700"
            : "border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
        }`}
        title="Not for me"
      >
        <ThumbsDown className="w-3.5 h-3.5" fill={sentiment === "dislike" ? "currentColor" : "none"} />
      </button>
    </div>
  );
}
