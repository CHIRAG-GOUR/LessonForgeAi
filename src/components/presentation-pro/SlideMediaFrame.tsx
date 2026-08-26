"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, RotateCcw } from 'lucide-react';
import type { MediaFrame } from '@/types/presentation-v2';

/**
 * Lets a picture be picked up, moved and resized on the slide it sits on.
 *
 * Everything is stored and applied as a percentage of the slide box. The editor preview is
 * whatever width the pane happens to be, the presenter view is full screen and the exported slide
 * is 10 x 5.625 inches — a pixel offset would mean something different in each, so a picture
 * placed in the editor would sit somewhere else in the deck the teacher actually shows.
 *
 * Pointer events rather than mouse events, so a drag works the same with a trackpad, a pen or a
 * finger on a classroom tablet, and pointer capture keeps the drag alive when the cursor briefly
 * leaves the handle.
 */

/** Corners resize both axes; edges resize one. */
type HandleId = 'nw' | 'ne' | 'se' | 'sw' | 'n' | 's' | 'e' | 'w';

const HANDLES: ReadonlyArray<{ id: HandleId; cursor: string; style: React.CSSProperties }> = [
  { id: 'nw', cursor: 'nwse-resize', style: { left: 0, top: 0 } },
  { id: 'n', cursor: 'ns-resize', style: { left: '50%', top: 0 } },
  { id: 'ne', cursor: 'nesw-resize', style: { left: '100%', top: 0 } },
  { id: 'e', cursor: 'ew-resize', style: { left: '100%', top: '50%' } },
  { id: 'se', cursor: 'nwse-resize', style: { left: '100%', top: '100%' } },
  { id: 's', cursor: 'ns-resize', style: { left: '50%', top: '100%' } },
  { id: 'sw', cursor: 'nesw-resize', style: { left: 0, top: '100%' } },
  { id: 'w', cursor: 'ew-resize', style: { left: 0, top: '50%' } },
];

/** Small enough to tuck a picture into a corner, large enough to still be grabbable. */
const MIN_SIZE = 8;

interface Props {
  frame: MediaFrame;
  /** The slide box the frame is measured against. */
  slideRef: React.RefObject<HTMLDivElement | null>;
  selected: boolean;
  onSelect: () => void;
  onChange: (frame: MediaFrame) => void;
  /** Returns the picture to wherever its layout would put it. */
  onReset: () => void;
  /** Drops the selection without changing the frame. */
  onDeselect: () => void;
  children: React.ReactNode;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export default function SlideMediaFrame({
  frame, slideRef, selected, onSelect, onChange, onReset, onDeselect, children,
}: Props) {
  const [dragging, setDragging] = useState(false);

  // The drag reads from a ref rather than from state so a pointer move never waits on a render.
  // Reading `frame` from the closure instead made fast drags lag behind the cursor and drift.
  const gesture = useRef<{
    handle: HandleId | 'move';
    startX: number;
    startY: number;
    origin: MediaFrame;
    slideW: number;
    slideH: number;
  } | null>(null);

  const beginGesture = useCallback((event: React.PointerEvent, handle: HandleId | 'move') => {
    const slide = slideRef.current;
    if (!slide) return;
    const rect = slide.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    event.preventDefault();
    event.stopPropagation();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);

    gesture.current = {
      handle,
      startX: event.clientX,
      startY: event.clientY,
      origin: { ...frame },
      slideW: rect.width,
      slideH: rect.height,
    };
    setDragging(true);
    onSelect();
  }, [frame, onSelect, slideRef]);

