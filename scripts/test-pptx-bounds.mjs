// Run with: node scripts/test-pptx-bounds.mjs
//
// Renders a deck through the real exporter and asserts every shape lands inside the slide.
// The previous exporter placed the second row of a four-item Cards slide at y = 99.5% of slide
// height, so the bottom row of text was off the page in every exported deck — invisible from the
// code, obvious from the geometry. This measures the geometry.

import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

const EMU_PER_IN = 914400;
const SLIDE_W = 10;
const SLIDE_H = 5.625;

const item = (i, opts = {}) => ({
  heading: opts.seq ? `Step ${i}: Stage name here` : `Point number ${i} heading`,
  text: 'A sentence of body copy that is about as long as the model actually writes for a card, '
      + 'which is to say long enough to wrap several times inside a narrow column.',
  ...(opts.value ? { value: `${i * 17}%` } : {}),
});

const slide = (layoutComponent, n, opts = {}) => ({
  id: `s${n}`,
  slideNumber: n,
  layoutComponent,
  status: 'completed',
  speakerNotes: 'Notes.',
  design: {},
  content: {
    title: opts.longTitle
      ? 'A Deliberately Long Slide Title That Runs On Well Past What Fits Comfortably'
      : `${layoutComponent} slide`,
    subtitle: opts.subtitle ? 'A supporting subtitle line' : undefined,
    bodyText: 'A lead-in sentence that sets up what the slide is about, in the register the model writes.',
    items: Array.from({ length: opts.items ?? 0 }, (_, i) => item(i + 1, opts)),
    mediaFrame: opts.frame,
    mediaUrl: opts.media
      // 1x1 transparent PNG — enough for the exporter to place a picture box.
      ? 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
      : undefined,
  },
});

const cases = [
  ['Cards, 4 items (the broken case)', slide('Cards', 1, { items: 4 })],
  ['Cards, 6 items', slide('Cards', 2, { items: 6 })],
  ['Cards, 4 items + picture', slide('Cards', 3, { items: 4, media: true })],
  ['Cards, 5 items + long title', slide('Cards', 4, { items: 5, longTitle: true })],
  ['Comparison, 2 items', slide('Comparison', 5, { items: 2 })],
  ['Metrics, 4 figures', slide('Metrics', 6, { items: 4, value: true })],
  ['Timeline, 4 steps', slide('Timeline', 7, { items: 4, seq: true })],
  ['Chart, 6 bars', slide('Chart', 12, { items: 6, value: true })],
  ['Process, 5 steps', slide('Process', 13, { items: 5, seq: true })],
  ['Section divider', slide('Section', 14, { subtitle: true })],
  ['Hand-placed picture', slide('Cards', 15, { items: 3, media: true, frame: { x: 55, y: 12, w: 38, h: 60 } })],
  ['Hero + picture', slide('Hero', 8, { media: true, subtitle: true })],
  ['Hero, no picture', slide('Hero', 9, { subtitle: true })],
  ['Quote + picture', slide('Quote', 10, { media: true, subtitle: true })],
  ['Standard, 6 items + picture', slide('Standard', 11, { items: 6, media: true })],
];

const presentation = {
  id: 'bounds-test',
  title: 'Bounds Test',
  themeId: 'apple-keynote',
  theme: {},
  slides: cases.map(([, s]) => s),
};

// pptxgenjs writes through the filesystem in Node, so run the export from a temp dir.
const dir = mkdtempSync(join(tmpdir(), 'lf-pptx-'));
process.chdir(dir);

const { exportToPptx } = await import('../src/lib/presentation-pro/pptx-generator.ts');
await exportToPptx(presentation, 'apple-keynote');

const file = execSync('ls *.pptx', { cwd: dir, shell: true }).toString().trim().split('\n')[0];
execSync(`unzip -qo "${file}" -d unpacked`, { cwd: dir, shell: true });

