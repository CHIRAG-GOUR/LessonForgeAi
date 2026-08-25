/**
 * Structural repairs applied to a generated document before it is rendered.
 *
 * Schema descriptions are a request, not a constraint — the model can and does ignore them under
 * inputs nobody tested. Anything that must be true of the output is enforced here instead, where
 * it holds regardless of what came back.
 *
 * Runs on partial documents during streaming as well as the finished one, so a defect never
 * flashes on screen before being tidied away.
 */

/** Strips the label the model writes into its own section title ("Section A: Essay" → "Essay"). */
export function stripSectionLabel(title: string): string {
  return title.replace(/^\s*(?:section|part)\s*[-–—]?\s*[A-Za-z0-9]{1,3}\s*[:.\-–—]\s*/i, '').trim();
}

/** The identity two sections must share before they are considered the same section. */
function sectionKey(section: Record<string, unknown>): string {
  const title = String(section.sectionTitle || '').trim();
  // Compared with the label removed, so "Section A: Multiple Choice" and "Section B: Multiple
  // Choice" are recognised as the same duplicated section under different letters.
  const bare = stripSectionLabel(title).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  return bare || title.toLowerCase();
}

function toCount(value: unknown): number {
  const n = typeof value === 'number' ? value : Number.parseFloat(String(value ?? ''));
  return Number.isFinite(n) ? n : 0;
}

/**
 * Folds repeated exam sections into one.
 *
 * The model was observed emitting "Section A: Multiple Choice Questions" twice — sometimes every
 * section twice — which puts the same questions on the paper more than once and makes the section
 * marks disagree with the paper total. Merging keeps every question, in order, under a single
 * heading, and recomputes the section's marks from the questions it actually contains.
 */
export function mergeDuplicateSections(
  sections: Record<string, unknown>[]
): Record<string, unknown>[] {
  const byKey = new Map<string, Record<string, unknown>>();

  for (const section of sections) {
    if (!section || typeof section !== 'object') continue;
    const key = sectionKey(section);
    const questions = Array.isArray(section.questions) ? section.questions : [];
    const existing = byKey.get(key);

    if (!existing) {
      byKey.set(key, { ...section, questions: [...questions] });
      continue;
    }

    // Same section again: keep the questions that are genuinely new.
    const seen = new Set(
      (existing.questions as unknown[]).map(q =>
        String((q as Record<string, unknown>)?.questionText || JSON.stringify(q)).trim().toLowerCase()
      )
    );
    for (const question of questions) {
      const id = String(
        (question as Record<string, unknown>)?.questionText || JSON.stringify(question)
      ).trim().toLowerCase();
      if (seen.has(id)) continue;
      seen.add(id);
      (existing.questions as unknown[]).push(question);
    }
  }

  // The stated section total is only trustworthy when it matches the questions that survived.
  return Array.from(byKey.values()).map(section => {
    const questions = section.questions as Record<string, unknown>[];
    const summed = questions.reduce((total, q) => total + toCount(q?.marks), 0);
    return summed > 0 ? { ...section, sectionTotalMarks: summed } : section;
  });
}

/** Per-tool repairs. Tools without an entry are returned untouched. */
const NORMALIZERS: Record<string, (doc: Record<string, unknown>) => Record<string, unknown>> = {
  'assessment-studio': doc => {
    if (!Array.isArray(doc.sections)) return doc;
    const merged = mergeDuplicateSections(doc.sections as Record<string, unknown>[]);
    if (merged.length === (doc.sections as unknown[]).length) return doc;
    return { ...doc, sections: merged };
  }
};

export function normalizeOutput<T extends Record<string, unknown> | null | undefined>(
  toolId: string | undefined,
  doc: T
): T {
  if (!doc || !toolId) return doc;
  const normalizer = NORMALIZERS[toolId];
  if (!normalizer) return doc;
  try {
    return normalizer(doc as Record<string, unknown>) as T;
  } catch {
    // A repair must never cost the teacher the document it was meant to tidy.
    return doc;
  }
}
