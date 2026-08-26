/**
 * The NCERT curriculum map the app actually reads.
 *
 * Two sources are merged here:
 *
 *  - `curriculum.generated.ts` — drafted by `scripts/build-ncert-map.mjs`, always
 *    `verified: false`. Regenerating it is safe because nothing hand-written lives in that file.
 *  - `VERIFIED_BOOKS` below — books a teacher has checked against the printed contents page.
 *    These win over the generated draft for the same class and subject.
 *
 * The split matters: without it, the first regeneration would silently throw away every hour of
 * verification anyone had done, and nobody would notice until a wrong chapter number reached a
 * printed lesson plan.
 */

import type { NcertBook } from './types';
import { GENERATED_BOOKS } from './curriculum.generated';

/**
 * Books checked against the printed contents page.
 *
 * To verify a book: open the NCERT contents page, correct the entry in the generated file, move
 * the corrected entry here, and set `verified: true`. Only verified books may be cited by chapter
 * number in generated documents — see `buildNcertContext` in lib/ncert/resolve.ts.
 */
export const VERIFIED_BOOKS: NcertBook[] = [];

function bookKey(book: NcertBook): string {
  return `${book.class}|${book.subject}|${book.bookTitle || ''}`;
}

/** Verified entries replace their generated counterpart; everything else passes through. */
function mergeBooks(): NcertBook[] {
  const merged = new Map<string, NcertBook>();
  for (const book of GENERATED_BOOKS) merged.set(bookKey(book), book);
  for (const book of VERIFIED_BOOKS) merged.set(bookKey(book), book);
  return Array.from(merged.values());
}

export const NCERT_BOOKS: NcertBook[] = mergeBooks();

export const NCERT_STATS = {
  books: NCERT_BOOKS.length,
  verifiedBooks: NCERT_BOOKS.filter(b => b.verified).length,
  chapters: NCERT_BOOKS.reduce((total, book) => total + book.chapters.length, 0),
};
