/**
 * Drafts the NCERT curriculum map into src/config/ncert/curriculum.ts.
 *
 * The *book list* below is enumerated by hand — which subjects and titles exist per class is
 * stable, public and easy to get right. Only the chapter listings are drafted by the model, and
 * every book is written out with `verified: false` until a teacher checks it against the printed
 * contents page. The resolver treats unverified entries as steering-only: they shape vocabulary
 * and scope but are never printed as a citation.
 *
 * Usage:
 *   node scripts/build-ncert-map.mjs            # everything
 *   node scripts/build-ncert-map.mjs 6 7 8      # only these classes
 */

import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(import.meta.dirname, '..');
// Written separately from curriculum.ts so regenerating the draft never destroys the
// verification work a teacher has done — curriculum.ts merges the two.
const OUT = path.join(ROOT, 'src/config/ncert/curriculum.generated.ts');
const NL = String.fromCharCode(10);

function loadKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY;
  for (const raw of fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(NL)) {
    const line = raw.trim();
    const eq = line.indexOf('=');
    if (eq === -1 || line.startsWith('#')) continue;
    if (line.slice(0, eq).trim() === 'GEMINI_API_KEY') return line.slice(eq + 1).trim();
  }
  throw new Error('GEMINI_API_KEY not found');
}

/** class, subject, and the printed book title where the subject spans several books. */
const BOOKS = [
  [6, 'Science'], [6, 'Mathematics'],
  [6, 'History', 'Our Pasts I'], [6, 'Geography', 'The Earth Our Habitat'],
  [6, 'Civics', 'Social and Political Life I'],
  [6, 'English', 'Honeysuckle'], [6, 'Hindi', 'Vasant Bhag 1'],

  [7, 'Science'], [7, 'Mathematics'],
  [7, 'History', 'Our Pasts II'], [7, 'Geography', 'Our Environment'],
  [7, 'Civics', 'Social and Political Life II'],
  [7, 'English', 'Honeycomb'], [7, 'Hindi', 'Vasant Bhag 2'],

  [8, 'Science'], [8, 'Mathematics'],
  [8, 'History', 'Our Pasts III'], [8, 'Geography', 'Resources and Development'],
  [8, 'Civics', 'Social and Political Life III'],
  [8, 'English', 'Honeydew'], [8, 'Hindi', 'Vasant Bhag 3'],

  [9, 'Science'], [9, 'Mathematics'],
  [9, 'History', 'India and the Contemporary World I'],
  [9, 'Geography', 'Contemporary India I'],
  [9, 'Political Science', 'Democratic Politics I'],
  [9, 'Economics'], [9, 'English', 'Beehive'], [9, 'Hindi', 'Kshitij Bhag 1'],

  [10, 'Science'], [10, 'Mathematics'],
  [10, 'History', 'India and the Contemporary World II'],
  [10, 'Geography', 'Contemporary India II'],
  [10, 'Political Science', 'Democratic Politics II'],
  [10, 'Economics', 'Understanding Economic Development'],
  [10, 'English', 'First Flight'], [10, 'Hindi', 'Kshitij Bhag 2'],

  // ── Class 11 · Science ──
  [11, 'Physics'], [11, 'Chemistry'], [11, 'Biology'], [11, 'Mathematics'],
  [11, 'English', 'Hornbill'],
  // ── Class 11 · Commerce ──
  [11, 'Accountancy', 'Financial Accounting I'],
  [11, 'Accountancy', 'Financial Accounting II'],
  [11, 'Business Studies'],
  [11, 'Economics', 'Indian Economic Development'],
  [11, 'Economics', 'Statistics for Economics'],
  // ── Class 11 · Humanities ──
  [11, 'History', 'Themes in World History'],
  [11, 'Geography', 'Fundamentals of Physical Geography'],
  [11, 'Geography', 'India Physical Environment'],
  [11, 'Political Science', 'Indian Constitution at Work'],
  [11, 'Political Science', 'Political Theory'],
  [11, 'Sociology', 'Introducing Sociology'],
  [11, 'Sociology', 'Understanding Society'],
  [11, 'Psychology', 'Introduction to Psychology'],
  [11, 'Fine Arts', 'An Introduction to Indian Art I'],
  [11, 'Home Science', 'Human Ecology and Family Sciences I'],

  // ── Class 12 · Science ──
  [12, 'Physics'], [12, 'Chemistry'], [12, 'Biology'], [12, 'Mathematics'],
  [12, 'English', 'Flamingo'],
  // ── Class 12 · Commerce ──
  [12, 'Accountancy', 'Accountancy I: Partnership Firms and Companies'],
  [12, 'Accountancy', 'Accountancy II: Company Accounts and Analysis of Financial Statements'],
  [12, 'Business Studies', 'Business Studies I: Principles and Functions of Management'],
  [12, 'Business Studies', 'Business Studies II: Business Finance and Marketing'],
  [12, 'Economics', 'Introductory Macroeconomics'],
  [12, 'Economics', 'Introductory Microeconomics'],
  // ── Class 12 · Humanities ──
  [12, 'History', 'Themes in Indian History I'],
  [12, 'History', 'Themes in Indian History II'],
  [12, 'History', 'Themes in Indian History III'],
  [12, 'Geography', 'Fundamentals of Human Geography'],
  [12, 'Geography', 'India People and Economy'],
  [12, 'Political Science', 'Contemporary World Politics'],
  [12, 'Political Science', 'Politics in India Since Independence'],
  [12, 'Sociology', 'Indian Society'],
  [12, 'Sociology', 'Social Change and Development in India'],
  [12, 'Psychology'],
  [12, 'Fine Arts', 'An Introduction to Indian Art II'],
  [12, 'Home Science', 'Human Ecology and Family Sciences II'],
];

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    chapters: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          number: { type: 'INTEGER' },
          title: { type: 'STRING' },
          sections: { type: 'ARRAY', items: { type: 'STRING' } },
          keyTerms: { type: 'ARRAY', items: { type: 'STRING' } },
          learningOutcomes: { type: 'ARRAY', items: { type: 'STRING' } },
        },
        required: ['number', 'title', 'keyTerms'],
      },
    },
  },
  required: ['chapters'],
};

