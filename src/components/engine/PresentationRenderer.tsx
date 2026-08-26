"use client";

import React, { useState, useEffect, useRef } from "react";
import { parseImageSource } from "@/lib/images/source";
import { Download, Plus, Trash2, Loader2, RefreshCw, Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, Maximize2, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ImageGenerationProgress } from "@/components/engine/ImageGenerationProgress";
import { apiFetch } from '@/lib/api-client';
import { fetchInlineAssets } from '@/lib/export/document';
import { imageLimiter, withRetry, assertRetryable } from '@/lib/concurrency';
import FeedbackButtons from '@/components/engine/FeedbackButtons';

// ─── Interfaces & Types ───

export interface SlideStats {
  value: string;
  label: string;
}

export interface SlideTimelineItem {
  year: string;
  event: string;
}

export interface SlideProcessStep {
  step?: string;
  title: string;
  description: string;
}

export interface SlideComparisonItem {
  heading: string;
  points?: string[];
}

export interface SlideItem {
  layoutType: string;
  title?: string;
  subtitle?: string;
  body?: string;
  summaryContent?: string;
  detailedContent?: string;
  bullets?: string[];
  imagePrompt?: string;
  imageUrl?: string;
  imagePosition?: string;
  speakerNotes?: string;
  isGeneratingImage?: boolean;
  imageProgress?: number;
  imageStage?: string;
  isCached?: boolean;
  needsImage?: boolean;
  quoteText?: string;
  quoteAttribution?: string;
  stats?: SlideStats[];
  timelineItems?: SlideTimelineItem[];
  processSteps?: SlideProcessStep[];
  comparisonItems?: SlideComparisonItem[];
  [key: string]: unknown;
}

export interface PresentationTheme {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  surfaceColor?: string;
  textColor: string;
  mutedTextColor: string;
  fontFamily?: string;
  headingFontFamily?: string;
  mood?: string;
  [key: string]: unknown;
}

export interface PresentationData {
  title?: string;
  artStyle?: string;
  theme?: PresentationTheme;
  template?: string;
  slides?: SlideItem[];
  [key: string]: unknown;
}

// ─── Slide Image Container with Dynamic Progress ───

function SlideImageContainer({ slide, theme, className = "w-full h-full object-cover", isBackground = false }: { slide: SlideItem; theme: PresentationTheme; className?: string; isBackground?: boolean }) {
  if (slide.isGeneratingImage) {
    return (
      <div className={`w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 ${isBackground ? 'absolute inset-0' : ''}`}>
        <ImageGenerationProgress
          progress={slide.imageProgress || 20}
          stage={slide.imageStage || 'Searching School Asset Vault...'}
          isCached={slide.isCached}
        />
      </div>
    );
  }

  if (slide.imageUrl && slide.imageUrl !== 'failed') {
    return (
      <div className="relative w-full h-full group overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={slide.imageUrl}
          alt=""
          className={className}
          loading="lazy"
          decoding="async"
          onError={retryImageOnce}
        />
        {slide.isCached ? (
          <span className="absolute bottom-3 left-3 bg-emerald-950/80 backdrop-blur-md text-emerald-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1 shadow-lg pointer-events-none z-20">
            ⚡ Reused from School Vault
          </span>
        ) : (
          <span className="absolute bottom-3 left-3 bg-indigo-950/80 backdrop-blur-md text-indigo-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-indigo-500/30 flex items-center gap-1 shadow-lg pointer-events-none z-20">
            ✨ Saved to School Vault
          </span>
        )}
      </div>
    );
  }

  return <div className="w-full h-full bg-slate-100 dark:bg-slate-800 opacity-60" style={{ background: isBackground ? theme.secondaryColor : undefined }} />;
}

/**
 * Retries a slide picture once after a transient connection failure.
 *
 * Vault images are around 600 KB each, so opening a ten-slide deck asks the browser for several
 * megabytes at once and the odd connection gets dropped — `ERR_CONNECTION_CLOSED` — leaving a
 * permanently blank frame on a picture that is perfectly fine on the server. One retry with a
 * cache-busting parameter recovers it; a second failure is left alone rather than looping.
 */
function retryImageOnce(event: React.SyntheticEvent<HTMLImageElement>) {
  const img = event.currentTarget;
  if (img.dataset.lfRetried) return;
  img.dataset.lfRetried = '1';
  const src = img.src;
  setTimeout(() => {
    img.src = `${src}${src.includes('?') ? '&' : '?'}lfRetry=1`;
  }, 600);
}

// ─── Slide Layout Components ───

