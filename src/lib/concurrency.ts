/**
 * Bounded parallelism for client-side fan-out.
 *
 * Two opposite faults existed side by side. The Presentation Builder fired one image request per
 * slide with no `await` and no limit, so a twenty-slide deck opened twenty simultaneous
 * generations and tripped the rate limiter. The Presentation Generator did the reverse — a plain
 * `await` in a loop — so ten slides meant ten sequential waits of roughly twenty seconds each.
 *
 * Neither is fixed by adding API keys: Gemini quota is enforced per project, so more keys on one
 * project share one pool. What actually helps is running a sensible number at once and backing
 * off when the service says to.
 */

/** Runs at most `limit` tasks at a time, preserving each caller's own result and errors. */
export function createLimiter(limit: number) {
  let active = 0;
  const queue: (() => void)[] = [];

  const next = () => {
    if (active >= limit) return;
    const run = queue.shift();
    if (!run) return;
    active++;
    run();
  };

  return function schedule<T>(task: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      queue.push(() => {
        task()
          .then(resolve, reject)
          .finally(() => {
            active--;
            next();
          });
      });
      next();
    });
  };
}

export interface RetryOptions {
  attempts?: number;
  /** Base delay in ms; doubles each attempt. */
  baseDelay?: number;
  label?: string;
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** Thrown for a response the caller should retry rather than treat as a failure. */
export class RetryableHttpError extends Error {
  readonly status: number;
  readonly retryAfterMs?: number;

  constructor(status: number, message: string, retryAfterMs?: number) {
    super(message);
    this.name = 'RetryableHttpError';
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
}

/**
 * Classifies a response, so a rate-limited call is retried and a genuine failure is not.
 *
 * A 429 on a paid tier is a burst signal, not a wall — the request usually succeeds moments
 * later. Treating it as a hard failure is what turns a busy minute into a slide with no picture.
 */
export function assertRetryable(response: Response): void {
  if (response.ok) return;
  const retryAfter = Number(response.headers.get('retry-after'));
  if (response.status === 429 || response.status >= 500) {
    throw new RetryableHttpError(
      response.status,
      `Service returned ${response.status}`,
      Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : undefined
    );
  }
}

/**
 * Retries a task while it keeps failing in a way that is worth retrying.
 *
 * Jitter matters here: several slides that were rate-limited together would otherwise all retry
 * on the same schedule and rate-limit each other again.
 */
export async function withRetry<T>(task: () => Promise<T>, options: RetryOptions = {}): Promise<T> {
  const attempts = options.attempts ?? 3;
  const baseDelay = options.baseDelay ?? 900;

  let lastError: unknown;
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      return await task();
    } catch (error) {
      lastError = error;
      const retryable = error instanceof RetryableHttpError;
      if (!retryable || attempt === attempts - 1) break;

      const advised = (error as RetryableHttpError).retryAfterMs;
      const backoff = advised ?? baseDelay * Math.pow(2, attempt);
      const jitter = Math.random() * 400;
      if (options.label) {
        console.warn(`${options.label}: ${(error as Error).message}, retrying in ${Math.round(backoff + jitter)}ms`);
      }
      await sleep(backoff + jitter);
    }
  }
  throw lastError;
}

/**
 * How many image generations to run at once.
 *
 * Each takes roughly four seconds of mostly waiting, so this is about the service's burst
 * ceiling rather than the browser's capacity. Four keeps a ten-slide deck under a minute without
 * arriving as a single spike.
 */
export const IMAGE_CONCURRENCY = 4;

/** Shared across every client-side image caller, so separate features cannot each open four. */
export const imageLimiter = createLimiter(IMAGE_CONCURRENCY);
