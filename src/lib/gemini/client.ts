import { GoogleGenAI } from '@google/genai';

// The client is created lazily on first use rather than at module scope.
// Next 16 can inline `process.env` reads that happen during the build, which would bake the
// build-time placeholder into the bundle; resolving the key inside a request guarantees the
// real GEMINI_API_KEY from the deployment environment is used.
let client: GoogleGenAI | null = null;

export function getGemini(): GoogleGenAI {
  if (!client) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error(
        'GEMINI_API_KEY is not configured. Set it in the deployment environment before generating content.'
      );
    }
    client = new GoogleGenAI({ apiKey });
  }
  return client;
}

// Backwards-compatible proxy so existing `gemini.models.*` call sites keep working while
// still deferring key resolution to request time.
export const gemini = new Proxy({} as GoogleGenAI, {
  get(_target, prop) {
    const instance = getGemini();
    // Read with the real instance as receiver so getters and private fields resolve against
    // it rather than against the proxy, and bind methods for the same reason.
    const value = Reflect.get(instance, prop, instance);
    return typeof value === 'function' ? value.bind(instance) : value;
  }
});
