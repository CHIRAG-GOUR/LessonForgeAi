/**
 * Locates every place in a generated document that needs an illustration.
 *
 * Both the schema form (`{ imagePrompt, imageUrl }` objects) and the in-text form
 * (`![alt](...)` / `[Image of ...]` inside a string) are supported. This runs on the server so
 * the prompts come from the model's own output rather than from whatever a client sends.
 */

export interface ImageTarget {
  path: (string | number)[];
  prompt: string;
  title: string;
  /** True when the image belongs inside a string rather than on an object field. */
  inText?: boolean;
}

const PLACEHOLDER_URLS = ['', 'failed'];

function needsImage(url: unknown): boolean {
  if (typeof url !== 'string') return true;
  return PLACEHOLDER_URLS.includes(url) || url.includes('pollinations.ai');
}

export function findImageTargets(node: unknown, path: (string | number)[] = [], depth = 0): ImageTarget[] {
  if (!node || depth > 10) return [];
  const targets: ImageTarget[] = [];

  if (typeof node === 'string') {
    const markdown = /!\[([^\]]+)\](?:\(([^)]*)\))?/g;
    let match: RegExpExecArray | null;
    while ((match = markdown.exec(node)) !== null) {
      const url = match[2] || '';
      if (!url || url.includes('pollinations.ai')) {
        targets.push({ path, prompt: match[1], title: match[1], inText: true });
      }
    }
    const imageOf = /\[Image of ([^\]]+)\]/gi;
    let alt: RegExpExecArray | null;
    while ((alt = imageOf.exec(node)) !== null) {
      targets.push({ path, prompt: alt[1], title: alt[1], inText: true });
    }
    return targets;
  }

  if (Array.isArray(node)) {
    node.forEach((item, i) => targets.push(...findImageTargets(item, [...path, i], depth + 1)));
    return targets;
  }

  if (typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    if (typeof obj.imagePrompt === 'string' && obj.imagePrompt.trim() && needsImage(obj.imageUrl)) {
      targets.push({
        path,
        prompt: obj.imagePrompt,
        title: String(obj.diagramTitle || obj.title || 'Educational Visual Diagram')
      });
    }
    for (const [key, value] of Object.entries(obj)) {
      if (key === 'imagePrompt' || key === 'imageUrl' || key === 'isGenerating') continue;
      targets.push(...findImageTargets(value, [...path, key], depth + 1));
    }
  }

  return targets;
}

/** Collects image URLs already present so a document never shows the same picture twice. */
export function collectExistingUrls(node: unknown, depth = 0): string[] {
  if (!node || depth > 10) return [];
  if (typeof node === 'string') {
    return Array.from(node.matchAll(/!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/g), m => m[1]).filter(Boolean);
  }
  if (Array.isArray(node)) return node.flatMap(item => collectExistingUrls(item, depth + 1));
  if (typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    const urls: string[] = [];
    if (typeof obj.imageUrl === 'string' && !needsImage(obj.imageUrl)) urls.push(obj.imageUrl);
    for (const value of Object.values(obj)) urls.push(...collectExistingUrls(value, depth + 1));
    return urls;
  }
  return [];
}
