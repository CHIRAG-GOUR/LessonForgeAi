/**
 * Newline-delimited event framing for the generation endpoints.
 *
 * The previous wire format wrote the model's raw JSON straight onto the stream, which meant a
 * keepalive byte could only be sent *before* the first chunk — any whitespace injected later
 * would land inside the JSON and corrupt it. That left a 65k-token generation with no keepalive
 * for almost its entire duration.
 *
 * Framing each event as one line of JSON separates transport from payload: heartbeats can be
 * sent at any moment, and the server can report truncation explicitly instead of leaving the
 * client to infer it from a parse failure.
 */

const NEWLINE = String.fromCharCode(10);

export type StreamEvent =
  | { t: 'hb' }                                   // heartbeat — ignore
  | { t: 'c'; d: string }                         // content chunk
  | { t: 'imgplan'; total: number }               // how many diagrams this pass will produce
  | { t: 'img'; path: (string | number)[]; url: string; prompt: string; cached?: boolean }
  | { t: 'imgfail'; path: (string | number)[]; prompt: string }
  | { t: 'end'; truncated?: boolean }             // generation finished
  | { t: 'err'; m: string };                      // fatal error

export function encodeEvent(event: StreamEvent): string {
  return JSON.stringify(event) + '\n';
}

export interface ConsumedStream {
  text: string;
  truncated: boolean;
  error?: string;
}

/**
 * Reads a framed response body to completion.
 * `onProgress` receives the accumulated text so callers can render a live preview.
 */
export async function consumeEventStream(
  body: ReadableStream<Uint8Array>,
  onProgress?: (accumulated: string) => void
): Promise<ConsumedStream> {
  const reader = body.getReader();
  const decoder = new TextDecoder();

  let buffer = '';
  let text = '';
  let truncated = false;
  let error: string | undefined;

  const handleLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let event: StreamEvent;
    try {
      event = JSON.parse(trimmed) as StreamEvent;
    } catch {
      return; // ignore anything that is not a well-formed frame
    }
    if (event.t === 'c') {
      text += event.d;
    } else if (event.t === 'end') {
      truncated = !!event.truncated;
    } else if (event.t === 'err') {
      error = event.m;
    }
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    let newlineIndex = buffer.indexOf('\n');
    let sawContent = false;
    while (newlineIndex !== -1) {
      const line = buffer.slice(0, newlineIndex);
      buffer = buffer.slice(newlineIndex + 1);
      const before = text.length;
      handleLine(line);
      if (text.length !== before) sawContent = true;
      newlineIndex = buffer.indexOf('\n');
    }

    if (sawContent) onProgress?.(text);
  }

  // A final frame with no trailing newline.
  if (buffer.trim()) handleLine(buffer);

  return { text, truncated, error };
}

/**
 * Reads a framed image stream, invoking `onEvent` for each finished (or failed) image so the
 * document can fill in progressively.
 */
export async function consumeImageStream(
  body: ReadableStream<Uint8Array>,
  onEvent: (event: StreamEvent) => void
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const handleLine = (line: string) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      onEvent(JSON.parse(trimmed) as StreamEvent);
    } catch {
      // ignore malformed frames
    }
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let i = buffer.indexOf(NEWLINE);
    while (i !== -1) {
      handleLine(buffer.slice(0, i));
      buffer = buffer.slice(i + 1);
      i = buffer.indexOf(NEWLINE);
    }
  }
  if (buffer.trim()) handleLine(buffer);
}
