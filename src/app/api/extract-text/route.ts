import { NextResponse } from 'next/server';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { errorMessage } from '@/lib/errors';

// Force Node.js runtime (not Edge) — required for Buffer and mammoth
export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    // Reject anonymous callers before spending model quota on them.
    const authedUser = await getRequestUser(req);
    if (!authedUser) return unauthorized();

    const formData = await req.formData();
    const file = formData.get('file') as File;
    const url = formData.get('url') as string;

    if (url) {
      // Scrape URL using built-in fetch (no axios/cheerio needed)
      try {
        const response = await fetch(url, {
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
        });
        if (!response.ok) {
          return NextResponse.json({ text: `[Could not access URL: ${response.status}]` });
        }
        const html = await response.text();
        // Strip scripts, styles, and HTML tags
        const text = html
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
          .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
          .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, ' ')
          .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, ' ')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&nbsp;/g, ' ')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/\s+/g, ' ')
          .trim();
        return NextResponse.json({ text: text.substring(0, 150000) });
      } catch (e: unknown) {
        return NextResponse.json({ text: `[Failed to fetch URL: ${url}]` });
      }
    }

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    let text = '';

    if (file.name.endsWith('.pdf')) {
      try {
        const { extractText, getDocumentProxy } = await import('unpdf');
        const pdf = await getDocumentProxy(new Uint8Array(arrayBuffer));
        const extracted = await extractText(pdf, { mergePages: true });
        // extractText returns a string if mergePages is true, wait, the docs say { totalPages, text }. 
        // Let's handle both just in case:
        text = typeof extracted === 'string' ? extracted : (extracted.text || '');
      } catch (e: unknown) {
        console.error('PDF parse error:', errorMessage(e));
        return NextResponse.json({ error: 'Failed to parse PDF document. It might be scanned or corrupted.' }, { status: 400 });
      }
    } else if (file.name.endsWith('.docx') || file.name.endsWith('.doc')) {
      try {
        const mammoth = await import('mammoth');
        const result = await mammoth.default.extractRawText({ buffer });
        text = result.value;
      } catch (e: unknown) {
        console.error('DOCX parse error:', errorMessage(e));
        return NextResponse.json({ error: 'Failed to parse Word document. Please ensure it is a valid .docx file.' }, { status: 400 });
      }
    } else if (file.name.endsWith('.txt') || file.name.endsWith('.md') || file.name.endsWith('.csv')) {
      text = buffer.toString('utf-8');
    } else {
      return NextResponse.json({ error: 'Unsupported file format. Please upload PDF, DOCX, TXT, MD, or CSV.' }, { status: 400 });
    }

    // Limit text to avoid blowing up context window
    const limitedText = text.replace(/\s+/g, ' ').trim().substring(0, 150000);

    return NextResponse.json({ text: limitedText });

  } catch (error: unknown) {
    console.error('Extraction error:', error);
    return NextResponse.json({ error: 'Failed to extract file content. Please try a different file format.' }, { status: 500 });
  }
}
