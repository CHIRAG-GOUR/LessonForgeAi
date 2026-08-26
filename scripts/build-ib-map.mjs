/**
 * Drafts the IB curriculum map into src/config/curriculum/ib.generated.ts.
 *
 * IB prescribes no textbooks, so there is nothing here equivalent to a chapter list. What a
 * teacher works from is a subject guide: units built on a key concept, framed by a global
 * context, developing ATL skills, assessed against criteria using specific command terms. That
 * is what gets drafted.
 *
 * As with the NCERT map, the *subject list* is enumerated by hand and only the unit content is
 * drafted, always `verified: false` until someone checks it against the published guide.
 *
 * Usage:
 *   node scripts/build-ib-map.mjs             # fill gaps
 *   node scripts/build-ib-map.mjs --force     # redraft everything
 */

import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'src/config/curriculum/ib.generated.ts');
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

/**
 * [programme, group, subject, gradeFrom, gradeTo, level?]
 *
 * MYP years 1-5 map onto grades 6-10 and are taught as one continuum, so each MYP subject is
 * drafted once across that range rather than once per year. DP is split SL/HL because the
 * syllabus genuinely differs.
 */
const SUBJECTS = [
  // ── MYP (grades 6-10) — the eight subject groups ──
  ['MYP', 'Language and Literature', 'English Language and Literature', 6, 10],
  ['MYP', 'Language Acquisition', 'French', 6, 10],
  ['MYP', 'Language Acquisition', 'Spanish', 6, 10],
  ['MYP', 'Language Acquisition', 'Hindi', 6, 10],
  ['MYP', 'Individuals and Societies', 'Individuals and Societies', 6, 10],
  ['MYP', 'Sciences', 'Integrated Sciences', 6, 10],
  ['MYP', 'Sciences', 'Biology', 9, 10],
  ['MYP', 'Sciences', 'Chemistry', 9, 10],
  ['MYP', 'Sciences', 'Physics', 9, 10],
  ['MYP', 'Mathematics', 'Mathematics', 6, 10],
  ['MYP', 'Arts', 'Visual Arts', 6, 10],
  ['MYP', 'Arts', 'Performing Arts', 6, 10],
  ['MYP', 'Physical and Health Education', 'Physical and Health Education', 6, 10],
  ['MYP', 'Design', 'Design', 6, 10],

  // ── DP (grades 11-12) ──
  ['DP', 'Group 1: Studies in Language and Literature', 'English A: Language and Literature', 11, 12, 'SL'],
  ['DP', 'Group 1: Studies in Language and Literature', 'English A: Language and Literature', 11, 12, 'HL'],
  ['DP', 'Group 2: Language Acquisition', 'French B', 11, 12, 'SL'],
  ['DP', 'Group 2: Language Acquisition', 'Spanish B', 11, 12, 'SL'],
  ['DP', 'Group 3: Individuals and Societies', 'History', 11, 12, 'SL'],
  ['DP', 'Group 3: Individuals and Societies', 'History', 11, 12, 'HL'],
  ['DP', 'Group 3: Individuals and Societies', 'Geography', 11, 12, 'SL'],
  ['DP', 'Group 3: Individuals and Societies', 'Economics', 11, 12, 'SL'],
  ['DP', 'Group 3: Individuals and Societies', 'Economics', 11, 12, 'HL'],
  ['DP', 'Group 3: Individuals and Societies', 'Business Management', 11, 12, 'SL'],
  ['DP', 'Group 3: Individuals and Societies', 'Psychology', 11, 12, 'SL'],
  ['DP', 'Group 4: Sciences', 'Biology', 11, 12, 'SL'],
  ['DP', 'Group 4: Sciences', 'Biology', 11, 12, 'HL'],
  ['DP', 'Group 4: Sciences', 'Chemistry', 11, 12, 'SL'],
  ['DP', 'Group 4: Sciences', 'Chemistry', 11, 12, 'HL'],
  ['DP', 'Group 4: Sciences', 'Physics', 11, 12, 'SL'],
  ['DP', 'Group 4: Sciences', 'Physics', 11, 12, 'HL'],
  ['DP', 'Group 4: Sciences', 'Computer Science', 11, 12, 'SL'],
  ['DP', 'Group 5: Mathematics', 'Mathematics: Analysis and Approaches', 11, 12, 'SL'],
  ['DP', 'Group 5: Mathematics', 'Mathematics: Analysis and Approaches', 11, 12, 'HL'],
  ['DP', 'Group 5: Mathematics', 'Mathematics: Applications and Interpretation', 11, 12, 'SL'],
  ['DP', 'Group 6: The Arts', 'Visual Arts', 11, 12, 'SL'],
  ['DP', 'Group 6: The Arts', 'Theatre', 11, 12, 'SL'],
  // ── DP core ──
  ['DP', 'Core', 'Theory of Knowledge', 11, 12],
];

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    units: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          number: { type: 'INTEGER' },
          title: { type: 'STRING' },
          keyConcept: { type: 'STRING' },
          relatedConcepts: { type: 'ARRAY', items: { type: 'STRING' } },
          globalContext: { type: 'STRING' },
          topics: { type: 'ARRAY', items: { type: 'STRING' } },
          atlSkills: { type: 'ARRAY', items: { type: 'STRING' } },
          assessmentCriteria: { type: 'ARRAY', items: { type: 'STRING' } },
          commandTerms: { type: 'ARRAY', items: { type: 'STRING' } },
        },
        required: ['title'],
      },
    },
  },
  required: ['units'],
};

/** Closes a JSON object that was cut off, keeping whatever complete entries it holds. */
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

