import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';

const ROOT = pathToFileURL(process.cwd() + '/src/').href;

// The PPTX exporter imports fetchInlineAssets for remote image URLs, which drags in the whole
// Firebase client chain. Geometry tests use data: URLs, which never reach it.
const STUBS = new Map([['@/lib/export/document', 'lf-stub:export-document']]);

const STUB_SOURCE = new Map([
  ['lf-stub:export-document', 'export async function fetchInlineAssets() { return {}; }'],
]);

function withExt(url) {
  if (/[.](ts|tsx|mjs|js|json)$/.test(url)) return url;
  for (const ext of ['.ts', '.tsx', '/index.ts', '/index.tsx']) {
    if (existsSync(new URL(url + ext))) return url + ext;
  }
  return url;
}

export function resolve(specifier, context, next) {
  if (STUBS.has(specifier)) return { url: STUBS.get(specifier), shortCircuit: true };
  if (specifier.startsWith('@/')) return next(withExt(ROOT + specifier.slice(2)), context);
  if ((specifier.startsWith('./') || specifier.startsWith('../')) && context.parentURL
      && !/[.](ts|tsx|mjs|js|json)$/.test(specifier)) {
    return next(withExt(new URL(specifier, context.parentURL).href), context);
  }
  return next(specifier, context);
}

export function load(url, context, next) {
  if (STUB_SOURCE.has(url)) {
    return { format: 'module', source: STUB_SOURCE.get(url), shortCircuit: true };
  }
  return next(url, context);
}