  const moveGesture = useCallback((event: React.PointerEvent) => {
    const g = gesture.current;
    if (!g) return;

    // Pointer travel converted into the same percentage units the frame is stored in.
    const dx = ((event.clientX - g.startX) / g.slideW) * 100;
    const dy = ((event.clientY - g.startY) / g.slideH) * 100;
    const o = g.origin;

    let next: MediaFrame;
    if (g.handle === 'move') {
      next = {
        ...o,
        // Clamped so a picture cannot be dragged off the slide and lost. It can touch any edge
        // but never leave, which is the behaviour of every canvas a teacher has used before.
        x: clamp(o.x + dx, 0, 100 - o.w),
        y: clamp(o.y + dy, 0, 100 - o.h),
      };
    } else {
      const west = g.handle.includes('w');
      const east = g.handle.includes('e');
      const north = g.handle.includes('n');
      const south = g.handle.includes('s');

      let { x, y, w, h } = o;

      // A west or north handle moves the origin as well as the size, so the opposite edge stays
      // put — dragging the left edge should not shunt the whole picture rightwards.
      if (east) w = clamp(o.w + dx, MIN_SIZE, 100 - o.x);
      if (west) {
        const proposed = clamp(o.w - dx, MIN_SIZE, o.x + o.w);
        x = o.x + o.w - proposed;
        w = proposed;
      }
      if (south) h = clamp(o.h + dy, MIN_SIZE, 100 - o.y);
      if (north) {
        const proposed = clamp(o.h - dy, MIN_SIZE, o.y + o.h);
        y = o.y + o.h - proposed;
        h = proposed;
      }
      next = { x, y, w, h };
    }

    onChange(next);
  }, [onChange]);

  const endGesture = useCallback((event: React.PointerEvent) => {
    if (!gesture.current) return;
    gesture.current = null;
    setDragging(false);
    try {
      (event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
    } catch { /* the pointer may already be gone */ }
  }, []);

  // Escape drops the selection, which is what every editor does and what a teacher will try. It
  // deliberately does not reset the frame: losing a picture's position to a stray keypress would
  // be a far worse surprise than simply deselecting it.
  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDeselect();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, onDeselect]);

  return (
    <div
      className="absolute z-30 group"
      style={{
        left: `${frame.x}%`,
        top: `${frame.y}%`,
        width: `${frame.w}%`,
        height: `${frame.h}%`,
        cursor: dragging ? 'grabbing' : 'grab',
        // A transition would fight the drag, animating toward every intermediate position.
        transition: dragging ? 'none' : 'box-shadow 0.15s ease',
        touchAction: 'none',
      }}
      onPointerDown={e => beginGesture(e, 'move')}
      onPointerMove={moveGesture}
      onPointerUp={endGesture}
      onPointerCancel={endGesture}
      onClick={e => { e.stopPropagation(); onSelect(); }}
    >
      <div className="w-full h-full overflow-hidden" style={{ pointerEvents: 'none' }}>
        {children}
      </div>

      {/* An outline on hover, so it is discoverable that the picture can be moved at all. */}
      <div
        className={
          selected
            ? 'absolute inset-0 ring-2 ring-indigo-500 pointer-events-none'
            : 'absolute inset-0 ring-2 ring-indigo-400/0 group-hover:ring-indigo-400/60 pointer-events-none transition'
        }
      />

      {selected && (
        <>
          {HANDLES.map(handle => (
            <div
              key={handle.id}
              onPointerDown={e => beginGesture(e, handle.id)}
              onPointerMove={moveGesture}
              onPointerUp={endGesture}
              onPointerCancel={endGesture}
              className="absolute w-3 h-3 -ml-1.5 -mt-1.5 rounded-sm bg-white border-2 border-indigo-500 shadow-sm"
              style={{ ...handle.style, cursor: handle.cursor, touchAction: 'none' }}
            />
          ))}

          <button
            type="button"
            onPointerDown={e => e.stopPropagation()}
            onClick={e => { e.stopPropagation(); onReset(); }}
            className="absolute -top-9 left-0 flex items-center gap-1 rounded-md bg-slate-900/90 px-2 py-1 text-[11px] font-medium text-white shadow-lg backdrop-blur hover:bg-slate-800"
            title="Return the picture to its layout position"
          >
            <RotateCcw className="w-3 h-3" />
            Reset
          </button>

          <div className="absolute -top-9 right-0 flex items-center gap-1 rounded-md bg-slate-900/90 px-2 py-1 text-[11px] font-medium text-white shadow-lg backdrop-blur pointer-events-none">
            <Maximize2 className="w-3 h-3" />
            {Math.round(frame.w)}% × {Math.round(frame.h)}%
          </div>
        </>
      )}
    </div>
  );
}