function HeroSlide({ slide, theme, template, onEdit }: { slide: SlideItem; theme: PresentationTheme; template?: string; onEdit?: (field: string, val: unknown) => void }) {
  const t = template || 'default';

  if (['browser', 'split-screen', 'sidebar-left', 'creative-split', 'app-mockup', 'dashboard', 'photo-split'].includes(t)) {
    const isSplit = ['split-screen', 'creative-split', 'photo-split'].includes(t);
    return (
      <div className="absolute inset-0 flex bg-white">
        <div className={`${isSplit ? 'w-1/2' : 'w-[40%]'} h-full flex flex-col justify-center p-12 z-10 relative`} style={{ background: t === 'creative-split' ? theme.secondaryColor : theme.primaryColor }}>
          <h1 className={`${isSplit ? 'text-5xl md:text-6xl' : 'text-4xl md:text-5xl'} font-black text-white mb-4 leading-tight drop-shadow-md`} style={{ fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
          {slide.subtitle && <p className="text-xl text-white/80 font-light" contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('subtitle', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.subtitle || '' }} />}
        </div>
        <div className={`${isSplit ? 'w-1/2' : 'w-[60%]'} h-full relative overflow-hidden`}>
          <SlideImageContainer slide={slide} theme={theme} />
        </div>
      </div>
    );
  }

  if (['sidebar-right', 'corporate-right', 'bold-center', 'clean-split'].includes(t)) {
    const isSplit = t === 'clean-split';
    return (
      <div className="absolute inset-0 flex bg-white">
        <div className={`${isSplit ? 'w-1/2' : 'w-[60%]'} h-full relative overflow-hidden`}>
          <SlideImageContainer slide={slide} theme={theme} />
        </div>
        <div className={`${isSplit ? 'w-1/2' : 'w-[40%]'} h-full flex flex-col justify-center p-12 z-10 relative`} style={{ background: theme.primaryColor }}>
          <h1 className={`${isSplit ? 'text-5xl md:text-6xl' : 'text-4xl md:text-5xl'} font-black text-white mb-4 leading-tight drop-shadow-md text-right`} style={{ fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
          {slide.subtitle && <p className="text-xl text-white/80 font-light text-right" contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('subtitle', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.subtitle || '' }} />}
        </div>
      </div>
    );
  }

  if (['diagonal', 'medical', 'bottom-bar', 'elegant-card', 'magazine-card', 'floating-box', 'organic-flow'].includes(t)) {
    const isCard = ['elegant-card', 'magazine-card', 'floating-box'].includes(t);
    return (
      <div className="absolute inset-0 flex flex-col justify-end bg-slate-900">
        <div className="absolute inset-0 overflow-hidden">
          <SlideImageContainer slide={slide} theme={theme} isBackground={true} className="w-full h-full object-cover opacity-80" />
        </div>
        <div className={`relative z-10 w-full ${isCard ? 'bg-white/95 backdrop-blur-md p-12 m-8 rounded-2xl shadow-2xl max-w-4xl self-center text-center' : 'bg-white p-10 shadow-[0_-10px_40px_rgba(0,0,0,0.15)] h-[40%] flex flex-col justify-center'}`}>
          <h1 className={`${isCard ? 'text-5xl md:text-6xl text-center' : 'text-4xl md:text-5xl text-left'} font-black mb-4 leading-tight`} style={{ color: theme.primaryColor, fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
          {slide.subtitle && <p className={`text-xl font-light ${isCard ? 'text-center' : 'text-left'}`} style={{ color: theme.textColor }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('subtitle', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.subtitle || '' }} />}
        </div>
      </div>
    );
  }

  if (['top-bar', 'tech-hud', 'gallery', 'luxe-minimal'].includes(t)) {
    return (
      <div className="absolute inset-0 flex flex-col bg-slate-900">
        <div className="absolute inset-0 top-[30%] overflow-hidden">
          <SlideImageContainer slide={slide} theme={theme} isBackground={true} className="w-full h-full object-cover opacity-80" />
        </div>
        <div className="relative z-10 w-full bg-white p-8 h-[30%] flex flex-col justify-center shadow-lg border-b-8" style={{ borderColor: theme.accentColor }}>
          <h1 className="text-4xl md:text-5xl font-black mb-2 leading-tight text-right" style={{ color: theme.primaryColor, fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
          {slide.subtitle && <p className="text-xl font-light text-right" style={{ color: theme.textColor }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('subtitle', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.subtitle || '' }} />}
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 flex flex-col justify-center items-center text-center p-12 overflow-hidden" style={{ background: `linear-gradient(135deg, ${theme.primaryColor}, ${theme.secondaryColor})` }}>
      <SlideImageContainer slide={slide} theme={theme} isBackground={true} className="absolute inset-0 w-full h-full object-cover opacity-30" />
      <div className="relative z-10">
        <h1 className="text-5xl md:text-6xl font-black text-white mb-4 drop-shadow-lg leading-tight" style={{ fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
        {slide.subtitle && <p className="text-xl md:text-2xl text-white/80 font-light" contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('subtitle', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.subtitle || '' }} />}
      </div>
    </div>
  );
}

function SectionSlide({ slide, theme, template, onEdit }: { slide: SlideItem; theme: PresentationTheme; template?: string; onEdit?: (field: string, val: unknown) => void }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center p-12" style={{ background: template === 'split-screen' || template === 'browser' ? theme.secondaryColor : theme.primaryColor }}>
      <div className="text-center z-10 relative">
        <div className="w-16 h-1 mx-auto mb-6" style={{ background: theme.accentColor }} />
        <h2 className="text-4xl md:text-5xl font-bold text-white drop-shadow-md" style={{ fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
        {slide.subtitle && <p className="text-lg text-white/70 mt-4" contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('subtitle', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.subtitle || '' }} />}
      </div>
    </div>
  );
}

function ContentImageSlide({ slide, theme, showDetailedMode, template, onEdit }: { slide: SlideItem; theme: PresentationTheme; showDetailedMode?: boolean; template?: string; onEdit?: (field: string, val: unknown) => void }) {
  const isRight = slide.imagePosition !== 'left';
  const mainContent = showDetailedMode ? slide.detailedContent : (slide.summaryContent || slide.body);
  const t = template || 'default';

  if (['browser', 'split-screen', 'sidebar-left', 'sidebar-right', 'creative-split', 'corporate-right', 'bold-center', 'clean-split', 'app-mockup', 'dashboard'].includes(t)) {
    const isSidebarRight = ['sidebar-right', 'corporate-right'].includes(t);
    const forceRight = isSidebarRight ? true : isRight;
    const forceLeft = ['sidebar-left', 'browser', 'app-mockup'].includes(t) ? false : forceRight;
    const isSplit = ['split-screen', 'creative-split', 'clean-split'].includes(t);

    return (
      <div className="absolute inset-0 flex bg-white" style={{ background: theme.backgroundColor }}>
        <div className={`${isSplit ? 'w-1/2' : 'w-[35%]'} p-10 flex flex-col justify-center ${forceLeft ? 'order-1' : 'order-2'} relative z-10`}>
          <h2 className="text-3xl font-bold mb-6 leading-tight" style={{ color: theme.textColor, fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
          {mainContent && <p className="text-base mb-6 overflow-y-auto max-h-[60%] leading-relaxed" style={{ color: theme.mutedTextColor }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit(showDetailedMode ? 'detailedContent' : (slide.summaryContent ? 'summaryContent' : 'body'), e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: mainContent || '' }} />}
          {!showDetailedMode && slide.bullets?.map((b: string, i: number) => (
            <div key={i} className="flex items-start gap-3 mb-3">
              <div className="w-2 h-2 rounded-full mt-2 shrink-0" style={{ background: theme.accentColor }} />
              <span style={{ color: theme.textColor }} className="text-sm font-medium" contentEditable suppressContentEditableWarning onBlur={(e) => { if(onEdit && slide.bullets) { const newBullets = [...slide.bullets]; newBullets[i] = e.currentTarget.innerHTML; onEdit('bullets', newBullets); } }} dangerouslySetInnerHTML={{ __html: b }} />
            </div>
          ))}
        </div>
        <div className={`${isSplit ? 'w-1/2' : 'w-[65%]'} ${forceLeft ? 'order-2' : 'order-1'} bg-slate-100 flex items-center justify-center relative shadow-inner overflow-hidden`}>
          <SlideImageContainer slide={slide} theme={theme} />
        </div>
      </div>
    );
  }

  if (['diagonal', 'medical', 'bottom-bar', 'elegant-card', 'tech-hud', 'top-bar', 'magazine-card', 'floating-box', 'organic-flow', 'gallery', 'luxe-minimal'].includes(t)) {
    const isTop = ['tech-hud', 'top-bar', 'gallery'].includes(t);
    return (
      <div className={`absolute inset-0 p-12 flex flex-col ${isTop ? 'justify-end' : 'justify-start'}`} style={{ background: theme.backgroundColor }}>
        <div className={`w-full mb-8 relative z-10 ${isTop ? 'order-2 mt-8 mb-0' : 'order-1'}`}>
          <h2 className="text-4xl font-bold border-l-8 pl-5 py-1" style={{ color: theme.textColor, borderColor: theme.accentColor, fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
        </div>
        <div className={`flex-1 flex gap-10 relative z-10 ${isTop ? 'order-1' : 'order-2'}`}>
          <div className="w-1/2 flex flex-col justify-center">
            {mainContent && <p className="text-base mb-6 leading-relaxed" style={{ color: theme.mutedTextColor }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit(showDetailedMode ? 'detailedContent' : (slide.summaryContent ? 'summaryContent' : 'body'), e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: mainContent || '' }} />}
            {!showDetailedMode && slide.bullets?.map((b: string, i: number) => (
              <div key={i} className="flex items-start gap-3 mb-3 bg-white p-4 shadow-sm rounded-xl border border-slate-100 transition-all hover:shadow-md">
                <div className="w-3 h-3 rounded-sm mt-1 shrink-0" style={{ background: theme.primaryColor }} />
                <span style={{ color: theme.textColor }} className="text-sm font-medium" contentEditable suppressContentEditableWarning onBlur={(e) => { if(onEdit && slide.bullets) { const newBullets = [...slide.bullets]; newBullets[i] = e.currentTarget.innerHTML; onEdit('bullets', newBullets); } }} dangerouslySetInnerHTML={{ __html: b }} />
              </div>
            ))}
          </div>
          <div className="w-1/2 relative rounded-2xl overflow-hidden shadow-2xl border-6 border-white bg-slate-100">
            <SlideImageContainer slide={slide} theme={theme} />
          </div>
        </div>
      </div>
    );
  }

  if (['circle-mask', 'magazine', 'playful-blocks', 'chalkboard', 'dark-mode', 'neon-glow'].includes(t)) {
    const isCircle = ['circle-mask', 'magazine'].includes(t);
    return (
      <div className="absolute inset-0 flex flex-col p-12" style={{ background: theme.backgroundColor }}>
        <h2 className="text-4xl font-black mb-8 text-center" style={{ color: theme.textColor, fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
        <div className="flex flex-1 items-center gap-12">
          <div className={`${isCircle ? 'w-1/2 aspect-square rounded-full' : 'w-[40%] h-full rounded-3xl'} overflow-hidden shadow-2xl relative bg-slate-100`}>
            <SlideImageContainer slide={slide} theme={theme} />
          </div>
          <div className="flex-1 flex flex-col justify-center">
            {mainContent && <p className="text-lg mb-6 leading-relaxed" style={{ color: theme.mutedTextColor }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit(showDetailedMode ? 'detailedContent' : (slide.summaryContent ? 'summaryContent' : 'body'), e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: mainContent || '' }} />}
            {!showDetailedMode && slide.bullets?.map((b: string, i: number) => (
              <div key={i} className="flex items-center gap-4 mb-4">
                <div className="w-4 h-4 rounded-full shrink-0" style={{ background: theme.primaryColor }} />
                <span style={{ color: theme.textColor }} className="text-base font-semibold" contentEditable suppressContentEditableWarning onBlur={(e) => { if(onEdit && slide.bullets) { const newBullets = [...slide.bullets]; newBullets[i] = e.currentTarget.innerHTML; onEdit('bullets', newBullets); } }} dangerouslySetInnerHTML={{ __html: b }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 flex bg-white" style={{ background: theme.backgroundColor }}>
      <div className={`w-1/2 p-10 flex flex-col justify-center ${isRight ? 'order-1' : 'order-2'}`}>
        <h2 className="text-3xl font-bold mb-4" style={{ color: theme.textColor, fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
        {mainContent && <p className="text-base mb-4 overflow-y-auto max-h-[60%]" style={{ color: theme.mutedTextColor }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit(showDetailedMode ? 'detailedContent' : (slide.summaryContent ? 'summaryContent' : 'body'), e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: mainContent || '' }} />}
        {!showDetailedMode && slide.bullets?.map((b: string, i: number) => (
          <div key={i} className="flex items-start gap-3 mb-2">
            <div className="w-2 h-2 rounded-full mt-2 shrink-0" style={{ background: theme.accentColor }} />
            <span style={{ color: theme.textColor }} className="text-sm" contentEditable suppressContentEditableWarning onBlur={(e) => { if(onEdit && slide.bullets) { const newBullets = [...slide.bullets]; newBullets[i] = e.currentTarget.innerHTML; onEdit('bullets', newBullets); } }} dangerouslySetInnerHTML={{ __html: b }} />
          </div>
        ))}
      </div>
      <div className={`w-1/2 relative bg-slate-100 ${isRight ? 'order-2' : 'order-1'} overflow-hidden shadow-inner`}>
        <SlideImageContainer slide={slide} theme={theme} />
      </div>
    </div>
  );
}

function StatsSlide({ slide, theme, onEdit }: { slide: SlideItem; theme: PresentationTheme; onEdit?: (field: string, val: unknown) => void }) {
  const stats = slide.stats || [];
  return (
    <div className="absolute inset-0 flex flex-col justify-center p-12" style={{ background: theme.backgroundColor }}>
      {slide.isGeneratingImage ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm z-0">
          <Loader2 className="w-8 h-8 text-white animate-spin mb-2" />
        </div>
      ) : slide.imageUrl ? (
        <div className="absolute inset-0 z-0 opacity-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.imageUrl} alt="" className="w-full h-full object-cover" />
        </div>
      ) : null}
      <div className="relative z-10 w-full h-full flex flex-col justify-center">
        <h2 className="text-3xl font-bold mb-2 text-center" style={{ color: theme.textColor, fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
        {slide.subtitle && <p className="text-center mb-8" style={{ color: theme.mutedTextColor }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('subtitle', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.subtitle || '' }} />}
        <div className="flex justify-center gap-8">
          {stats.map((s: SlideStats, i: number) => (
            <div key={i} className="text-center p-6 rounded-xl" style={{ background: theme.surfaceColor, minWidth: 150 }}>
              <div className="text-4xl font-black mb-2" style={{ color: theme.accentColor }} contentEditable suppressContentEditableWarning onBlur={(e) => { if(onEdit) { const newStats = [...stats]; newStats[i].value = e.currentTarget.innerHTML; onEdit('stats', newStats); } }} dangerouslySetInnerHTML={{ __html: s.value || '' }} />
              <div className="text-sm font-medium" style={{ color: theme.mutedTextColor }} contentEditable suppressContentEditableWarning onBlur={(e) => { if(onEdit) { const newStats = [...stats]; newStats[i].label = e.currentTarget.innerHTML; onEdit('stats', newStats); } }} dangerouslySetInnerHTML={{ __html: s.label || '' }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TimelineSlide({ slide, theme, onEdit }: { slide: SlideItem; theme: PresentationTheme; onEdit?: (field: string, val: unknown) => void }) {
  const items = slide.timelineItems || [];
  return (
    <div className="absolute inset-0 flex flex-col justify-center p-12" style={{ background: theme.backgroundColor }}>
      {slide.isGeneratingImage ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm z-0">
          <Loader2 className="w-8 h-8 text-white animate-spin mb-2" />
        </div>
      ) : slide.imageUrl ? (
        <div className="absolute inset-0 z-0 opacity-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.imageUrl} alt="" className="w-full h-full object-cover" />
        </div>
      ) : null}
      <div className="relative z-10 w-full h-full flex flex-col justify-center">
        <h2 className="text-3xl font-bold mb-8 text-center" style={{ color: theme.textColor, fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
        <div className="flex items-center justify-center gap-0 relative">
          <div className="absolute top-1/2 left-[10%] right-[10%] h-0.5" style={{ background: theme.secondaryColor + '40' }} />
          {items.map((item: SlideTimelineItem, i: number) => (
            <div key={i} className="flex flex-col items-center relative z-10 px-4" style={{ flex: 1 }}>
              <div className="w-4 h-4 rounded-full mb-3 border-4" style={{ borderColor: theme.accentColor, background: theme.backgroundColor }} />
              <div className="font-bold text-sm" style={{ color: theme.accentColor }} contentEditable suppressContentEditableWarning onBlur={(e) => { if(onEdit) { const newItems = [...items]; newItems[i].year = e.currentTarget.innerHTML; onEdit('timelineItems', newItems); } }} dangerouslySetInnerHTML={{ __html: item.year || '' }} />
              <div className="text-xs text-center mt-1 max-w-30" style={{ color: theme.mutedTextColor }} contentEditable suppressContentEditableWarning onBlur={(e) => { if(onEdit) { const newItems = [...items]; newItems[i].event = e.currentTarget.innerHTML; onEdit('timelineItems', newItems); } }} dangerouslySetInnerHTML={{ __html: item.event || '' }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ComparisonSlide({ slide, theme, onEdit }: { slide: SlideItem; theme: PresentationTheme; onEdit?: (field: string, val: unknown) => void }) {
  const items = slide.comparisonItems || [];
  return (
    <div className="absolute inset-0 flex flex-col justify-center p-12" style={{ background: theme.backgroundColor }}>
      {slide.isGeneratingImage ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm z-0">
          <Loader2 className="w-8 h-8 text-white animate-spin mb-2" />
        </div>
      ) : slide.imageUrl ? (
        <div className="absolute inset-0 z-0 opacity-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.imageUrl} alt="" className="w-full h-full object-cover" />
        </div>
      ) : null}
      <div className="relative z-10 w-full h-full flex flex-col justify-center">
        <h2 className="text-3xl font-bold mb-8 text-center" style={{ color: theme.textColor, fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
        <div className="flex gap-6 justify-center">
          {items.map((item: SlideComparisonItem, i: number) => (
            <div key={i} className="flex-1 max-w-70 p-6 rounded-xl border" style={{ background: theme.surfaceColor, borderColor: i === 0 ? theme.primaryColor : theme.secondaryColor }}>
              <h3 className="text-lg font-bold mb-4 pb-3 border-b" style={{ color: i === 0 ? theme.primaryColor : theme.secondaryColor, borderColor: theme.surfaceColor }} dangerouslySetInnerHTML={{ __html: item.heading || '' }} />
              {item.points?.map((p: string, j: number) => (
                <div key={j} className="flex items-start gap-2 mb-2">
                  <span style={{ color: theme.accentColor }}>•</span>
                  <span className="text-sm" style={{ color: theme.textColor }} dangerouslySetInnerHTML={{ __html: p }} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProcessSlide({ slide, theme, onEdit }: { slide: SlideItem; theme: PresentationTheme; onEdit?: (field: string, val: unknown) => void }) {
  const steps = slide.processSteps || [];
  return (
    <div className="absolute inset-0 flex flex-col justify-center p-12" style={{ background: theme.backgroundColor }}>
      {slide.isGeneratingImage ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm z-0">
          <Loader2 className="w-8 h-8 text-white animate-spin mb-2" />
        </div>
      ) : slide.imageUrl ? (
        <div className="absolute inset-0 z-0 opacity-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.imageUrl} alt="" className="w-full h-full object-cover" />
        </div>
      ) : null}
      <div className="relative z-10 w-full h-full flex flex-col justify-center">
        <h2 className="text-3xl font-bold mb-8 text-center" style={{ color: theme.textColor, fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
        <div className="flex justify-center gap-4">
          {steps.map((s: SlideProcessStep, i: number) => (
            <div key={i} className="flex flex-col items-center text-center flex-1 max-w-45">
              <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg mb-3" style={{ background: theme.accentColor }}>{s.step || i + 1}</div>
              <div className="font-semibold text-sm mb-1" style={{ color: theme.textColor }} dangerouslySetInnerHTML={{ __html: s.title || '' }} />
              <div className="text-xs" style={{ color: theme.mutedTextColor }} dangerouslySetInnerHTML={{ __html: s.description || '' }} />
              {i < steps.length - 1 && <div className="hidden md:block absolute" />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function QuoteSlide({ slide, theme }: { slide: SlideItem; theme: PresentationTheme }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center p-16" style={{ background: `linear-gradient(135deg, ${theme.primaryColor}15, ${theme.secondaryColor}15)`, backgroundColor: theme.backgroundColor }}>
      {slide.isGeneratingImage ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm z-0">
          <Loader2 className="w-8 h-8 text-white animate-spin mb-2" />
        </div>
      ) : slide.imageUrl ? (
        <div className="absolute inset-0 z-0 opacity-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={slide.imageUrl} alt="" className="w-full h-full object-cover" />
        </div>
      ) : null}
      <div className="relative z-10 max-w-2xl text-center">
        <div className="text-6xl mb-4" style={{ color: theme.accentColor }}>&ldquo;</div>
        <p className="text-2xl italic font-light leading-relaxed mb-6" style={{ color: theme.textColor }} dangerouslySetInnerHTML={{ __html: slide.quoteText || slide.title || '' }} />
        {slide.quoteAttribution && <p className="text-sm font-semibold" style={{ color: theme.accentColor }} dangerouslySetInnerHTML={{ __html: `— ${slide.quoteAttribution}` }} />}
      </div>
    </div>
  );
}

function ImageFocusSlide({ slide, theme, onEdit }: { slide: SlideItem; theme: PresentationTheme; onEdit?: (field: string, val: unknown) => void }) {
  return (
    <div className="absolute inset-0" style={{ background: theme.primaryColor }}>
      {slide.isGeneratingImage ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm z-0">
          <Loader2 className="w-12 h-12 text-white animate-spin mb-4" />
          <p className="text-white font-bold tracking-widest uppercase text-sm">Generating Image...</p>
        </div>
      ) : slide.imageUrl ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={slide.imageUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <div className="absolute inset-0 opacity-50" style={{ background: `linear-gradient(135deg, ${theme.primaryColor}, ${theme.secondaryColor})` }}></div>
      )}
      <div className="absolute bottom-0 left-0 right-0 p-8" style={{ background: 'linear-gradient(transparent, rgba(0,0,0,0.7))' }}>
        <h2 className="text-3xl font-bold text-white" style={{ fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
        {slide.subtitle && <p className="text-white/70 mt-2" contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('subtitle', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.subtitle || '' }} />}
      </div>
    </div>
  );
}

function ClosingSlide({ slide, theme, showDetailedMode, onEdit }: { slide: SlideItem; theme: PresentationTheme; showDetailedMode?: boolean; onEdit?: (field: string, val: unknown) => void }) {
  const mainContent = showDetailedMode ? slide.detailedContent : (slide.summaryContent || slide.body);
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-12" style={{ background: `linear-gradient(135deg, ${theme.primaryColor}, ${theme.secondaryColor})` }}>
      <h2 className="text-5xl font-black text-white mb-4" style={{ fontFamily: theme.headingFontFamily }} contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('title', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.title || '' }} />
      {slide.subtitle && <p className="text-xl text-white/70" contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit('subtitle', e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: slide.subtitle || '' }} />}
      {mainContent && <p className="text-base text-white/60 mt-4 max-w-lg" contentEditable suppressContentEditableWarning onBlur={(e) => onEdit && onEdit(showDetailedMode ? 'detailedContent' : (slide.summaryContent ? 'summaryContent' : 'body'), e.currentTarget.innerHTML)} dangerouslySetInnerHTML={{ __html: mainContent || '' }} />}
    </div>
  );
}

function GenericSlide({ slide, theme, showDetailedMode, template, onEdit }: { slide: SlideItem; theme: PresentationTheme; showDetailedMode?: boolean; template?: string; onEdit?: (field: string, val: unknown) => void }) {
  return <ContentImageSlide slide={slide} theme={theme} showDetailedMode={showDetailedMode} template={template} onEdit={onEdit} />;
}

// ─── Template Overlay System ───
const SLIDE_TEMPLATES: Record<string, { name: string; description: string }> = {
  'default': { name: 'Clean Minimal', description: 'Classic center alignment' },
  'clean-split': { name: 'Clean Split', description: 'Edge-to-edge balanced split' },
  'bold-center': { name: 'Bold Center', description: 'Thick borders, centered focus' },
  'sidebar-left': { name: 'Sidebar Left', description: 'Thick color block on left' },
  'sidebar-right': { name: 'Sidebar Right', description: 'Thick color block on right' },
  'corporate-right': { name: 'Corporate Right', description: 'Professional right aligned text' },
  'split-screen': { name: 'Split Screen', description: '50/50 vertical division' },
  'creative-split': { name: 'Creative Split', description: 'Contrast 50/50 colors' },
  'photo-split': { name: 'Photo Split', description: 'Maximized photography' },
  'bottom-bar': { name: 'Bottom Bar', description: 'Solid block at the bottom' },
  'top-bar': { name: 'Top Bar', description: 'Solid block at the top' },
  'medical': { name: 'Clinical Bottom', description: 'White clean bottom panel' },
  'elegant-card': { name: 'Elegant Card', description: 'Luxury floating text box' },
  'floating-box': { name: 'Floating Box', description: 'Soft shadowed center card' },
  'magazine-card': { name: 'Magazine Card', description: 'Editorial floating text' },
  'diagonal': { name: 'Diagonal Cut', description: 'Sharp background splits' },
  'circle-mask': { name: 'Circle Focus', description: 'Circular image masking' },
  'magazine': { name: 'Editorial Circle', description: 'Creative circle layouts' },
  'tech-hud': { name: 'Tech HUD', description: 'Sci-fi floating panels' },
  'browser': { name: 'Web Browser', description: 'Mock browser UI window' },
  'app-mockup': { name: 'App Mockup', description: 'Mobile style padding' },
  'dashboard': { name: 'Dashboard View', description: 'UI inspired panels' },
  'organic-flow': { name: 'Organic Flow', description: 'Soft curved borders' },
  'nature-soft': { name: 'Nature Soft', description: 'Gentle opacity masks' },
  'dark-mode': { name: 'Dark Mode', description: 'Deep backgrounds, bright text' },
  'neon-glow': { name: 'Neon Glow', description: 'Dark with bright accents' },
  'chalkboard': { name: 'Chalkboard', description: 'Academic dark styling' },
  'playful-blocks': { name: 'Playful Blocks', description: 'Offset colorful boxes' },
  'luxe-minimal': { name: 'Luxe Minimal', description: 'Extreme whitespace' },
  'gallery': { name: 'Gallery Display', description: 'Museum style presentation' },
};

function TemplateOverlay({ template, theme, isHero }: { template: string; theme: PresentationTheme; isHero: boolean }) {
  if (template === 'default') return null;
  const ac = theme.accentColor;
  const pc = theme.primaryColor;
  const sc = theme.secondaryColor;

  if (template === 'browser') return (
    <div className="absolute inset-0 pointer-events-none z-30 border-10 rounded-xl overflow-hidden flex flex-col" style={{ borderColor: theme.backgroundColor }}>
      <div className="h-10 w-full flex items-center px-4 gap-2" style={{ background: theme.surfaceColor || '#e2e8f0', borderBottom: `2px solid ${ac}20` }}>
        <div className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E]" />
        <div className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-[#DEA123]" />
        <div className="w-3 h-3 rounded-full bg-[#27C93F] border border-[#1AAB29]" />
        <div className="ml-4 flex-1 max-w-sm h-6 rounded bg-white/60 border border-black/5 flex items-center px-2">
          <div className="w-3 h-3 rounded-sm opacity-30" style={{ background: ac }} />
        </div>
      </div>
      <div className="flex-1 border-x-4 border-b-4" style={{ borderColor: theme.surfaceColor || '#e2e8f0' }} />
    </div>
  );

  if (template === 'diagonal') return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
      <div className="absolute top-0 right-0 w-[50%] h-[120%] opacity-10" style={{ background: ac, clipPath: 'polygon(30% 0, 100% 0, 100% 100%, 0% 100%)' }} />
      {!isHero && <div className="absolute bottom-0 left-0 w-[15%] h-[20%] opacity-80" style={{ background: pc, clipPath: 'polygon(0 0, 0 100%, 100% 100%)' }} />}
      <div className="absolute top-0 left-0 right-0 h-2 opacity-90" style={{ background: sc }} />
    </div>
  );

  if (template === 'split-screen') return (
    <div className="absolute inset-0 pointer-events-none z-20">
      <div className="absolute top-0 bottom-0 left-0 w-3" style={{ background: ac }} />
      <div className="absolute top-0 bottom-0 left-3 w-1 opacity-40" style={{ background: pc }} />
      {!isHero && <div className="absolute top-[15%] bottom-[15%] left-1/2 w-px opacity-20" style={{ background: theme.textColor }} />}
    </div>
  );

  if (template === 'medical') return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
      <div className="absolute top-0 left-0 right-0 h-[10%] opacity-10" style={{ background: pc }} />
      <div className="absolute bottom-0 left-0 right-0 h-[12%] opacity-90" style={{ background: pc }} />
      <div className="absolute bottom-[2%] left-10 right-10 h-10 opacity-70 flex items-center justify-center">
        <svg width="100%" height="40" preserveAspectRatio="none" viewBox="0 0 1000 40">
          <polyline points="0,20 300,20 310,5 325,35 340,10 350,20 1000,20" fill="none" stroke={theme.backgroundColor} strokeWidth="3" />
        </svg>
      </div>
      <div className="absolute top-4 right-4 w-12 h-12 opacity-10 flex items-center justify-center">
        <div className="absolute w-2 h-10 rounded-sm" style={{ background: ac }} />
        <div className="absolute w-10 h-2 rounded-sm" style={{ background: ac }} />
      </div>
    </div>
  );

  if (template === 'infographic') return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
      <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full opacity-10" style={{ border: `25px solid ${ac}` }} />
      <div className="absolute -bottom-32 -right-32 w-100 h-100 rounded-full opacity-[0.03]" style={{ background: sc }} />
      <div className="absolute bottom-0 left-0 right-0 h-1" style={{ background: `linear-gradient(90deg, ${pc}, ${ac}, ${sc})` }} />
      {!isHero && (
        <>
          <div className="absolute top-[20%] right-[8%] w-4 h-4 rounded-full" style={{ background: ac }} />
          <div className="absolute top-[40%] right-[4%] w-3 h-3 rounded-full" style={{ background: pc }} />
          <div className="absolute top-[30%] right-[5.5%] w-px h-[20%] opacity-20" style={{ background: theme.textColor, transform: 'rotate(25deg)' }} />
        </>
      )}
    </div>
  );

  return null;
}

// ─── Layout Dispatcher ───
function SlideContent({ slide, theme, showDetailedMode, template, onEdit }: { slide: SlideItem; theme: PresentationTheme; showDetailedMode?: boolean; template?: string; onEdit?: (field: string, val: unknown) => void }) {
  const layouts: Record<string, React.ComponentType<{ slide: SlideItem; theme: PresentationTheme; showDetailedMode?: boolean; template?: string; onEdit?: (field: string, val: unknown) => void }>> = {
    'hero': HeroSlide,
    'section': SectionSlide,
    'content-image': ContentImageSlide,
    'stats': StatsSlide,
    'timeline': TimelineSlide,
    'comparison': ComparisonSlide,
    'process': ProcessSlide,
    'quote': QuoteSlide,
    'case-study': ContentImageSlide,
    'infographic': StatsSlide,
    'image-focus': ImageFocusSlide,
    'roadmap': ProcessSlide,
    'closing': ClosingSlide,
  };
  const Layout = layouts[slide.layoutType] || GenericSlide;
  const isHero = ['hero', 'section', 'closing'].includes(slide.layoutType);
  return (
    <>
      <Layout slide={slide} theme={theme} showDetailedMode={showDetailedMode} template={template || 'default'} onEdit={onEdit} />
      <TemplateOverlay template={template || 'default'} theme={theme} isHero={isHero} />
    </>
  );
}

// ─── Main Renderer ───
export default function PresentationRenderer({ data, generationId, toolId, inputs }: { data: PresentationData; generationId?: string | null; toolId?: string; inputs?: Record<string, unknown> | null }) {
  const [localData, setLocalData] = useState<PresentationData>(data);
  const prevDataPropRef = useRef(data);

  // Pictures already placed in this deck, so the vault is told not to hand one back twice.
  const deckImageUrls = useRef<Set<string>>(new Set());

  // Where this deck's pictures come from — 'generated', vault reuse only, or none at all. Held in
  // a ref because the generation effect must read the current choice without re-running the whole
  // deck when it changes.
  const imageSourceRef = useRef(parseImageSource(inputs?.imageSource));
  useEffect(() => { imageSourceRef.current = parseImageSource(inputs?.imageSource); }, [inputs]);

  const [selectedSlide, setSelectedSlide] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [showDetailedMode, setShowDetailedMode] = useState(false);
  const [activeTemplate, setActiveTemplate] = useState<string>('default');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenSlide, setFullscreenSlide] = useState(0);

  // Synchronize state safely on data prop change
  useEffect(() => {
    if (prevDataPropRef.current !== data) {
      prevDataPropRef.current = data;
      setLocalData(data || {});
    }
  }, [data]);

  // Fullscreen keyboard navigation
  useEffect(() => {
    if (!isFullscreen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setIsFullscreen(false); return; }
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setFullscreenSlide(prev => Math.min(prev + 1, (localData?.slides?.length || 1) - 1));
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setFullscreenSlide(prev => Math.max(prev - 1, 0));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isFullscreen, localData?.slides?.length]);

  // Background enrichment and generation tasks
  useEffect(() => {
    if (data?.slides) {
      const enrichSlides = async () => {
        const updatedSlides = [...data.slides!];

        for (let i = 0; i < updatedSlides.length; i++) {
          const slide = updatedSlides[i];
          if (!slide.detailedContent || !slide.speakerNotes) {
            try {
              const response = await apiFetch('/api/generate-slide-enrichment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  topic: data.title,
                  slideTitle: slide.title,
                  summaryContent: slide.summaryContent || slide.body || ''
                })
              });

              if (response.ok) {
                const result = await response.json();
                updatedSlides[i] = {
                  ...slide,
                  summaryContent: result.output.expandedSummary || slide.summaryContent,
                  bullets: result.output.expandedBullets || slide.bullets,
                  detailedContent: result.output.detailedContent,
                  speakerNotes: result.output.speakerNotes
                };

                setLocalData((prev) => {
                  const newSlides = [...(prev.slides || [])];
                  newSlides[i] = updatedSlides[i];
                  return { ...prev, slides: newSlides };
                });
              }
            } catch (err) {
              console.error("Failed to enrich slide", i, err);
            }
          }
        }
      };

      const generateImages = async () => {
        const updatedSlides = [...data.slides!];

        // Each slide's image is an independent task run through the shared limiter. It used to be
        // a plain `await` in this loop, so a ten-slide deck meant ten sequential waits of roughly
        // twenty seconds — over three minutes before the last picture appeared.
        const tasks: Promise<void>[] = [];

        for (let i = 0; i < updatedSlides.length; i++) {
          const slide = updatedSlides[i];
          // A deck set to text only never opens the request, which is most of what makes that
          // setting fast — no spinner, no round trip, no spend.
          if (imageSourceRef.current !== 'none' && slide.needsImage && !slide.imageUrl && !slide.isGeneratingImage) {
            setLocalData((prev) => {
              const newSlides = [...(prev.slides || [])];
              newSlides[i] = {
                ...newSlides[i],
                isGeneratingImage: true,
                imageProgress: 15,
                imageStage: 'Searching School Asset Vault...'
              };
              return { ...prev, slides: newSlides };
            });

            const interval = setInterval(() => {
              setLocalData((prev) => {
                const newSlides = [...(prev.slides || [])];
                const current = newSlides[i]?.imageProgress || 15;
                if (current < 35) {
                  newSlides[i] = { ...newSlides[i], imageProgress: Math.min(35, current + 4), imageStage: 'Synthesizing Visual Layout...' };
                } else if (current < 75) {
                  newSlides[i] = { ...newSlides[i], imageProgress: Math.min(75, current + 3), imageStage: 'Rendering HD Imagery with Gemini...' };
                } else if (current < 92) {
                  newSlides[i] = { ...newSlides[i], imageProgress: Math.min(92, current + 1.5), imageStage: 'Optimizing & Caching to Cloud Library...' };
                }
                return { ...prev, slides: newSlides };
              });
            }, 400);

            tasks.push((async () => {
            try {
              const fallbackPrompt = `High quality presentation slide image about ${data.title || 'education'}`;
              const promptText = slide.imagePrompt || slide.title || fallbackPrompt;

              const response = await imageLimiter(() =>
                withRetry(async () => {
                  const res = await apiFetch('/api/generate-slide-image', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    // Without this, two slides on one subject in one art style match the same
                    // stored asset and the deck repeats a picture.
                    body: JSON.stringify({ prompt: promptText, artStyle: data.artStyle, excludeUrls: Array.from(deckImageUrls.current), source: imageSourceRef.current })
                  });
                  assertRetryable(res);
                  return res;
                }, { label: `slide ${i + 1} image` })
              );

              clearInterval(interval);

              if (response.ok) {
                const result = await response.json();
                if (result.skipped || !result.imageUrl) {
                  updatedSlides[i] = { ...slide, isGeneratingImage: false, imageProgress: 0, imageStage: '' };
                  setLocalData((prev) => {
                    const newSlides = [...(prev.slides || [])];
                    newSlides[i] = updatedSlides[i];
                    return { ...prev, slides: newSlides };
                  });
                  return;
                }
                deckImageUrls.current.add(result.imageUrl);
                updatedSlides[i] = {
                  ...slide,
                  imageUrl: result.imageUrl,
                  isGeneratingImage: false,
                  imageProgress: 100,
                  isCached: result.cached,
                  imageStage: result.cached ? 'Loaded from School Vault!' : 'Saved to Cloud Vault!'
                };

                setLocalData((prev) => {
                  const newSlides = [...(prev.slides || [])];
                  newSlides[i] = updatedSlides[i];
                  return { ...prev, slides: newSlides };
                });
              } else {
                updatedSlides[i] = { ...slide, isGeneratingImage: false, imageUrl: 'failed' };
              }
            } catch (err) {
              clearInterval(interval);
              console.error("Failed to generate image for slide", i, err);
              updatedSlides[i] = { ...slide, isGeneratingImage: false, imageUrl: 'failed' };
              setLocalData((prev) => {
                const newSlides = [...(prev.slides || [])];
                newSlides[i] = updatedSlides[i];
                return { ...prev, slides: newSlides };
              });
            }
            })());
          }
        }

        // The caller writes the finished deck to history afterwards, so it has to wait for the
        // whole batch rather than for the loop that queued it.
        await Promise.allSettled(tasks);
      };

      const syncOutput = async (finalData: PresentationData) => {
        if (generationId) {
          try {
            const { updateGeneration } = await import('@/lib/firebase/firestore');
            await updateGeneration(generationId, { output: finalData });
          } catch (e) {
            console.error("Failed to sync enriched presentation to Firestore", e);
          }
        }
        try {
          const cached = localStorage.getItem(`latest_gen_presentation-generator`);
          if (cached) {
            const parsed = JSON.parse(cached);
            parsed.output = finalData;
            localStorage.setItem(`latest_gen_presentation-generator`, JSON.stringify(parsed));
          }
        } catch {
          // ignore cache read failure
        }
      };

      const runTasks = async () => {
        await enrichSlides();
        setLocalData((prev) => { syncOutput(prev); return prev; });

        await generateImages();
        setLocalData((prev) => { syncOutput(prev); return prev; });
      };

      runTasks();
    }
  }, [data, generationId]);

  // `slides` is an empty array until the model writes the first one, and an empty array is
  // truthy — so the old `!localData?.slides` guard let it through and `slides[0]` was undefined.
  if (!Array.isArray(localData?.slides) || localData.slides.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400">
        <p className="text-sm font-bold text-slate-500 dark:text-slate-400">No slides yet</p>
        <p className="mt-1 text-xs">Slides appear here as they are written.</p>
      </div>
    );
  }

  const theme: PresentationTheme = localData.theme || {
    primaryColor: '#1A365D', secondaryColor: '#2D3748', accentColor: '#3182CE',
    backgroundColor: '#FFFFFF', surfaceColor: '#F7FAFC', textColor: '#1A202C',
    mutedTextColor: '#718096', fontFamily: 'Inter', headingFontFamily: 'Inter',
  };

  const slides = localData.slides;
  // The deck can be shorter than the current selection: a document still streaming in has only
  // the slides written so far, and a refinement can return fewer than the teacher was viewing.
  // Bounding the index here rather than correcting the state in an effect means the very first
  // render after the deck shrinks is already correct, with no intermediate crashing pass.
  const slideIndex = Math.min(Math.max(0, selectedSlide), slides.length - 1);
  const currentSlide = slides[slideIndex];

  const updateSlide = (idx: number, field: string, val: unknown) => {
    const newSlides = [...slides];
    newSlides[idx] = { ...newSlides[idx], [field]: val };
    setLocalData({ ...localData, slides: newSlides });
  };

  const deleteSlide = (idx: number) => {
    const newSlides = slides.filter((_, i: number) => i !== idx);
    setLocalData({ ...localData, slides: newSlides });
    if (selectedSlide >= newSlides.length) setSelectedSlide(Math.max(0, newSlides.length - 1));
  };

  const predefinedThemes = {
    'modern-business': { mood: 'Modern Business (Teal)', primaryColor: '#0F766E', secondaryColor: '#134E4A', accentColor: '#14B8A6', backgroundColor: '#F0FDFA', surfaceColor: '#FFFFFF', textColor: '#134E4A', mutedTextColor: '#0F766E' },
    'medical': { mood: 'Medical / Health (Cyan)', primaryColor: '#0284C7', secondaryColor: '#0C4A6E', accentColor: '#38BDF8', backgroundColor: '#F0F9FF', surfaceColor: '#FFFFFF', textColor: '#0C4A6E', mutedTextColor: '#0284C7' },
    'corporate': { mood: 'Corporate (Red)', primaryColor: '#262626', secondaryColor: '#171717', accentColor: '#EF4444', backgroundColor: '#171717', surfaceColor: '#262626', textColor: '#F8FAFC', mutedTextColor: '#9CA3AF' },
    'creative-agency': { mood: 'Creative Agency (Pink)', primaryColor: '#D946EF', secondaryColor: '#701A75', accentColor: '#F0ABFC', backgroundColor: '#FDF4FF', surfaceColor: '#FFFFFF', textColor: '#4A044E', mutedTextColor: '#A21CAF' },
  };

  const predefinedFonts = {
    'modern': { fontFamily: 'Inter', headingFontFamily: 'Inter' },
    'elegant': { fontFamily: 'Lora', headingFontFamily: 'Playfair Display' },
    'geometric': { fontFamily: 'Nunito', headingFontFamily: 'Montserrat' },
    'classic': { fontFamily: 'Georgia', headingFontFamily: 'Georgia' },
  };

  const updateTheme = (paletteKey: keyof typeof predefinedThemes) => {
    setLocalData({ ...localData, theme: { ...theme, ...predefinedThemes[paletteKey] } });
  };

  const updateFonts = (fontKey: keyof typeof predefinedFonts) => {
    setLocalData({ ...localData, theme: { ...theme, ...predefinedFonts[fontKey] } });
  };

  const addSlide = () => {
    const newSlide: SlideItem = { layoutType: 'content-image', title: 'New Slide', subtitle: '', bullets: ['Point 1'], imagePrompt: '', imageUrl: '', speakerNotes: '' };
    setLocalData({ ...localData, slides: [...slides, newSlide] });
    setSelectedSlide(slides.length);
  };

  const regenerateImage = async (idx: number) => {
    const s = slides[idx];
    updateSlide(idx, 'isGeneratingImage', true);
    try {
      const fallbackPrompt = `High quality presentation slide image about ${data.title || 'education'}`;
      const promptText = s.imagePrompt || s.title || fallbackPrompt;
      const response = await apiFetch('/api/generate-slide-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptText, artStyle: data.artStyle, excludeUrls: Array.from(deckImageUrls.current), source: imageSourceRef.current })
      });
      if (response.ok) {
        const result = await response.json();
        if (result.imageUrl) deckImageUrls.current.add(result.imageUrl);
        updateSlide(idx, 'imageUrl', result.imageUrl);
      } else {
        alert('Failed to regenerate image.');
      }
    } catch (error) {
      console.error(error);
      alert('Error regenerating image.');
    } finally {
      updateSlide(idx, 'isGeneratingImage', false);
    }
  };

  const regenerateSlideContent = async (idx: number) => {
    const s = slides[idx];
    updateSlide(idx, 'isGeneratingImage', true);
    try {
      const response = await apiFetch('/api/generate-slide-enrichment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: data.title,
          slideTitle: s.title,
          summaryContent: s.summaryContent || s.body || ''
        })
      });

      if (response.ok) {
        const result = await response.json();
        setLocalData((prev) => {
          const newSlides = [...(prev.slides || [])];
          newSlides[idx] = {
            ...newSlides[idx],
            summaryContent: result.output.expandedSummary || s.summaryContent,
            bullets: result.output.expandedBullets || s.bullets,
            detailedContent: result.output.detailedContent,
            speakerNotes: result.output.speakerNotes,
            isGeneratingImage: false
          };
          return { ...prev, slides: newSlides };
        });
      } else {
        alert('Failed to regenerate slide content.');
        updateSlide(idx, 'isGeneratingImage', false);
      }
    } catch (err) {
      console.error(err);
      alert('Error regenerating slide content.');
      updateSlide(idx, 'isGeneratingImage', false);
    }
  };

  const handleExportPptx = async (mode: 'download' | 'google-slides' = 'download') => {
    setIsExporting(true);
    
    const stripHtml = (html: unknown) => {
      if (typeof html !== 'string') return '';
      return html.replace(/<[^>]*>?/gm, '').replace(/\*\*/g, '').replace(/\*/g, '').replace(/&nbsp;/g, ' ').trim();
    };

    try {
      const PptxGenJS = (await import("pptxgenjs")).default;

      // pptxgenjs queues a `path` and fetches it with XMLHttpRequest inside `writeFile()`, which
      // is CORS-gated — so vault images silently never reached the exported file. Resolving the
      // bytes up front through the server-side proxy is what actually puts them in the deck.
      const remoteSlideImages = (localData.slides as SlideItem[] || [])
        .map(sl => String(sl.imageUrl || ''))
        .filter(url => /^https?:\/\//i.test(url) && !url.includes('failed'));
      const inlinedSlideImages = remoteSlideImages.length
        ? await fetchInlineAssets(remoteSlideImages)
        : {};
      const pptx = new PptxGenJS();
      pptx.layout = 'LAYOUT_16x9';

      for (const slide of slides) {
        const s = pptx.addSlide();
        const bg = theme.backgroundColor.replace('#', '');
        const isHeroOrClosing = ['hero', 'section', 'closing'].includes(slide.layoutType);

        if (isHeroOrClosing) {
          s.background = { color: theme.primaryColor.replace('#', '') };
        } else {
          s.background = { color: bg };
        }

        let textColor = isHeroOrClosing ? 'FFFFFF' : theme.textColor.replace('#', '');
        let mutedColor = isHeroOrClosing ? 'DDDDDD' : theme.mutedTextColor.replace('#', '');
        const accentColor = theme.accentColor.replace('#', '');

        // Default Layout Configs
        let titleX: string | number = isHeroOrClosing ? '10%' : '5%';
        let titleY: string | number = isHeroOrClosing ? '30%' : '8%';
        let titleW: string | number = isHeroOrClosing ? '80%' : '90%';
        let titleAlign: 'left' | 'center' | 'right' = isHeroOrClosing ? 'center' : 'left';
        let subX: string | number = isHeroOrClosing ? '10%' : '5%';
        let subY: string | number = isHeroOrClosing ? '45%' : '20%';
        let subW: string | number = isHeroOrClosing ? '80%' : '90%';
        let subAlign: 'left' | 'center' | 'right' = isHeroOrClosing ? 'center' : 'left';
        let contentX: string | number = '5%';
        let contentY: string | number = slide.subtitle ? '22%' : '18%';
        let contentW: string | number = slide.layoutType === 'content-image' ? '40%' : '90%';
        let bulletX: string | number = '5%';
        let bulletY: string | number = slide.summaryContent ? '50%' : '25%';
        let bulletW: string | number = slide.layoutType === 'content-image' ? '40%' : '90%';

        let imgX: string | number = 0;
        let imgY: string | number = 0;
        let imgW: string | number = '100%';
        let imgH: string | number = '100%';
        let imgSizeW = 10;
        let imgSizeH = 5.63;

        if (['content-image', 'case-study'].includes(slide.layoutType)) {
          imgX = '50%'; imgW = '50%'; imgSizeW = 5;
        }

        // Apply Template Overrides
        const t = localData.template || 'default';
        const isSplit = ['split-screen', 'creative-split', 'photo-split', 'clean-split'].includes(t);
        const isSidebarLeft = ['sidebar-left', 'browser', 'app-mockup', 'dashboard'].includes(t) || isSplit;
        const isSidebarRight = ['sidebar-right', 'corporate-right', 'bold-center'].includes(t);
        const isBottomBar = ['bottom-bar', 'medical', 'diagonal', 'floating-box', 'elegant-card', 'magazine-card', 'organic-flow'].includes(t);
        const isTopBar = ['top-bar', 'tech-hud', 'gallery', 'luxe-minimal'].includes(t);
        const isCircle = ['circle-mask', 'magazine', 'playful-blocks', 'chalkboard', 'dark-mode', 'neon-glow'].includes(t);

        if (isSidebarLeft) {
          if (isHeroOrClosing) {
            titleAlign = 'left'; subAlign = 'left';
            titleX = '5%'; titleY = '35%'; titleW = isSplit ? '40%' : '30%';
            subX = '5%'; subY = '50%'; subW = isSplit ? '40%' : '30%';
            imgX = isSplit ? '50%' : '40%'; imgW = isSplit ? '50%' : '60%'; imgSizeW = isSplit ? 5 : 6;
          } else if (['content-image', 'case-study'].includes(slide.layoutType)) {
            titleX = '5%'; contentX = '5%'; bulletX = '5%';
            titleW = isSplit ? '40%' : '30%'; contentW = isSplit ? '40%' : '30%'; bulletW = isSplit ? '40%' : '30%';
            imgX = isSplit ? '50%' : '35%'; imgW = isSplit ? '50%' : '65%'; imgSizeW = isSplit ? 5 : 6.5;
          }
        } else if (isSidebarRight) {
          if (isHeroOrClosing) {
            titleAlign = 'right'; subAlign = 'right';
            titleX = '55%'; titleY = '35%'; titleW = '40%';
            subX = '55%'; subY = '50%'; subW = '40%';
            imgX = 0; imgW = '50%'; imgSizeW = 5;
          } else if (['content-image', 'case-study'].includes(slide.layoutType)) {
            titleX = '55%'; contentX = '55%'; bulletX = '55%';
            titleW = '40%'; contentW = '40%'; bulletW = '40%';
            imgX = 0; imgW = '50%'; imgSizeW = 5;
          }
        } else if (isBottomBar) {
          if (isHeroOrClosing) {
            titleAlign = t === 'elegant-card' ? 'center' : 'left'; subAlign = t === 'elegant-card' ? 'center' : 'left';
            titleX = t === 'elegant-card' ? '15%' : '5%'; titleW = t === 'elegant-card' ? '70%' : '90%'; titleY = '65%';
            subX = t === 'elegant-card' ? '15%' : '5%'; subW = t === 'elegant-card' ? '70%' : '90%'; subY = '80%';
            imgX = 0; imgW = '100%'; imgSizeW = 10;
            s.addShape(pptx.ShapeType.rect, { x: t === 'elegant-card' ? '10%' : 0, y: '60%', w: t === 'elegant-card' ? '80%' : '100%', h: '40%', fill: { color: 'FFFFFF' } });
            textColor = theme.primaryColor.replace('#', '');
            mutedColor = theme.textColor.replace('#', '');
          } else if (['content-image', 'case-study'].includes(slide.layoutType)) {
            titleX = '5%'; titleY = '5%'; titleW = '90%';
            contentX = '5%'; contentY = '25%'; contentW = '40%';
            bulletX = '5%'; bulletY = '40%'; bulletW = '40%';
            imgX = '50%'; imgY = '25%'; imgW = '45%'; imgH = '65%'; imgSizeW = 4.5; imgSizeH = 3.6;
          }
        } else if (isTopBar) {
          if (isHeroOrClosing) {
            titleAlign = 'right'; subAlign = 'right';
            titleX = '5%'; titleW = '90%'; titleY = '10%';
            subX = '5%'; subW = '90%'; subY = '25%';
            imgX = 0; imgY = '35%'; imgW = '100%'; imgH = '65%'; imgSizeW = 10; imgSizeH = 4;
            s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '100%', h: '35%', fill: { color: 'FFFFFF' } });
            textColor = theme.primaryColor.replace('#', '');
            mutedColor = theme.textColor.replace('#', '');
          } else if (['content-image', 'case-study'].includes(slide.layoutType)) {
            titleX = '5%'; titleY = '80%'; titleW = '90%';
            contentX = '5%'; contentY = '5%'; contentW = '40%';
            bulletX = '5%'; bulletY = '20%'; bulletW = '40%';
            imgX = '50%'; imgY = '5%'; imgW = '45%'; imgH = '65%'; imgSizeW = 4.5; imgSizeH = 3.6;
          }
        } else if (isCircle) {
          if (isHeroOrClosing) {
            titleAlign = 'center'; subAlign = 'center';
            titleX = '10%'; titleY = '30%'; titleW = '80%';
          } else if (['content-image', 'case-study'].includes(slide.layoutType)) {
            titleAlign = 'center'; titleX = '10%'; titleY = '5%'; titleW = '80%';
            contentX = '55%'; contentY = '25%'; contentW = '40%';
            bulletX = '55%'; bulletY = '45%'; bulletW = '40%';
            imgX = '5%'; imgY = '20%'; imgW = '40%'; imgH = '70%'; imgSizeW = 4; imgSizeH = 4;
          }
        }

        // Stats/Timeline/Process/Comparison/Quote used to be drawn at coordinates fixed
        // regardless of which template was active, even though the on-screen layout shifts
        // content to make room for that template's chrome (a top bar, a sidebar, etc.) — so the
        // exported slide could overlap the title or diverge from the preview. Derive a shared
        // content band from the same chrome flags used for title/content above, in slide inches
        // (10 x 5.625 for the 16:9 layout), so these blocks land in the actual free space.
        let bodyX = 0.5, bodyW = 9, bodyY = 2.3;
        if (isTopBar) bodyY = 2.6;
        if (isBottomBar) bodyY = 1.9;
        if (isCircle) bodyY = 2.6;
        if (isSidebarLeft) { bodyX = isSplit ? 5.5 : 4.2; bodyW = isSplit ? 4 : 5.3; }
        else if (isSidebarRight) { bodyX = 0.5; bodyW = 4.3; }

        // Try adding image
        if (slide.imageUrl && !slide.imageUrl.includes('failed') && !slide.isGeneratingImage) {
          try {
            const inlined = slide.imageUrl.startsWith('data:')
              ? slide.imageUrl
              : inlinedSlideImages[slide.imageUrl];
            const imgConfig: Record<string, unknown> = { x: imgX as unknown as number, y: imgY as unknown as number, w: imgW as unknown as number, h: imgH as unknown as number, sizing: { type: 'cover', w: imgSizeW, h: imgSizeH } };
            // Only embeddable bytes are used; a URL here would be re-fetched at write time.
            if (inlined) imgConfig.data = inlined;

            if (imgConfig.data && ['hero', 'image-focus', 'content-image', 'case-study'].includes(slide.layoutType)) {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              s.addImage(imgConfig as any);
            }
          } catch { /* image failed */ }
        } else if (slide.isGeneratingImage || !slide.imageUrl || slide.imageUrl.includes('failed')) {
          if (['hero', 'image-focus', 'content-image', 'case-study'].includes(slide.layoutType)) {
            s.addShape(pptx.ShapeType.rect, { x: imgX as unknown as number, y: imgY as unknown as number, w: imgW as unknown as number, h: imgH as unknown as number, fill: { color: 'F1F5F9' } });
            s.addText(slide.isGeneratingImage ? 'IMAGE STILL GENERATING' : 'IMAGE PLACEHOLDER', { x: imgX as unknown as number, y: imgY as unknown as number, w: imgW as unknown as number, h: imgH as unknown as number, align: 'center', color: '94A3B8', fontSize: 12, bold: true });
          }
        }

        // Title
        s.addText(stripHtml(slide.title || ''), {
          x: titleX as unknown as number, y: titleY as unknown as number, w: titleW as unknown as number, h: '15%', fontSize: isHeroOrClosing ? 36 : 28,
          bold: true, color: textColor,
          align: titleAlign, fontFace: theme.headingFontFamily || 'Segoe UI',
        });

        // Subtitle
        if (slide.subtitle) {
          s.addText(stripHtml(slide.subtitle), {
            x: subX as unknown as number, y: subY as unknown as number, w: subW as unknown as number, h: '10%', fontSize: isHeroOrClosing ? 20 : 16,
            color: mutedColor,
            align: subAlign, fontFace: theme.fontFamily || 'Segoe UI',
          });
        }

        // Summary Content
        if (slide.summaryContent) {
          s.addText(stripHtml(slide.summaryContent), {
            x: contentX as unknown as number, y: contentY as unknown as number, w: contentW as unknown as number, fontSize: 14, color: textColor, fontFace: theme.fontFamily || 'Segoe UI'
          });
        }

        // Bullets
        if (slide.bullets?.length) {
          s.addText(slide.bullets.map(stripHtml).join('\n'), {
            x: bulletX as unknown as number, y: bulletY as unknown as number, w: bulletW as unknown as number, h: '45%', fontSize: 14, color: textColor,
            bullet: { code: '2022' }, fontFace: theme.fontFamily || 'Segoe UI', lineSpacing: 22,
          });
        }

        // Stats
        if (slide.stats?.length) {
          const count = slide.stats.length;
          const boxW = Math.min(2, bodyW / count);
          const spacing = count > 1 ? (bodyW - boxW) / (count - 1) : 0;
          slide.stats.forEach((st: SlideStats, i: number) => {
            const xPos = bodyX + i * spacing;
            s.addText(stripHtml(st.value), { x: xPos, y: bodyY, w: boxW, h: 0.8, fontSize: 32, bold: true, color: accentColor, align: 'center', fontFace: theme.headingFontFamily || 'Segoe UI' });
            s.addText(stripHtml(st.label), { x: xPos, y: bodyY + 0.8, w: boxW, h: 0.5, fontSize: 11, color: mutedColor, align: 'center', fontFace: theme.fontFamily || 'Segoe UI' });
          });
        }

        // Timeline
        if (slide.timelineItems?.length) {
          const lineY = bodyY + 1.2;
          const count = slide.timelineItems.length;
          const span = Math.max(bodyW - 1, 0.5);
          s.addShape(pptx.ShapeType.line, { x: bodyX, y: lineY, w: bodyW, h: 0, line: { color: accentColor, width: 2 } });
          slide.timelineItems.forEach((item: SlideTimelineItem, i: number) => {
            const x = bodyX + 0.5 + (i * (span / count));
            s.addShape(pptx.ShapeType.ellipse, { x: x - 0.1, y: lineY - 0.1, w: 0.2, h: 0.2, fill: { color: accentColor } });
            s.addText(stripHtml(item.year), { x: x - 0.5, y: lineY + 0.2, w: 1, align: 'center', color: accentColor, bold: true, fontSize: 12 });
            s.addText(stripHtml(item.event), { x: x - 0.8, y: lineY + 0.5, w: 1.6, align: 'center', color: mutedColor, fontSize: 11 });
          });
        }

        // Process
        if (slide.processSteps?.length) {
          const count = slide.processSteps.length;
          const span = Math.max(bodyW - 1, 0.5);
          slide.processSteps.forEach((step: SlideProcessStep, i: number) => {
            const x = bodyX + (i * (span / count));
            s.addShape(pptx.ShapeType.ellipse, { x: x, y: bodyY, w: 0.8, h: 0.8, fill: { color: accentColor } });
            s.addText(stripHtml(step.step || String(i + 1)), { x: x, y: bodyY, w: 0.8, h: 0.8, align: 'center', color: 'FFFFFF', bold: true });
            s.addText(stripHtml(step.title), { x: x - 0.5, y: bodyY + 1.0, w: 1.8, align: 'center', color: textColor, bold: true, fontSize: 14 });
            s.addText(stripHtml(step.description), { x: x - 0.8, y: bodyY + 1.5, w: 2.4, align: 'center', color: mutedColor, fontSize: 11 });
          });
        }

        // Comparison
        if (slide.comparisonItems?.length === 2) {
          const cardW = Math.min(3.5, (bodyW - 0.5) / 2);
          [0, 1].forEach((i: number) => {
            const item = slide.comparisonItems![i];
            const x = i === 0 ? bodyX : bodyX + cardW + 0.5;
            const color = i === 0 ? theme.primaryColor.replace('#', '') : theme.secondaryColor.replace('#', '');
            s.addShape(pptx.ShapeType.rect, { x: x, y: bodyY - 0.3, w: cardW, h: 3.0, fill: { color: (theme.surfaceColor || '#FFFFFF').replace('#', '') }, line: { color, width: 2 } });
            s.addText(stripHtml(item.heading), { x: x, y: bodyY - 0.1, w: cardW, align: 'center', color: color, bold: true, fontSize: 18 });
            if (item.points) {
              s.addText(item.points.map(stripHtml).join('\n'), { x: x + 0.2, y: bodyY + 0.5, w: cardW - 0.4, h: 2.0, bullet: true, color: textColor, fontSize: 12 });
            }
          });
        }

        // Quote
        if (slide.quoteText) {
          s.addText('&ldquo;', { x: bodyX, y: bodyY - 0.8, w: bodyW, align: 'center', color: accentColor, fontSize: 60 });
          s.addText(stripHtml(slide.quoteText), { x: bodyX + 0.5, y: bodyY + 0.2, w: bodyW - 1, align: 'center', color: textColor, italic: true, fontSize: 24 });
          if (slide.quoteAttribution) {
            s.addText(stripHtml(`— ${slide.quoteAttribution}`), { x: bodyX + 0.5, y: bodyY + 2.2, w: bodyW - 1, align: 'center', color: accentColor, bold: true, fontSize: 16 });
          }
        }

        // Speaker Notes & Detailed Content
        const combinedNotes = [stripHtml(slide.speakerNotes), slide.detailedContent ? `DETAILED SLIDE CONTENT:\n${stripHtml(slide.detailedContent)}` : null].filter(Boolean).join('\n\n----------\n\n');
        if (combinedNotes) s.addNotes(combinedNotes);

        // Template decorative shapes for PPTX
        if (activeTemplate === 'browser') {
          s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '100%', h: 0.3, fill: { color: (theme.surfaceColor || '#e2e8f0').replace('#', '') } });
          s.addShape(pptx.ShapeType.ellipse, { x: 0.1, y: 0.08, w: 0.15, h: 0.15, fill: { color: 'FF5F56' } });
          s.addShape(pptx.ShapeType.ellipse, { x: 0.3, y: 0.08, w: 0.15, h: 0.15, fill: { color: 'FFBD2E' } });
          s.addShape(pptx.ShapeType.ellipse, { x: 0.5, y: 0.08, w: 0.15, h: 0.15, fill: { color: '27C93F' } });
        } else if (activeTemplate === 'diagonal') {
          s.addShape(pptx.ShapeType.rtTriangle, { x: 5, y: 0, w: 5, h: 5.625, fill: { color: accentColor, transparency: 90 }, flipV: true });
          s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '100%', h: 0.1, fill: { color: theme.secondaryColor.replace('#', '') } });
        } else if (activeTemplate === 'split-screen') {
          s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.15, h: '100%', fill: { color: accentColor } });
          s.addShape(pptx.ShapeType.rect, { x: 0.15, y: 0, w: 0.05, h: '100%', fill: { color: theme.primaryColor.replace('#', ''), transparency: 60 } });
        } else if (activeTemplate === 'medical') {
          s.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '100%', h: 0.5, fill: { color: theme.primaryColor.replace('#', ''), transparency: 90 } });
          s.addShape(pptx.ShapeType.rect, { x: 0, y: 5.125, w: '100%', h: 0.5, fill: { color: theme.primaryColor.replace('#', '') } });
          s.addShape(pptx.ShapeType.mathPlus, { x: 9, y: 0.2, w: 0.5, h: 0.5, fill: { color: accentColor, transparency: 80 } });
        } else if (activeTemplate === 'infographic') {
          s.addShape(pptx.ShapeType.ellipse, { x: -1, y: -1, w: 3, h: 3, fill: { color: theme.backgroundColor.replace('#', ''), transparency: 90 }, line: { color: accentColor, width: 20, transparency: 90 } });
          s.addShape(pptx.ShapeType.rect, { x: 0, y: 5.5, w: '100%', h: 0.125, fill: { color: theme.primaryColor.replace('#', '') } });
        }
      }

      if (mode === 'google-slides') {
        const blob = await pptx.write({ outputType: 'blob' }) as Blob;

        const formData = new FormData();
        formData.append('file', blob, `presentation_${Date.now()}.pptx`);

        const response = await apiFetch('/api/upload-temp-ppt', {
          method: 'POST',
          body: formData
        });

        if (!response.ok) {
          throw new Error("Failed to upload presentation to temporary host.");
        }

        const { url } = await response.json();
        window.open(`https://docs.google.com/gview?url=${encodeURIComponent(url)}&embedded=false`, '_blank');
      } else {
        await pptx.writeFile({ fileName: (localData.title || 'Presentation').replace(/ /g, '_') + '.pptx' });
      }
    } catch (err) {
      console.error(err);
      alert("Export failed. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-100 dark:bg-slate-950">
      {/* Top Bar */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
        {/* Row 1: Title + Action Buttons */}
        <div className="flex items-center justify-between px-4 py-2 gap-3">
          <div className="min-w-0 flex-1 flex items-center gap-3">
            <div className="min-w-0">
              <h3 className="font-bold text-sm truncate" style={{ color: theme.textColor }}>{localData.title}</h3>
              <p className="text-[10px] text-slate-500">{slides.length} slides · {theme.mood || 'Custom Theme'}</p>
            </div>
            {toolId && <FeedbackButtons toolId={toolId} inputs={inputs} generationId={generationId} />}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="text-xs h-7 px-2 border-purple-500 text-purple-600 hover:bg-purple-50 dark:border-purple-600 dark:text-purple-500"
              onClick={() => { setFullscreenSlide(slideIndex); setIsFullscreen(true); }}
              title="Fullscreen"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden lg:inline ml-1.5">Fullscreen</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-xs h-7 px-2 border-yellow-500 text-yellow-600 hover:bg-yellow-50 dark:border-yellow-600 dark:text-yellow-500"
              onClick={() => handleExportPptx('google-slides')}
              disabled={isExporting}
              title="Export to Google Slides"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2zM15 8V3.5L18.5 7H15z" fill="#FFC107" />
              </svg>
              <span className="hidden lg:inline ml-1.5">Google Slides</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-xs h-7 px-2"
              onClick={() => handleExportPptx('download')}
              disabled={isExporting}
              title="Download PPTX"
            >
              {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span className="hidden lg:inline ml-1.5">{isExporting ? "Exporting..." : "Download"}</span>
            </Button>
            <button onClick={addSlide} className="h-7 w-7 flex items-center justify-center rounded-md border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500" title="Add Slide">
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        {/* Row 2: Design Controls */}
        <div className="flex items-center gap-2 px-4 py-1.5 border-t border-slate-100 dark:border-slate-800/50 overflow-x-auto">
          <select
            className="text-[10px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-1 outline-none font-semibold shrink-0"
            value={activeTemplate}
            onChange={(e) => setActiveTemplate(e.target.value)}
          >
            {Object.entries(SLIDE_TEMPLATES).map(([key, t]) => (
              <option key={key} value={key}>{t.name} — {t.description}</option>
            ))}
          </select>
          <select
            className="text-[10px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-1 outline-none shrink-0"
            onChange={(e) => updateTheme(e.target.value as keyof typeof predefinedThemes)}
            defaultValue=""
          >
            <option value="" disabled>Color...</option>
            {Object.entries(predefinedThemes).map(([key, t]) => (
              <option key={key} value={key}>{t.mood}</option>
            ))}
          </select>
          <select
            className="text-[10px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-1 outline-none shrink-0"
            onChange={(e) => updateFonts(e.target.value as keyof typeof predefinedFonts)}
            defaultValue=""
          >
            <option value="" disabled>Font...</option>
            <option value="modern">Modern (Inter)</option>
            <option value="elegant">Elegant (Lora)</option>
            <option value="geometric">Geometric (Nunito)</option>
            <option value="classic">Classic (Georgia)</option>
          </select>
          <button
            onClick={() => setShowDetailedMode(!showDetailedMode)}
            className={`text-[10px] font-bold px-2 py-1 rounded transition-colors shrink-0 ${showDetailedMode ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-400' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200'}`}
          >
            {showDetailedMode ? 'Detailed' : 'Visual'}
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Slide Filmstrip */}
        <div className="w-48 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 overflow-y-auto p-3 space-y-2 shrink-0">
          {slides.map((slide: SlideItem, idx: number) => (
            <button key={idx} onClick={() => setSelectedSlide(idx)}
              className={`w-full aspect-video rounded-lg overflow-hidden border-2 transition-all relative group ${slideIndex === idx ? 'border-blue-500 shadow-lg' : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'}`}>
              <div className="absolute inset-0 flex items-center justify-center p-2" style={{ background: ['hero', 'section', 'closing'].includes(slide.layoutType) ? theme.primaryColor : theme.backgroundColor, fontSize: '6px' }}>
                <span className="text-center font-bold truncate" style={{ color: ['hero', 'section', 'closing'].includes(slide.layoutType) ? '#fff' : theme.textColor, fontSize: '8px' }}>{slide.title}</span>
              </div>
              <div className="absolute top-1 left-1 text-[9px] font-bold bg-black/40 text-white px-1.5 py-0.5 rounded">{idx + 1}</div>
              <div className="absolute bottom-1 left-1 text-[7px] bg-black/40 text-white/80 px-1 py-0.5 rounded capitalize">{slide.layoutType}</div>
            </button>
          ))}
          <button onClick={addSlide} className="w-full aspect-video rounded-lg border-2 border-dashed border-slate-300 dark:border-slate-600 flex items-center justify-center text-slate-400 hover:text-blue-500 hover:border-blue-400 transition-all">
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {/* Main Canvas */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Slide Preview */}
          <div className="flex-1 flex items-center justify-center p-6 overflow-auto">
            <div className="w-full max-w-4xl aspect-video relative rounded-xl overflow-hidden shadow-2xl ring-1 ring-black/10">
              <SlideContent slide={currentSlide} theme={theme} template={activeTemplate} onEdit={(field, val) => updateSlide(slideIndex, field, val)} />
            </div>
          </div>

          {/* Editor Panel */}
          <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-4 shrink-0 max-h-75 overflow-y-auto flex flex-col">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Slide {slideIndex + 1}</span>
              <select
                value={currentSlide.layoutType || 'content-image'}
                onChange={(e) => updateSlide(slideIndex, 'layoutType', e.target.value)}
                className="text-xs px-2 py-0.5 rounded capitalize outline-none cursor-pointer border border-transparent hover:border-slate-300"
                style={{ background: theme.accentColor + '15', color: theme.accentColor }}
              >
                {['hero', 'section', 'content-image', 'stats', 'timeline', 'comparison', 'process', 'quote', 'case-study', 'infographic', 'image-focus', 'roadmap', 'closing'].map(type => (
                  <option key={type} value={type}>{type.replace('-', ' ')}</option>
                ))}
              </select>

              {/* Rich Text Toolbar */}
              <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-700 pl-3 ml-1 flex-wrap">
                <select
                  className="text-[10px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-1 py-0.5 outline-none"
                  onChange={e => { document.execCommand('fontName', false, e.target.value); }}
                  title="Font Family"
                >
                  <option value="">Font</option>
                  <option value="Arial">Arial</option>
                  <option value="Georgia">Georgia</option>
                  <option value="Impact">Impact</option>
                  <option value="Tahoma">Tahoma</option>
                  <option value="Times New Roman">Times New Roman</option>
                  <option value="Verdana">Verdana</option>
                </select>
                <select
                  className="text-[10px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-1 py-0.5 outline-none"
                  onChange={e => { document.execCommand('fontSize', false, e.target.value); }}
                  title="Font Size"
                >
                  <option value="">Size</option>
                  <option value="1">Small</option>
                  <option value="3">Normal</option>
                  <option value="5">Large</option>
                  <option value="7">Huge</option>
                </select>
                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1"></div>
                <button onMouseDown={e => { e.preventDefault(); document.execCommand('bold', false); }} className="p-1 hover:bg-slate-100 rounded text-slate-600" title="Bold"><Bold className="w-3.5 h-3.5" /></button>
                <button onMouseDown={e => { e.preventDefault(); document.execCommand('italic', false); }} className="p-1 hover:bg-slate-100 rounded text-slate-600" title="Italic"><Italic className="w-3.5 h-3.5" /></button>
                <button onMouseDown={e => { e.preventDefault(); document.execCommand('underline', false); }} className="p-1 hover:bg-slate-100 rounded text-slate-600" title="Underline"><Underline className="w-3.5 h-3.5" /></button>
                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1"></div>
                <button onMouseDown={e => { e.preventDefault(); document.execCommand('justifyLeft', false); }} className="p-1 hover:bg-slate-100 rounded text-slate-600" title="Align Left"><AlignLeft className="w-3.5 h-3.5" /></button>
                <button onMouseDown={e => { e.preventDefault(); document.execCommand('justifyCenter', false); }} className="p-1 hover:bg-slate-100 rounded text-slate-600" title="Align Center"><AlignCenter className="w-3.5 h-3.5" /></button>
                <button onMouseDown={e => { e.preventDefault(); document.execCommand('justifyRight', false); }} className="p-1 hover:bg-slate-100 rounded text-slate-600" title="Align Right"><AlignRight className="w-3.5 h-3.5" /></button>
                <div className="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1"></div>
                <input type="color" className="w-5 h-5 p-0 border-0 cursor-pointer rounded overflow-hidden" onInput={e => document.execCommand('foreColor', false, e.currentTarget.value)} title="Text Color" />
              </div>

              <div className="ml-auto flex items-center gap-2">
                <input
                  type="text"
                  value={currentSlide.imagePrompt || ''}
                  onChange={e => updateSlide(slideIndex, 'imagePrompt', e.target.value)}
                  placeholder="Image prompt..."
                  className="text-[10px] w-48 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 bg-slate-50 dark:bg-slate-800 outline-none focus:ring-1 ring-blue-500"
                />
                <button onClick={() => regenerateImage(slideIndex)} className="text-xs flex items-center gap-1 text-blue-600 hover:text-blue-800"><RefreshCw className={`w-3 h-3 ${currentSlide.isGeneratingImage ? 'animate-spin' : ''}`} /> Regen Image</button>
                <button onClick={() => regenerateSlideContent(slideIndex)} className="text-xs flex items-center gap-1 text-green-600 hover:text-green-800"><RefreshCw className={`w-3 h-3 ${currentSlide.isGeneratingImage ? 'animate-spin' : ''}`} /> Regen Slide Content</button>
                <button onClick={() => deleteSlide(slideIndex)} className="text-xs flex items-center gap-1 text-red-500 hover:text-red-700"><Trash2 className="w-3 h-3" /> Delete</button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 flex-1">
              <div className="flex flex-col">
                <label className="text-[10px] font-semibold text-slate-500 uppercase mb-1">Title</label>
                <div
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={e => updateSlide(slideIndex, 'title', e.currentTarget.innerHTML)}
                  dangerouslySetInnerHTML={{ __html: currentSlide.title || '' }}
                  className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded px-2 py-1.5 bg-slate-50 dark:bg-slate-800 outline-none focus:ring-1 ring-blue-500 overflow-y-auto"
                  style={{ minHeight: '60px' }}
                />
              </div>
              <div className="flex flex-col">
                <label className="text-[10px] font-semibold text-slate-500 uppercase mb-1">Subtitle / Body</label>
                <div
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={e => updateSlide(slideIndex, 'subtitle', e.currentTarget.innerHTML)}
                  dangerouslySetInnerHTML={{ __html: currentSlide.subtitle || currentSlide.body || '' }}
                  className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded px-2 py-1.5 bg-slate-50 dark:bg-slate-800 outline-none focus:ring-1 ring-blue-500 overflow-y-auto"
                  style={{ minHeight: '60px' }}
                />
              </div>
              <div className="col-span-2 flex flex-col">
                <label className="text-[10px] font-semibold text-slate-500 uppercase mb-1">Speaker Notes</label>
                <div
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={e => updateSlide(slideIndex, 'speakerNotes', e.currentTarget.innerHTML)}
                  dangerouslySetInnerHTML={{ __html: currentSlide.speakerNotes || '' }}
                  className="w-full text-sm border border-slate-200 dark:border-slate-700 rounded px-2 py-1.5 bg-slate-50 dark:bg-slate-800 outline-none focus:ring-1 ring-blue-500 overflow-y-auto"
                  style={{ minHeight: '60px' }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      {/* Fullscreen Presentation Mode */}
      {isFullscreen && localData?.slides && (
        <div className="fixed inset-0 z-9999 bg-black flex flex-col items-center justify-center" onClick={(e) => {
          // Click left half = prev, right half = next
          const rect = e.currentTarget.getBoundingClientRect();
          const clickX = e.clientX - rect.left;
          if (clickX < rect.width / 3) setFullscreenSlide(prev => Math.max(prev - 1, 0));
          else if (clickX > rect.width * 2 / 3) setFullscreenSlide(prev => Math.min(prev + 1, localData.slides!.length - 1));
        }}>
          {/* Close button */}
          <button
            onClick={(e) => { e.stopPropagation(); setIsFullscreen(false); }}
            className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Exit Fullscreen (Esc)"
          >
            <X className="w-6 h-6" />
          </button>

          {/* Slide counter */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-sm text-white/80 text-sm font-medium">
            {fullscreenSlide + 1} / {localData.slides.length}
          </div>

          {/* Navigation arrows */}
          {fullscreenSlide > 0 && (
            <button
              onClick={(e) => { e.stopPropagation(); setFullscreenSlide(prev => Math.max(prev - 1, 0)); }}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-10 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all hover:scale-110"
            >
              <ChevronLeft className="w-8 h-8" />
            </button>
          )}
          {fullscreenSlide < localData.slides.length - 1 && (
            <button
              onClick={(e) => { e.stopPropagation(); setFullscreenSlide(prev => Math.min(prev + 1, localData.slides!.length - 1)); }}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-10 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all hover:scale-110"
            >
              <ChevronRight className="w-8 h-8" />
            </button>
          )}

          {/* Fullscreen slide */}
          <div className="w-[95vw] max-w-400 aspect-video relative rounded-lg overflow-hidden shadow-2xl">
            <SlideContent
              slide={localData.slides[fullscreenSlide]}
              theme={theme}
              template={activeTemplate}
            />
          </div>

          {/* Slide filmstrip at bottom */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 px-4 py-2 rounded-xl bg-black/50 backdrop-blur-sm max-w-[80vw] overflow-x-auto">
            {localData.slides.map((_, idx: number) => (
              <button
                key={idx}
                onClick={(e) => { e.stopPropagation(); setFullscreenSlide(idx); }}
                className={`w-12 h-7 rounded text-[9px] font-bold transition-all shrink-0 ${
                  idx === fullscreenSlide
                    ? 'bg-white text-black scale-110 shadow-lg'
                    : 'bg-white/20 text-white/70 hover:bg-white/30'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
