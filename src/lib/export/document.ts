/**
 * Shared plumbing for turning the on-screen document into a PDF or a Word file.
 *
 * Both exports start from the same edited DOM, so everything that has to happen to that DOM
 * before it leaves the browser — dropping editor chrome, dropping diagrams that never arrived,
 * inlining the pictures — belongs here rather than being written twice and drifting apart.
 */

import { apiFetch } from '@/lib/api-client';

/** Collects every remote image the export will need to inline. */
export function collectRemoteImageUrls(root: HTMLElement): string[] {
  return Array.from(root.querySelectorAll('img'))
    .map(img => img.getAttribute('src') || '')
    .filter(src => /^https?:\/\//i.test(src));
}

/**
 * Swaps remote image sources for inline `data:` URIs.
 *
 * Word does not fetch pictures over the network for a document handed to it as HTML, and a
 * print window races image loading against the print dialog — a diagram that has not decoded
 * yet simply does not appear on the page. Inlining removes both failure modes.
 *
 * A picture that cannot be inlined keeps its original URL: a link that may not render beats
 * losing the diagram outright.
 */
export async function fetchInlineAssets(urls: string[]): Promise<Record<string, string>> {
  if (urls.length === 0) return {};
  try {
    const response = await apiFetch('/api/embed-assets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls })
    });
    if (!response.ok) return {};
    const { assets } = (await response.json()) as { assets: Record<string, string> };
    return assets || {};
  } catch (err) {
    console.warn('Could not inline export assets; falling back to linked images:', err);
    return {};
  }
}

export async function inlineImages(root: HTMLElement): Promise<{ inlined: number; total: number }> {
  const urls = collectRemoteImageUrls(root);
  if (urls.length === 0) return { inlined: 0, total: 0 };

  const assets = await fetchInlineAssets(urls);

  let inlined = 0;
  for (const img of Array.from(root.querySelectorAll('img'))) {
    const src = img.getAttribute('src') || '';
    const dataUri = assets[src];
    if (!dataUri) continue;
    img.setAttribute('src', dataUri);
    inlined++;
  }
  return { inlined, total: urls.length };
}

export interface PrepareOptions {
  /** Drop answer keys and teacher-only sections — the copy going to students. */
  studentMode?: boolean;
  /** Top-level output fields this tool declares as teacher-only (`ToolConfig.studentHidden`). */
  studentHidden?: string[];
  /** Replace remote images with inline data URIs. */
  inline?: boolean;
}

/**
 * Removes everything a student must not see.
 *
 * Three passes, because answer content appears in three shapes: explicitly marked blocks
 * (`data-teacher-only`, which is how a key nested inside another section is caught — LessonForge
 * puts one inside every handout), whole sections the tool declares as teacher-only, and a
 * name-based backstop for any renderer that has not been marked up yet.
 *
 * The previous implementation was a single `querySelector('[id*="answerKey"]')` — singular, so
 * it removed only the first match even when a worksheet had several, and it never saw a nested
 * key at all.
 */
function stripTeacherOnly(root: HTMLElement, studentHidden: string[] = []): number {
  let removed = 0;
  const drop = (el: Element | null) => {
    if (!el) return;
    el.remove();
    removed++;
  };

  root.querySelectorAll('[data-teacher-only]').forEach(drop);

  for (const key of studentHidden) {
    // Section ids are emitted as `section-<key>` by every renderer.
    root.querySelectorAll(`[id="section-${CSS.escape(key)}"]`).forEach(drop);
  }

  // Backstop for renderers that predate the declaration.
  root.querySelectorAll('[id*="answerKey" i], [id*="answer_key" i]').forEach(drop);

  return removed;
}

/**
 * Produces a detached copy of the document, ready to be written into a print frame or a Word
 * file. The live DOM is never mutated, so exporting can never disturb what the teacher is
 * editing on screen.
 */
export async function prepareExportBody(
  source: HTMLElement,
  options: PrepareOptions = {}
): Promise<HTMLElement> {
  const clone = source.cloneNode(true) as HTMLElement;

  // Editor-only chrome: section move handles, insert bars, the streaming caret.
  clone.querySelectorAll('[data-no-export], .add-block-bar, .img-insert-btn').forEach(el => el.remove());
  clone.querySelectorAll('.lf-stream-in, .lf-stream-active').forEach(el => {
    el.classList.remove('lf-stream-in', 'lf-stream-active');
  });

  // A diagram that is still rendering — or that failed — must not print as a status message.
  clone.querySelectorAll('[data-lf-pending]').forEach(el => el.remove());

  // Must run before <details> are forced open below, or a teacher answer key that happens to be
  // collapsed on screen would be expanded onto the student's page.
  if (options.studentMode) stripTeacherOnly(clone, options.studentHidden);

  // Every <details> prints open; a collapsed unit-plan day would otherwise export as a bare
  // heading with its whole lesson missing.
  clone.querySelectorAll('details').forEach(el => el.setAttribute('open', ''));

  if (options.inline) await inlineImages(clone);

  return clone;
}

/** Waits until every image in a container has decoded, or until `timeoutMs` elapses. */
export function waitForImages(root: ParentNode, timeoutMs = 15000): Promise<void> {
  const images = Array.from(root.querySelectorAll('img'));
  const pending = images.filter(img => !img.complete || img.naturalWidth === 0);
  if (pending.length === 0) return Promise.resolve();

  return new Promise<void>(resolve => {
    let remaining = pending.length;
    let settled = false;

    const done = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const one = () => {
      remaining--;
      if (remaining <= 0) done();
    };

    // A broken image resolves too: the export should still produce a file, just without it.
    pending.forEach(img => {
      img.addEventListener('load', one, { once: true });
      img.addEventListener('error', one, { once: true });
    });

    setTimeout(done, timeoutMs);
  });
}

/** Filename-safe version of a document title. */
export function toFileName(title: string, extension: string): string {
  const base = title.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 80);
  return `${base || 'LessonForge_Document'}.${extension}`;
}

/** Hands a generated file to the browser's download machinery. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Revoking synchronously can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
