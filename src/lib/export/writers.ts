/**
 * The PDF and Word writers.
 *
 * PDF goes through a hidden same-document iframe rather than `window.open`: a popup is blocked
 * by default in most browsers, and the old path called `print()` on a 400ms timer and then
 * closed the window immediately — which both printed before the diagrams had decoded and, in
 * Safari and Firefox, tore down the document while the print job was still reading it.
 *
 * Word gets a real Office document header. Without the `mso` block Word has no page size,
 * margins, header or footer to work from, so A4 setup and page numbers were silently dropped.
 */

import { prepareExportBody, waitForImages, toFileName, downloadBlob } from './document';
import { buildLetterheadHTML, type Branding } from './branding';

export interface ExportContext {
  /** The live, edited document node. */
  source: HTMLElement;
  title: string;
  /** Subtitle printed under the title on the cover line — usually the tool name. */
  subtitle?: string;
  /** Complete export stylesheet: shared base plus this tool's overrides. */
  styles: string;
  studentMode?: boolean;
  /** Top-level fields this tool declares as teacher-only. */
  studentHidden?: string[];
  /** School name and crest, printed above the title. */
  branding?: Branding;
}

/** Byte-order mark. Spelled by code point so no editor or shell can eat it. */
const BOM = String.fromCharCode(0xfeff);

const escapeHTML = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** The letterhead and title block both formats open with. */
function buildDocumentHead(title: string, subtitle?: string, branding?: Branding): string {
  const printed = new Date().toLocaleDateString(undefined, {
    year: 'numeric', month: 'long', day: 'numeric'
  });
  const byline = [subtitle, branding?.teacherName].filter(Boolean).join(' · ');
  return `
    ${buildLetterheadHTML(branding || {})}
    <div class="lf-doc-head">
      <div class="lf-doc-title">${escapeHTML(title)}</div>
      <div class="lf-doc-meta">${byline ? escapeHTML(byline) + ' &middot; ' : ''}${escapeHTML(printed)}</div>
    </div>
  `;
}

// ─────────────────────────────────────────────────────────────────────────────
// PDF (browser print)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Renders the document to the browser's print dialog, with every diagram decoded first.
 * Resolves once the dialog has been dismissed.
 */
export async function exportToPdf(context: ExportContext): Promise<void> {
  const body = await prepareExportBody(context.source, {
    studentMode: context.studentMode,
    studentHidden: context.studentHidden,
    // Print fetches the pictures inside the frame, and `waitForImages` below holds the dialog
    // until they land — cheaper than base64-inflating a document that may hold thirty diagrams.
    inline: false
  });

  const frame = document.createElement('iframe');
  // Positioned off-screen rather than `display:none`: a hidden frame never lays out, and a
  // frame with no layout prints blank pages.
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText =
    'position:fixed;right:0;bottom:0;width:210mm;height:297mm;border:0;opacity:0;pointer-events:none;';
  document.body.appendChild(frame);

  try {
    const doc = frame.contentDocument;
    const win = frame.contentWindow;
    if (!doc || !win) throw new Error('Could not open a print frame');

    doc.open();
    doc.write(
      '<!DOCTYPE html><html><head><meta charset="utf-8">' +
      `<title>${escapeHTML(context.title)}</title>` +
      `<style>${context.styles}</style>` +
      '</head><body>' +
      buildDocumentHead(context.title, context.subtitle, context.branding) +
      body.innerHTML +
      '</body></html>'
    );
    doc.close();

    // Pictures and fonts both have to be ready: printing early drops diagrams from the PDF and
    // reflows the text against fallback metrics.
    await waitForImages(doc);
    if (doc.fonts?.ready) {
      await Promise.race([doc.fonts.ready, new Promise(resolve => setTimeout(resolve, 3000))]);
    }

    await new Promise<void>(resolve => {
      // `afterprint` is the only reliable signal that the dialog has closed. The timer is a
      // backstop for browsers that never fire it, not the primary mechanism it used to be.
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        resolve();
      };
      win.addEventListener('afterprint', finish, { once: true });
      setTimeout(finish, 120000);
      win.focus();
      win.print();
    });
  } finally {
    // Let the print job finish reading the frame before it is removed.
    setTimeout(() => frame.parentNode?.removeChild(frame), 1000);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Word (.doc)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Word page setup. The `mso-*` properties and the `WordSection1` page rule are what give the
 * file an A4 page, real margins and a footer that counts pages; a plain CSS `@page` does not.
 */
const WORD_PAGE_SETUP = `
  @page WordSection1 {
    size: 21cm 29.7cm;
    margin: 2cm 1.8cm 2cm 1.8cm;
    mso-page-orientation: portrait;
    mso-header-margin: 1cm;
    mso-footer-margin: 1cm;
    mso-footer: f1;
  }
  div.WordSection1 { page: WordSection1; }
  p.MsoFooter, li.MsoFooter, div.MsoFooter {
    margin: 0;
    font-size: 9pt;
    font-family: 'Segoe UI', Calibri, sans-serif;
    color: #64748b;
    text-align: center;
  }
`;

export interface WordExportResult {
  /** Diagrams embedded in the file. */
  inlined: number;
  /** Diagrams the document contained. */
  total: number;
}

/**
 * Builds and downloads the Word document.
 *
 * Images are inlined first: Word will not fetch linked pictures for a document handed to it as
 * HTML, so every diagram used to open as an empty placeholder box.
 */
export async function exportToWord(context: ExportContext): Promise<WordExportResult> {
  const body = await prepareExportBody(context.source, {
    studentMode: context.studentMode,
    studentHidden: context.studentHidden,
    inline: true
  });

  const images = Array.from(body.querySelectorAll('img'));
  const inlined = images.filter(img => (img.getAttribute('src') || '').startsWith('data:')).length;

  const html =
    '<html xmlns:o="urn:schemas-microsoft-com:office:office" ' +
    'xmlns:w="urn:schemas-microsoft-com:office:word" ' +
    'xmlns="http://www.w3.org/TR/REC-html40">' +
    '<head><meta charset="utf-8">' +
    `<title>${escapeHTML(context.title)}</title>` +
    // Word reads its document-level settings out of this block and every other reader ignores it.
    '<!--[if gte mso 9]><xml><w:WordDocument>' +
    '<w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/>' +
    '</w:WordDocument></xml><![endif]-->' +
    `<style>${context.styles}${WORD_PAGE_SETUP}</style>` +
    '</head><body lang="EN">' +
    '<div class="WordSection1">' +
    buildDocumentHead(context.title, context.subtitle, context.branding) +
    body.innerHTML +
    '</div>' +
    // The footer body that `mso-footer: f1` above binds to.
    '<div style="mso-element:footer" id="f1"><p class="MsoFooter">' +
    'Page <span style="mso-field-code: PAGE"></span> of ' +
    '<span style="mso-field-code: NUMPAGES"></span>' +
    '</p></div>' +
    '</body></html>';

  // The BOM is what makes Word open the file as UTF-8 rather than the system code page.
  const blob = new Blob([BOM + html], { type: 'application/msword;charset=utf-8' });
  downloadBlob(blob, toFileName(context.title, 'doc'));

  return { inlined, total: images.length };
}
