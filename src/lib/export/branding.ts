/**
 * School branding for exported documents.
 *
 * A lesson plan or worksheet leaves the app and goes into a staff folder, a parent's inbox, or
 * thirty students' hands. Carrying the school's name and crest makes it read as the school's
 * document rather than as something printed off a website, which is what teachers actually need
 * before they will hand it out.
 *
 * The logo is stored as a data URI on the user's profile so it needs no network fetch at export
 * time — the same reason diagrams are inlined.
 */

export interface Branding {
  schoolName?: string;
  /** Data URI. Kept small deliberately; see MAX_LOGO_BYTES. */
  schoolLogo?: string;
  teacherName?: string;
}

/** Roughly 400 KB of base64. A crest does not need more, and every export carries it. */
export const MAX_LOGO_BYTES = 400 * 1024;

const escapeHTML = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Reads branding out of whatever profile shape the caller has to hand. */
export function readBranding(profile: Record<string, unknown> | null | undefined): Branding {
  if (!profile) return {};
  const pick = (key: string): string | undefined => {
    const value = profile[key];
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
  };
  return {
    schoolName: pick('schoolName'),
    schoolLogo: pick('schoolLogo'),
    teacherName: pick('teacherName') || pick('name')
  };
}

/**
 * The letterhead strip that opens an exported document.
 * Returns an empty string when nothing has been configured, so an unbranded export keeps the
 * plain title block rather than gaining an empty bar.
 */
export function buildLetterheadHTML(branding: Branding): string {
  const { schoolName, schoolLogo } = branding;
  if (!schoolName && !schoolLogo) return '';

  // A table, not flexbox: Word's HTML importer lays tables out reliably and flex containers not
  // at all, and this strip has to survive the trip into a .doc.
  return `
    <table class="lf-letterhead" role="presentation" style="width:100%;border-collapse:collapse;border:none;margin:0 0 14px 0;">
      <tr>
        ${schoolLogo ? `
          <td style="border:none;padding:0 12px 0 0;width:52px;vertical-align:middle;">
            <img src="${schoolLogo}" alt="" style="width:48px;height:48px;object-fit:contain;display:block;margin:0;" />
          </td>` : ''}
        <td style="border:none;padding:0;vertical-align:middle;">
          ${schoolName ? `<div style="font-size:13pt;font-weight:bold;color:#0f172a;letter-spacing:0.01em;">${escapeHTML(schoolName)}</div>` : ''}
        </td>
      </tr>
    </table>
  `;
}
