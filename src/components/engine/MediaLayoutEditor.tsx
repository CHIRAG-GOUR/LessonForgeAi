"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlignLeft, AlignRight, AlignCenter, Maximize2, X } from 'lucide-react';

/** How a block sits in the text around it. */
export type WrapMode = 'left' | 'right' | 'full';

export interface MediaLayout {
  /** Percentage of the page width. */
  width: number;
  wrap: WrapMode;
}

/** Blocks a teacher can move and resize. */
const SELECTABLE = 'figure, table, img:not(figure img), [data-lf-block]';

interface Props {
  documentRef: React.RefObject<HTMLDivElement | null>;
  /** Called whenever a block's size or wrap changes, so the choice can be remembered. */
  onLayoutChange?: (key: string, layout: MediaLayout) => void;
  /** Suppressed while the document is still being written. */
  disabled?: boolean;
}

const MIN_WIDTH = 20;
const MAX_WIDTH = 100;
/** Below this a floated block is not worth wrapping text around. */
const WRAP_MAX_WIDTH = 70;

/**
 * A stable identity for a block, so its layout can be restored after the document is rebuilt.
 *
 * Keyed on the image source *and* the block's position. Source alone is not unique: the shared
 * vault happily returns one asset for two differently-worded prompts, so a document can hold two
 * distinct diagram cards showing the same picture — and keying on source alone made resizing one
 * of them silently move the other on the next rebuild.
 */
export function mediaKey(el: HTMLElement): string {
  const img = el.matches('img') ? (el as HTMLImageElement) : el.querySelector('img');
  const rawSrc = img?.getAttribute('src') || '';
  // A data URI is far too long to key on; its length is enough to tell two of them apart here.
  const src = rawSrc.startsWith('data:') ? `data:${rawSrc.length}` : rawSrc;

  const section = el.closest('[id^="section-"]');
  const sectionId = section?.id || 'doc';
  const peers = Array.from((section || el.ownerDocument).querySelectorAll(SELECTABLE));
  const position = peers.indexOf(el);

  return `${sectionId}#${position}|${src}`;
}

/** Writes a layout onto an element. Exported so it can be replayed after a re-render. */
export function applyMediaLayout(el: HTMLElement, layout: MediaLayout): void {
  const width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, layout.width));
  el.style.width = `${width}%`;
  el.style.maxWidth = '100%';
  el.dataset.lfWrap = layout.wrap;

  if (layout.wrap === 'full') {
    el.style.float = 'none';
    el.style.marginLeft = 'auto';
    el.style.marginRight = 'auto';
    el.style.clear = 'both';
  } else {
    // `float` is what makes the surrounding paragraphs reflow around the block by themselves —
    // and unlike absolute positioning it carries into the printed page and into Word.
    el.style.float = layout.wrap;
    el.style.clear = 'none';
    el.style.marginLeft = layout.wrap === 'right' ? '20px' : '0';
    el.style.marginRight = layout.wrap === 'left' ? '20px' : '0';
  }
  el.style.marginTop = '6px';
  el.style.marginBottom = '12px';
}

/** Defined outside the component: one declared inside it is a new type every render, so React
 *  would unmount and remount each button on every pointer move. */
function ToolButton({ mode, icon: Icon, label, active, onSelect }: {
  mode: WrapMode;
  icon: typeof AlignLeft;
  label: string;
  active: boolean;
  onSelect: (mode: WrapMode) => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-pressed={active}
      onMouseDown={e => e.preventDefault()}
      onClick={() => onSelect(mode)}
      className={`rounded-lg p-1.5 transition-colors ${
        active ? 'bg-teal-600 text-white' : 'text-slate-300 hover:bg-slate-700 hover:text-white'
      }`}
    >
      <Icon className="h-3.5 w-3.5" />
    </button>
  );
}

/**
 * Lets a teacher resize a diagram or table and choose how the text flows around it.
 *
 * Generated documents put every image full width in its own band, which wastes a third of a page
 * on a small diagram and gives no way to sit a picture beside the paragraph that discusses it.
 *
 * The controls live outside the editable body: the document is raw HTML inside a
 * `contentEditable`, so handles rendered into it would become part of the content and would need
 * stripping again on export.
 */
