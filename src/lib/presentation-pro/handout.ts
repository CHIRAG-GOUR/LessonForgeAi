import type { DifferentiationLevel, PresentationV2, SlideItem } from '@/types/presentation-v2';
import { applyLevel } from './apply-level';

/**
 * Builds a printable handout of the deck.
 *
 * Board-exam preparation runs on photocopies, and a slide deck printed as slides is the wrong
 * object for that: sixteen-by-nine pages, dark theme backgrounds that drink a cartridge, and one
 * idea per sheet. This lays the same content out as a document — several slides to a page, black
 * on white, no filled backgrounds — so a class set can be run off on a school copier.
 *
 * Written as a standalone HTML document rather than reusing the slide components: the print form
 * has different priorities from the screen form, and sharing a component between them would mean
 * every future layout change had to keep both honest at once.
 */

const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export interface HandoutOptions {
  level: DifferentiationLevel;
  /** Teacher's copy keeps the speaker notes; the student's copy does not. */
  includeNotes?: boolean;
  /** Leaves ruled space under each slide for the student to write in. */
  includeWorkspace?: boolean;
}

export function buildHandoutHtml(presentation: PresentationV2, options: HandoutOptions): string {
  const { level, includeNotes = false, includeWorkspace = true } = options;

  const levelLabel = level === 'core' ? '' : ` — ${level === 'support' ? 'Support' : 'Stretch'}`;

  const sections = presentation.slides
    .filter(slide => slide.status !== 'failed')
    .map((slide, index) => {
      const content = applyLevel(slide.content, level);
      const items: SlideItem[] = Array.isArray(content.items) ? content.items : [];

      const itemsHtml = items.length
        ? `<ul class="items">${items.map(item => `
            <li>
              <span class="item-head">${escapeHtml(item.heading)}${item.value ? ` <span class="value">${escapeHtml(item.value)}</span>` : ''}</span>
              ${item.text ? `<span class="item-text">${escapeHtml(item.text)}</span>` : ''}
            </li>`).join('')}</ul>`
        : '';

      const terms = content.keyTerms || [];
      const termsHtml = terms.length
        ? `<p class="terms"><strong>Key words:</strong> ${terms.map(t =>
            `${escapeHtml(t.term)}${t.translation ? ` (${escapeHtml(t.translation)})` : ''}`
          ).join(' &middot; ')}</p>`
        : '';

      const notesHtml = includeNotes && slide.speakerNotes
        ? `<p class="notes"><strong>Notes:</strong> ${escapeHtml(slide.speakerNotes)}</p>`
        : '';

      // Ruled space rather than blank space: students write straighter on lines, and lines
      // photocopy cleanly where a grey box does not.
      const workspaceHtml = includeWorkspace
        ? '<div class="workspace"><span></span><span></span><span></span></div>'
        : '';

      return `
        <section class="slide">
          <h2><span class="num">${index + 1}</span>${escapeHtml(content.title)}</h2>
          ${content.subtitle ? `<p class="subtitle">${escapeHtml(content.subtitle)}</p>` : ''}
          ${content.bodyText ? `<p class="body">${escapeHtml(content.bodyText)}</p>` : ''}
          ${itemsHtml}
          ${termsHtml}
          ${notesHtml}
          ${workspaceHtml}
        </section>`;
    })
    .join('');

  // Everything is black on white and unfilled. A school copier renders a mid-grey fill as a muddy
  // block that costs toner and makes the text under it harder to read, so nothing here is filled.
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(presentation.title)}${escapeHtml(levelLabel)}</title>
<style>
  @page { size: A4; margin: 14mm 14mm 16mm; }
  * { box-sizing: border-box; }
  body {
    font-family: Georgia, 'Times New Roman', serif;
    color: #000; background: #fff;
    font-size: 11pt; line-height: 1.45; margin: 0;
  }
  header { border-bottom: 1.5pt solid #000; padding-bottom: 6pt; margin-bottom: 12pt; }
  header h1 { font-size: 15pt; margin: 0 0 2pt; }
  header .meta { font-size: 9pt; letter-spacing: 0.04em; text-transform: uppercase; }
  .namebar { margin-top: 8pt; font-size: 10pt; display: flex; gap: 18pt; }
  .namebar span { flex: 1; border-bottom: 0.75pt solid #000; padding-bottom: 1pt; }

  /* Keeps a slide whole rather than splitting its heading from its content across a page. */
  .slide { break-inside: avoid; page-break-inside: avoid; margin-bottom: 13pt; padding-bottom: 9pt; border-bottom: 0.5pt solid #999; }
  .slide:last-child { border-bottom: none; }
  h2 { font-size: 12.5pt; margin: 0 0 3pt; }
  .num { display: inline-block; min-width: 15pt; font-weight: normal; }
  .subtitle { font-style: italic; margin: 0 0 3pt; }
  .body { margin: 0 0 5pt; }

  .items { margin: 0 0 5pt; padding-left: 15pt; }
  .items li { margin-bottom: 3pt; }
  .item-head { font-weight: bold; }
  .item-text { display: block; }
  .value { font-weight: bold; }

  .terms { font-size: 10pt; margin: 5pt 0 0; }
  .notes { font-size: 9.5pt; font-style: italic; margin: 4pt 0 0; }

  .workspace { margin-top: 7pt; }
  .workspace span { display: block; border-bottom: 0.5pt solid #666; height: 15pt; }

  @media print { body { font-size: 10.5pt; } }
</style>
</head>
<body>
  <header>
    <h1>${escapeHtml(presentation.title)}</h1>
    <div class="meta">Handout${escapeHtml(levelLabel)}${includeNotes ? ' &middot; Teacher copy' : ''}</div>
    ${includeNotes ? '' : '<div class="namebar"><span>Name</span><span>Class</span><span>Date</span></div>'}
  </header>
  ${sections}
</body>
</html>`;
}

/**
 * Opens the handout in a new window and asks the browser to print it.
 *
 * A new window rather than a download: the teacher usually wants paper, not a file, and this puts
 * the print dialog one click away while still letting them choose "Save as PDF" there.
 */
export function printHandout(presentation: PresentationV2, options: HandoutOptions): boolean {
  const html = buildHandoutHtml(presentation, options);
  const win = window.open('', '_blank');
  if (!win) return false;   // a pop-up blocker; the caller tells the teacher rather than failing mutely

  win.document.write(html);
  win.document.close();
  // Printing before images and fonts have settled produces a blank or half-drawn first page.
  win.addEventListener('load', () => win.print(), { once: true });
  return true;
}