/**
 * Closes a JSON object that was cut off, keeping whatever complete entries it holds.
 * Walks back to each closing brace and tries the few tail shapes this schema can end in.
 */
function salvageJson(text) {
  let cut = text.lastIndexOf('}');
  while (cut > 0) {
    for (const tail of [']}', '}]}', '}}]}']) {
      try {
        return JSON.parse(text.slice(0, cut + 1) + tail);
      } catch { /* try the next shape */ }
    }
    cut = text.lastIndexOf('}', cut - 1);
  }
  return null;
}

async function draftBook(key, [cls, subject, bookTitle]) {
  const label = `Class ${cls} ${subject}${bookTitle ? ` (${bookTitle})` : ''}`;
  const prompt =
    `List the chapters of the NCERT textbook for ${label}, as published by NCERT for Indian ` +
    `schools following the CBSE syllabus.${NL}${NL}` +
    `For each chapter give:${NL}` +
    `- number: the chapter number as printed${NL}` +
    `- title: the chapter title exactly as printed${NL}` +
    // Kept deliberately lean. Asking for every sub-section of a twenty-chapter book pushed the
    // answer past the token budget, and a book cut off mid-sentence is worth less than a
    // complete list of chapters with fewer details on each.
    `- sections: up to 6 main sub-sections, short titles only (omit if unsure)${NL}` +
    `- keyTerms: 6 to 10 terms the chapter introduces, as the textbook words them${NL}` +
    `- learningOutcomes: 2 things a student should be able to do afterwards, one line each${NL}${NL}` +
    `Keep every field short. Completeness of the chapter list matters more than detail per ` +
    `chapter.${NL}${NL}` +
    `Report the book as it actually is. If you are unsure whether a chapter belongs to this ` +
    `book, leave it out rather than guessing — an invented chapter is worse than a short list.`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: SCHEMA,
          temperature: 0,
          maxOutputTokens: 32768,
        },
      }),
    }
  );

  if (!res.ok) throw new Error(`HTTP ${res.status} for ${label}`);
  const body = await res.json();
  const text = body.candidates?.[0]?.content?.parts?.map(p => p.text).filter(Boolean).join('') || '';

  // "Unexpected end of JSON input" on its own says nothing about why. A book can come back empty
  // because the whole budget went on the answer, or because the request was refused — those need
  // different responses, so name the reason rather than reporting a parse error.
  if (!text.trim()) {
    const finish = body.candidates?.[0]?.finishReason || 'unknown';
    const used = body.usageMetadata?.candidatesTokenCount ?? '?';
    throw new Error(`empty response (finishReason=${finish}, tokens=${used})`);
  }

  // A long contents page can be cut off mid-chapter. Throwing the whole book away over its last
  // entry is the wrong trade — close the truncated JSON and keep the chapters that did arrive.
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = salvageJson(text);
    if (!parsed) throw new Error(`unparseable response (${text.length} chars)`);
    console.log(`       recovered a truncated response for ${label}`);
  }
  const chapters = Array.isArray(parsed.chapters) ? parsed.chapters : [];

  // Structural sanity: a number in range and a non-empty title.
  const clean = chapters
    .filter(c => Number.isInteger(c.number) && c.number > 0 && c.number < 40 && String(c.title || '').trim())
    .sort((a, b) => a.number - b.number);

  if (clean.length === 0) throw new Error('no usable chapters');

  // Repeated chapter numbers are not automatically an error. Several NCERT books are split into
  // parts that each restart at 1 — Flamingo runs Prose 1-8 and Poetry 1-6 — so rejecting the
  // whole book on a repeat threw away a correctly-reported contents page. Only a repeated
  // *title* is a genuine duplicate.
  const seenTitles = new Set();
  const deduped = clean.filter(c => {
    const key = String(c.title).trim().toLowerCase();
    if (seenTitles.has(key)) return false;
    seenTitles.add(key);
    return true;
  });

  // Renumber so lookups stay unambiguous, keeping the printed number for reference.
  const numbers = deduped.map(c => c.number);
  const hasRepeats = numbers.length !== new Set(numbers).size;
  const final = hasRepeats
    ? deduped.map((c, i) => ({ ...c, number: i + 1, printedNumber: c.number }))
    : deduped;

  if (hasRepeats) {
    console.log(`       ${label}: parts restart numbering; renumbered ${final.length} chapters`);
  }

  return { class: cls, subject, bookTitle, chapters: final, verified: false, source: 'model-drafted' };
}