export default function MediaLayoutEditor({ documentRef, onLayoutChange, disabled }: Props) {
  const [selected, setSelected] = useState<HTMLElement | null>(null);
  const [box, setBox] = useState<
    { top: number; left: number; width: number; height: number; widthPct: number } | null
  >(null);
  const dragRef = useRef<{ mode: 'resize' | 'move'; startX: number; startWidth: number } | null>(null);

  /** Re-measures the selection against the scrolling desk the overlay is positioned in. */
  const measure = useCallback((el: HTMLElement | null) => {
    const root = documentRef.current;
    const desk = root?.parentElement;
    if (!el || !root || !desk) return setBox(null);
    const r = el.getBoundingClientRect();
    const d = desk.getBoundingClientRect();
    setBox({
      top: r.top - d.top + desk.scrollTop,
      left: r.left - d.left + desk.scrollLeft,
      width: r.width,
      height: r.height,
      // Measured here rather than during render: reading the document ref while rendering is
      // exactly the pattern that makes a component's output depend on layout it cannot see.
      widthPct: Math.round(
        Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, (r.width / root.clientWidth) * 100))
      )
    });
  }, [documentRef]);

  // Select a block on click.
  useEffect(() => {
    const root = documentRef.current;
    if (!root || disabled) return;

    const onClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement)?.closest?.(SELECTABLE) as HTMLElement | null;
      setSelected(target || null);
      measure(target);
    };
    root.addEventListener('click', onClick);
    return () => root.removeEventListener('click', onClick);
  }, [documentRef, disabled, measure]);

  // Keep the overlay on the block while the page scrolls or the window changes size.
  useEffect(() => {
    if (!selected) return;
    const desk = documentRef.current?.parentElement;
    const reflow = () => measure(selected);
    desk?.addEventListener('scroll', reflow);
    window.addEventListener('resize', reflow);
    return () => {
      desk?.removeEventListener('scroll', reflow);
      window.removeEventListener('resize', reflow);
    };
  }, [selected, documentRef, measure]);

  // Deselect on Escape.
  useEffect(() => {
    if (!selected) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  const currentWidth = (el: HTMLElement): number => {
    const sheet = documentRef.current;
    if (!sheet) return 100;
    const pct = (el.getBoundingClientRect().width / sheet.clientWidth) * 100;
    return Math.round(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, pct)));
  };

  const commit = useCallback((el: HTMLElement, layout: MediaLayout) => {
    applyMediaLayout(el, layout);
    measure(el);
    onLayoutChange?.(mediaKey(el), layout);
  }, [measure, onLayoutChange]);

  const setWrap = (wrap: WrapMode) => {
    if (!selected) return;
    const width = wrap === 'full'
      ? currentWidth(selected)
      // A floated block wider than this leaves a column of text too narrow to read.
      : Math.min(WRAP_MAX_WIDTH, currentWidth(selected));
    commit(selected, { width, wrap });
  };

  // Drag a corner to resize.
  const startResize = (event: React.PointerEvent) => {
    if (!selected) return;
    event.preventDefault();
    event.stopPropagation();
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
    dragRef.current = { mode: 'resize', startX: event.clientX, startWidth: currentWidth(selected) };
  };

  const onPointerMove = (event: React.PointerEvent) => {
    const drag = dragRef.current;
    const sheet = documentRef.current;
    if (!drag || !selected || !sheet) return;
    const deltaPct = ((event.clientX - drag.startX) / sheet.clientWidth) * 100;
    const wrap = (selected.dataset.lfWrap as WrapMode) || 'full';
    // Dragging a right-floated block leftwards makes it bigger, not smaller.
    const signed = wrap === 'right' ? -deltaPct : deltaPct;
    const width = Math.round(drag.startWidth + signed);
    applyMediaLayout(selected, { width, wrap });
    measure(selected);
  };

  const endResize = (event: React.PointerEvent) => {
    if (!dragRef.current || !selected) return;
    (event.target as HTMLElement).releasePointerCapture?.(event.pointerId);
    dragRef.current = null;
    const wrap = (selected.dataset.lfWrap as WrapMode) || 'full';
    commit(selected, { width: currentWidth(selected), wrap });
  };

  if (disabled || !selected || !box) return null;

  const wrap = (selected.dataset.lfWrap as WrapMode) || 'full';
  const widthPct = box.widthPct;

  return (
    <div className="no-print pointer-events-none absolute inset-0 z-30" data-no-export="true">
      {/* Selection outline */}
      <div
        className="pointer-events-none absolute rounded-lg ring-2 ring-teal-500/80"
        style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
      />

      {/* Wrap controls */}
      <div
        className="pointer-events-auto absolute flex items-center gap-1 rounded-xl bg-slate-900/95 p-1 shadow-xl backdrop-blur"
        style={{ top: Math.max(0, box.top - 42), left: box.left }}
      >
        <ToolButton mode="left" icon={AlignLeft} label="Wrap text on the right" active={wrap === 'left'} onSelect={setWrap} />
        <ToolButton mode="full" icon={AlignCenter} label="Full width, text above and below" active={wrap === 'full'} onSelect={setWrap} />
        <ToolButton mode="right" icon={AlignRight} label="Wrap text on the left" active={wrap === 'right'} onSelect={setWrap} />
        <span className="mx-1 w-px self-stretch bg-slate-700" />
        <span className="px-1 text-[10px] font-bold tabular-nums text-slate-300">{widthPct}%</span>
        <button
          type="button"
          title="Reset to full width"
          onMouseDown={e => e.preventDefault()}
          onClick={() => commit(selected, { width: 100, wrap: 'full' })}
          className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-slate-700 hover:text-white"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Done"
          onMouseDown={e => e.preventDefault()}
          onClick={() => setSelected(null)}
          className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-slate-700 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Resize handle — bottom outer corner, so it never sits under the wrap controls. */}
      <div
        role="slider"
        aria-label="Resize"
        aria-valuenow={widthPct}
        aria-valuemin={MIN_WIDTH}
        aria-valuemax={MAX_WIDTH}
        tabIndex={0}
        onPointerDown={startResize}
        onPointerMove={onPointerMove}
        onPointerUp={endResize}
        onKeyDown={e => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
          e.preventDefault();
          commit(selected, { width: widthPct + (e.key === 'ArrowRight' ? 5 : -5), wrap });
        }}
        className="pointer-events-auto absolute h-4 w-4 cursor-ew-resize rounded-full border-2 border-white bg-teal-600 shadow-md"
        style={{
          top: box.top + box.height - 8,
          left: wrap === 'right' ? box.left - 8 : box.left + box.width - 8
        }}
      />
    </div>
  );
}