let failures = 0;
console.log('');
for (let i = 0; i < cases.length; i++) {
  const [label] = cases[i];
  const xml = readFileSync(join(dir, 'unpacked', 'ppt', 'slides', `slide${i + 1}.xml`), 'utf8');

  const shapes = [];
  // Picture elements put whitespace between off and ext; shapes do not. Requiring them adjacent
  // matched no pictures at all, so every image box went unchecked while the test still passed.
  const re = /<p:(sp|pic)>[\s\S]*?<a:off x="(-?\d+)" y="(-?\d+)"\/>\s*<a:ext cx="(\d+)" cy="(\d+)"\/>([\s\S]*?)<\/p:\1>/g;
  let m;
  while ((m = re.exec(xml))) {
    const [, kind, ox, oy, cx, cy, rest] = m;
    const t = /<a:t>([\s\S]*?)<\/a:t>/.exec(rest);
    shapes.push({
      kind,
      x: +ox / EMU_PER_IN, y: +oy / EMU_PER_IN,
      w: +cx / EMU_PER_IN, h: +cy / EMU_PER_IN,
      label: t ? t[1].slice(0, 30) : '(shape)',
    });
  }

  const outside = shapes.filter(s =>
    s.x < -0.01 || s.y < -0.01 ||
    s.x + s.w > SLIDE_W + 0.01 || s.y + s.h > SLIDE_H + 0.01);
  const zeroHeightText = shapes.filter(s => s.kind === 'sp' && s.h <= 0 && s.label !== '(shape)');
  const pics = shapes.filter(s => s.kind === 'pic').length;

  const ok = outside.length === 0 && zeroHeightText.length === 0;
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label.padEnd(34)} shapes=${String(shapes.length).padStart(2)} pics=${pics}`);
  for (const s of outside) {
    console.log(`        outside: "${s.label}" at y=${s.y.toFixed(2)}..${(s.y + s.h).toFixed(2)}in (slide is ${SLIDE_H}in)`);
  }
  for (const s of zeroHeightText) {
    console.log(`        unbounded text box: "${s.label}" has h=0`);
  }
}

// Every slide that was given a picture must actually carry one.
console.log('');
let missing = 0;
for (let i = 0; i < cases.length; i++) {
  const [label, s] = cases[i];
  if (!s.content.mediaUrl) continue;
  const xml = readFileSync(join(dir, 'unpacked', 'ppt', 'slides', `slide${i + 1}.xml`), 'utf8');
  const has = xml.includes('<p:pic>');
  if (!has) missing++;
  console.log(`${has ? 'PASS' : 'FAIL'}  picture kept: ${label}`);
}

// A hand-placed picture must land where the teacher put it, not where the layout would have.
console.log('');
const placedIndex = cases.findIndex(([label]) => label === 'Hand-placed picture');
if (placedIndex >= 0) {
  const wanted = cases[placedIndex][1].content.mediaFrame;
  const xml = readFileSync(join(dir, 'unpacked', 'ppt', 'slides', `slide${placedIndex + 1}.xml`), 'utf8');
  const m = /<p:pic>[\s\S]*?<a:off x="(-?\d+)" y="(-?\d+)"\/>\s*<a:ext cx="(\d+)" cy="(\d+)"\/>/.exec(xml);
  if (!m) {
    console.log('FAIL  hand-placed picture: no picture in the exported slide');
    failures++;
  } else {
    const got = {
      x: (+m[1] / EMU_PER_IN / SLIDE_W) * 100,
      y: (+m[2] / EMU_PER_IN / SLIDE_H) * 100,
      w: (+m[3] / EMU_PER_IN / SLIDE_W) * 100,
      h: (+m[4] / EMU_PER_IN / SLIDE_H) * 100,
    };
    const near = (a, b) => Math.abs(a - b) < 0.5;
    const ok = near(got.x, wanted.x) && near(got.y, wanted.y) && near(got.w, wanted.w) && near(got.h, wanted.h);
    if (!ok) failures++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  hand-placed picture exports at the position it was given`);
    console.log(`        asked  x=${wanted.x} y=${wanted.y} w=${wanted.w} h=${wanted.h}`);
    console.log(`        got    x=${got.x.toFixed(1)} y=${got.y.toFixed(1)} w=${got.w.toFixed(1)} h=${got.h.toFixed(1)}`);
  }
}

console.log('');
console.log(failures === 0 && missing === 0
  ? `All ${cases.length} slides fit inside the slide, and every picture survived.`
  : `${failures} slide(s) with out-of-bounds or unbounded shapes, ${missing} dropped picture(s).`);
process.exit(failures === 0 && missing === 0 ? 0 : 1);