const args = process.argv.slice(2);
// Re-drafting a book that is already on disk costs quota and can only make it worse, so by
// default the script fills gaps: books that failed last time, and books newly added to the list.
const force = args.includes('--force');
const only = args.map(Number).filter(Boolean);

const key = loadKey();

/**
 * Books already on disk from an earlier run.
 *
 * Without this, `build-ncert-map.mjs 9 10 11 12` writes out only classes 9-12 and silently
 * deletes 6-8 — the whole map replaced by whichever slice someone happened to ask for.
 */
function loadExisting() {
  if (!fs.existsSync(OUT)) return [];
  const previous = fs.readFileSync(OUT, 'utf8');
  // Anchor past the type annotation: `NcertBook[]` contains a bracket, so searching for the
  // first `[` after "GENERATED_BOOKS" lands inside the type and the parse fails — which silently
  // looks like "no existing map" and redrafts every book that was already on disk.
  const marker = previous.indexOf('GENERATED_BOOKS');
  if (marker === -1) return [];
  const assign = previous.indexOf('=', marker);
  const start = previous.indexOf('[', assign);
  const end = previous.lastIndexOf(']');
  if (assign === -1 || start === -1 || end <= start) return [];
  try {
    return JSON.parse(previous.slice(start, end + 1));
  } catch {
    console.warn('Could not read the existing map; rebuilding from this run alone.');
    return [];
  }
}

const existing = loadExisting();
const have = new Set(existing.map(b => `${b.class}|${b.subject}|${b.bookTitle || ''}`));

const targets = BOOKS
  .filter(b => (only.length ? only.includes(b[0]) : true))
  .filter(b => force || !have.has(`${b[0]}|${b[1]}|${b[2] || ''}`));

const skipped = BOOKS.filter(b => (only.length ? only.includes(b[0]) : true)).length - targets.length;
console.log(
  `${targets.length} book(s) to draft` +
  (skipped ? `, ${skipped} already on disk (pass --force to redo them)` : '')
);

const books = [];
const failures = [];

for (const entry of targets) {
  const label = `Class ${entry[0]} ${entry[1]}`;
  try {
    const book = await draftBook(key, entry);
    books.push(book);
    console.log(`  ok   ${label.padEnd(28)} ${book.chapters.length} chapters`);
  } catch (err) {
    failures.push(`${label}: ${err.message}`);
    console.log(`  FAIL ${label.padEnd(28)} ${err.message}`);
  }
}

// This run's books replace their previous entry; every other book carries through untouched.
const bookKey = b => `${b.class}|${b.subject}|${b.bookTitle || ''}`;
const merged = new Map(existing.map(b => [bookKey(b), b]));
for (const book of books) merged.set(bookKey(book), book);
const allBooks = Array.from(merged.values())
  .sort((a, b) => a.class - b.class || a.subject.localeCompare(b.subject));

const header = `/**
 * NCERT curriculum map — chapter structure only, no textbook content.
 *
 * DRAFTED BY MODEL, NOT YET VERIFIED.
 * Every book below carries \`verified: false\`. Until a teacher has checked a book against the
 * printed contents page and flipped that flag, the resolver uses it to steer vocabulary and
 * scope but never prints its chapter number as a citation — see lib/ncert/resolve.ts.
 *
 * Regenerate with: node scripts/build-ncert-map.mjs
 * Generated: ${new Date().toISOString().slice(0, 10)}
 */

import type { NcertBook } from './types';

export const GENERATED_BOOKS: NcertBook[] = ${JSON.stringify(allBooks, null, 2)};
`;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, header);

const chapterCount = allBooks.reduce((n, b) => n + b.chapters.length, 0);
console.log(`${NL}Wrote ${allBooks.length} books / ${chapterCount} chapters to ${path.relative(ROOT, OUT)}`);
if (failures.length) console.log(`${failures.length} book(s) failed:${NL}  ` + failures.join(`${NL}  `));