async function draftSubject(key, [programme, group, subject, gradeFrom, gradeTo, level]) {
  const label = `IB ${programme} ${subject}${level ? ` ${level}` : ''}`;

  const mypAsk =
    `- keyConcept: the single MYP key concept the unit is built on${NL}` +
    `- relatedConcepts: 2 to 3 subject-specific related concepts${NL}` +
    `- globalContext: which of the six MYP global contexts frames it${NL}` +
    `- assessmentCriteria: which of criteria A to D the unit assesses, named${NL}`;

  const dpAsk =
    `- topics: the syllabus topics and sub-topics this unit covers${NL}` +
    `- assessmentCriteria: the assessment objectives it addresses${NL}`;

  // Not every guide is organised into units, and insisting on them returned nothing at all for
  // the ones that are not: Language Acquisition runs on phases 1-6, and Design on the stages of
  // the design cycle. Ask for whatever the guide is actually built from.
  const prompt =
    `List the units of study in the IB subject guide for ${label} ` +
    `(grades ${gradeFrom}-${gradeTo}).${NL}${NL}` +
    `IB prescribes no textbook, so report the structure as the published subject guide frames ` +
    `it. Where the guide is not organised into units, report whatever it is organised around ` +
    `instead — the phases for Language Acquisition, the stages of the design cycle for Design, ` +
    `the areas of knowledge for Theory of Knowledge — and treat each of those as one entry.${NL}${NL}` +
    `For each unit give:${NL}` +
    `- number: its position in the guide${NL}` +
    `- title: the unit or topic title${NL}` +
    (programme === 'MYP' ? mypAsk : dpAsk) +
    `- atlSkills: 2 to 3 Approaches to Learning skills the unit develops${NL}` +
    `- commandTerms: 4 to 6 command terms assessment for this unit is written with${NL}${NL}` +
    `Keep every field short. Report the guide as it actually is — if you are unsure whether a ` +
    `unit belongs, leave it out rather than inventing one.`;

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

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = await res.json();
  const text = body.candidates?.[0]?.content?.parts?.map(p => p.text).filter(Boolean).join('') || '';

  if (!text.trim()) {
    const finish = body.candidates?.[0]?.finishReason || 'unknown';
    throw new Error(`empty response (finishReason=${finish})`);
  }

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = salvageJson(text);
    if (!parsed) throw new Error(`unparseable response (${text.length} chars)`);
    console.log(`       recovered a truncated response for ${label}`);
  }

  const units = (Array.isArray(parsed.units) ? parsed.units : [])
    .filter(u => String(u.title || '').trim());

  if (units.length === 0) throw new Error('no usable units');

  return {
    programme, gradeFrom, gradeTo, group, subject, level,
    units: units.map((u, i) => ({ ...u, number: u.number ?? i + 1 })),
    verified: false,
    source: 'model-drafted',
  };
}

const args = process.argv.slice(2);
const force = args.includes('--force');
const key = loadKey();

/** Guides already on disk, so a re-run fills gaps instead of re-spending quota. */
function loadExisting() {
  if (!fs.existsSync(OUT)) return [];
  const previous = fs.readFileSync(OUT, 'utf8');
  const marker = previous.indexOf('IB_GUIDES');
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

const guideKey = g => `${g.programme}|${g.subject}|${g.level || ''}`;
const existing = loadExisting();
const have = new Set(existing.map(guideKey));

const targets = SUBJECTS.filter(s =>
  force || !have.has(`${s[0]}|${s[2]}|${s[5] || ''}`));

const skipped = SUBJECTS.length - targets.length;
console.log(
  `${targets.length} guide(s) to draft` +
  (skipped ? `, ${skipped} already on disk (pass --force to redo them)` : '')
);

const guides = [];
const failures = [];

for (const entry of targets) {
  const label = `${entry[0]} ${entry[2]}${entry[5] ? ' ' + entry[5] : ''}`;
  try {
    const guide = await draftSubject(key, entry);
    guides.push(guide);
    console.log(`  ok   ${label.padEnd(46)} ${guide.units.length} units`);
  } catch (err) {
    failures.push(`${label}: ${err.message}`);
    console.log(`  FAIL ${label.padEnd(46)} ${err.message}`);
  }
}

const merged = new Map(existing.map(g => [guideKey(g), g]));
for (const guide of guides) merged.set(guideKey(guide), guide);
const allGuides = Array.from(merged.values()).sort(
  (a, b) => a.programme.localeCompare(b.programme)
    || a.subject.localeCompare(b.subject)
    || (a.level || '').localeCompare(b.level || '')
);

const header = `/**
 * IB curriculum map — subject-guide structure only, no published guide text.
 *
 * DRAFTED BY MODEL, NOT YET VERIFIED.
 * Every guide carries \`verified: false\`. Until someone checks it against the published subject
 * guide, the resolver uses it to steer concepts and vocabulary but never cites it as fact.
 *
 * Regenerate with: node scripts/build-ib-map.mjs
 * Generated: ${new Date().toISOString().slice(0, 10)}
 */

import type { IbSubjectGuide } from './types';

export const IB_GUIDES: IbSubjectGuide[] = ${JSON.stringify(allGuides, null, 2)};
`;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, header);

const unitCount = allGuides.reduce((n, g) => n + g.units.length, 0);
console.log(`${NL}Wrote ${allGuides.length} guides / ${unitCount} units to ${path.relative(ROOT, OUT)}`);
if (failures.length) console.log(`${failures.length} failed:${NL}  ` + failures.join(`${NL}  `));
