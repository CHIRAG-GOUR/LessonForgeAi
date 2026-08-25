import { NextRequest } from 'next/server';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { encodeEvent } from '@/lib/streaming/protocol';
import { findImageTargets, collectExistingUrls, type ImageTarget } from '@/lib/images/document-targets';
import { generateEducationalImage } from '@/lib/images/generate';

export const runtime = 'nodejs';
export const maxDuration = 300;

// Each diagram is ~3.5s of mostly-waiting, so the limit is about the image API's rate ceiling
// rather than this server's capacity. Three workers left a twelve-diagram lesson plan running
// four sequential waves; six halves that without tripping rate limits in practice.
const MAX_CONCURRENT = Number(process.env.IMAGE_CONCURRENCY) || 6;
const MAX_IMAGES_PER_DOCUMENT = 30;
const ART_STYLE =
  'clear educational textbook illustration, labeled scientific infographic, clean white background';

/**
 * Illustrates a generated document server-side.
 *
 * The browser used to walk the document and call the image endpoint once per diagram, which put
 * prompt selection, deduplication and rate limiting in the client's hands. Here the server reads
 * the prompts out of the document itself and streams each finished image back as its own event,
 * so images still appear progressively without the client driving the process.
 */
export async function POST(req: NextRequest) {
  const authedUser = await getRequestUser(req);
  if (!authedUser) return unauthorized();

  let document: unknown;
  try {
    ({ document } = await req.json());
  } catch {
    return new Response(JSON.stringify({ error: 'Malformed request body' }), { status: 400 });
  }

  if (!document || typeof document !== 'object') {
    return new Response(JSON.stringify({ error: 'Missing document' }), { status: 400 });
  }

  // Deduplicate by path+prompt so one diagram is never generated twice in a single pass.
  const seen = new Set<string>();
  const targets: ImageTarget[] = findImageTargets(document)
    .filter(target => {
      const key = `${target.path.join('.')}|${target.prompt}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_IMAGES_PER_DOCUMENT);

  const usedUrls = new Set<string>(collectExistingUrls(document));
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (chunk: string) => {
        try { controller.enqueue(encoder.encode(chunk)); } catch { /* client disconnected */ }
      };

      send(encodeEvent({ t: 'hb' }));
      // Tell the client how many diagrams to expect before the first one lands, so its progress
      // readout counts towards a known total instead of guessing.
      send(encodeEvent({ t: 'imgplan', total: targets.length }));
      const heartbeat = setInterval(() => send(encodeEvent({ t: 'hb' })), 5000);

      // Vault indexing runs after each image has been handed to the client. Collecting the
      // promises keeps the serverless invocation alive until they land — the reader never waits
      // on them, but they must not be cut off when the last image is sent.
      const indexing: Promise<unknown>[] = [];
      const queue = [...targets];
      const worker = async () => {
        for (let target = queue.shift(); target; target = queue.shift()) {
          try {
            const result = await generateEducationalImage({
              prompt: target.prompt,
              artStyle: ART_STYLE,
              excludeUrls: Array.from(usedUrls),
              userEmail: authedUser.email
            });
            usedUrls.add(result.imageUrl);
            if (result.indexing) indexing.push(result.indexing.catch(() => {}));
            send(encodeEvent({
              t: 'img',
              path: target.path,
              url: result.imageUrl,
              prompt: target.prompt,
              cached: result.cached
            }));
          } catch (err) {
            console.error('Document image failed:', target.path, err);
            send(encodeEvent({ t: 'imgfail', path: target.path, prompt: target.prompt }));
          }
        }
      };

      try {
        await Promise.all(
          Array.from({ length: Math.min(MAX_CONCURRENT, queue.length) }, () => worker())
        );
        clearInterval(heartbeat);
        send(encodeEvent({ t: 'end' }));
        await Promise.allSettled(indexing);
      } catch (error) {
        clearInterval(heartbeat);
        const message = error instanceof Error ? error.message : 'Image generation failed';
        send(encodeEvent({ t: 'err', m: message }));
      } finally {
        clearInterval(heartbeat);
        controller.close();
      }
    }
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Content-Type-Options': 'nosniff'
    }
  });
}
