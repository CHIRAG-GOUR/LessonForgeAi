/**
 * Incremental JSON parsing for the live generation preview.
 *
 * The model streams one large JSON document token by token, so at any moment the accumulated
 * text is a *prefix* of valid JSON — open strings, half-written keys, unclosed arrays. The
 * previous repair appended a single `}`, which parses only in the rare case where the cut
 * landed exactly one level deep on an object boundary. In practice it failed on nearly every
 * tick, so the preview never updated and the whole document appeared in one jump at the end.
 *
 * This closes a prefix properly: dangling escapes are dropped, an open *value* string is closed
 * (keeping its partial text, which is what makes text appear to type itself on screen), an open
 * *key* string is discarded along with its comma, incomplete literals are removed, and every
 * open container is closed in order.
 */

/** How many times to retry by discarding the last element when a repair still will not parse. */
const MAX_BACKOFF = 6;

/** A literal backslash, spelled this way so the escape survives every editing round-trip. */
const BACKSLASH = String.fromCharCode(92);

interface ScanState {
  stack: string[];
  inString: boolean;
  escaped: boolean;
  stringStart: number;
}

function scan(s: string): ScanState {
  const stack: string[] = [];
  let inString = false;
  let escaped = false;
  let stringStart = -1;

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === BACKSLASH) escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      stringStart = i;
    } else if (ch === '{' || ch === '[') {
      stack.push(ch);
    } else if (ch === '}' || ch === ']') {
      stack.pop();
    }
  }

  return { stack, inString, escaped, stringStart };
}

/** Index of the opening quote of the JSON string token ending at `end` (exclusive). */
function findStringStart(s: string, end: number): number {
  for (let i = end - 2; i >= 0; i--) {
    if (s[i] !== '"') continue;
    // Count the run of backslashes before this quote — an even run means it is not escaped.
    let backslashes = 0;
    for (let j = i - 1; j >= 0 && s[j] === BACKSLASH; j--) backslashes++;
    if (backslashes % 2 === 0) return i;
  }
  return -1;
}

/**
 * Removes tokens from the end of a JSON prefix until it ends on a boundary that can be closed:
 * a trailing comma, a key with no value, or a half-written literal.
 */
function trimToCloseableTail(input: string, stack: string[]): string {
  let s = input.replace(/\s+$/, '');

  for (let guard = 0; guard < 200; guard++) {
    if (!s) return s;
    const last = s[s.length - 1];

    // `{"a":1,` → the trailing comma has no element after it.
    if (last === ',') {
      s = s.slice(0, -1).replace(/\s+$/, '');
      continue;
    }

    // `{"a":` → the key has no value yet, so the whole pair goes.
    if (last === ':') {
      const withoutColon = s.slice(0, -1).replace(/\s+$/, '');
      const keyStart = findStringStart(withoutColon, withoutColon.length);
      s = (keyStart >= 0 ? withoutColon.slice(0, keyStart) : withoutColon).replace(/\s+$/, '');
      continue;
    }

    // `{"a":1,"ti"` — a closed string sitting where a key belongs, with no colon after it.
    if (last === '"' && stack[stack.length - 1] === '{') {
      const keyStart = findStringStart(s, s.length);
      if (keyStart >= 0) {
        const before = s.slice(0, keyStart).replace(/\s+$/, '');
        const prev = before[before.length - 1];
        if (prev === '{' || prev === ',') {
          s = before;
          continue;
        }
      }
    }

    // `{"a":tru` / `{"a":-` / `{"a":1.` — a literal or number that was cut mid-token.
    const literal = s.match(/[A-Za-z]+$/);
    if (literal && !/^(true|false|null)$/.test(literal[0])) {
      const before = s.slice(0, s.length - literal[0].length).replace(/\s+$/, '');
      // Only strip it when it really is a bare literal, not the tail of a quoted string.
      if (before.endsWith(':') || before.endsWith(',') || before.endsWith('[')) {
        s = before;
        continue;
      }
    }
    const number = s.match(/-?\d*\.?\d*(?:[eE][-+]?\d*)?$/);
    if (number && number[0] && /[-.eE+]$/.test(number[0])) {
      s = s.slice(0, s.length - number[0].length).replace(/\s+$/, '');
      continue;
    }

    return s;
  }

  return s;
}

/** Closes an open JSON prefix so it parses, or returns null when nothing usable is left. */
export function repairPartialJson(raw: string, attempt = 0): string | null {
  if (attempt > MAX_BACKOFF) return null;

  let s = raw.replace(/^\s*```(?:json)?/i, '').replace(/```\s*$/, '').trimEnd();
  const start = s.search(/[{[]/);
  if (start === -1) return null;
  s = s.slice(start);

  const { stack, inString, escaped, stringStart } = scan(s);

  // A trailing backslash is the first half of an escape sequence that has not arrived.
  if (escaped) s = s.slice(0, -1);

  if (inString) {
    const before = s.slice(0, stringStart).replace(/\s+$/, '');
    const prev = before[before.length - 1];
    const insideObject = stack[stack.length - 1] === '{';
    // A half-written *key* cannot be salvaged; a half-written *value* keeps its partial text,
    // which is what makes prose appear to type itself into the preview.
    if (insideObject && (prev === '{' || prev === ',')) {
      s = before;
    } else {
      s += '"';
    }
  }

  s = trimToCloseableTail(s, stack);
  if (!s) return null;

  let closed = s;
  for (let i = stack.length - 1; i >= 0; i--) closed += stack[i] === '{' ? '}' : ']';

  try {
    JSON.parse(closed);
    return closed;
  } catch {
    // Drop the last element and try again — a value can be malformed in ways the tail scan
    // above does not model (a lone surrogate, say), and the next chunk usually fixes it anyway.
    const lastComma = s.lastIndexOf(',');
    if (lastComma <= 0) return null;
    return repairPartialJson(s.slice(0, lastComma), attempt + 1);
  }
}

/**
 * Parses a possibly-incomplete JSON document.
 * Returns null when the prefix is too short to yield anything renderable.
 */
/**
 * Normalises numbers that `JSON.parse` turns into `Infinity`.
 *
 * A number the model ran away with — a digit run long enough that the literal exceeds the
 * double range — parses to a non-finite value, and the renderers then print "Infinity marks" on
 * an exam paper or feed `NaN` into an SVG coordinate. The parser boundary is the one place this
 * can be caught for every consumer at once.
 */
function finiteNumbers(_key: string, value: unknown): unknown {
  return typeof value === 'number' && !Number.isFinite(value) ? 0 : value;
}

export function parsePartialJson(raw: string): Record<string, unknown> | null {
  if (!raw || !raw.trim()) return null;

  try {
    const direct = JSON.parse(raw, finiteNumbers);
    return direct && typeof direct === 'object' ? (direct as Record<string, unknown>) : null;
  } catch {
    // Fall through to the repair path.
  }

  const repaired = repairPartialJson(raw);
  if (!repaired) return null;
  try {
    const parsed = JSON.parse(repaired, finiteNumbers);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/**
 * Names the top-level fields that have finished streaming, in document order.
 * The tool page uses this to drive the "which section is being written now" indicator.
 */
export function completedTopLevelKeys(raw: string): string[] {
  const parsed = parsePartialJson(raw);
  if (!parsed) return [];
  return Object.keys(parsed);
}
