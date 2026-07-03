import { NextResponse } from 'next/server';

// Force Node.js runtime (not Edge) — required for Buffer and mammoth
export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: Request) {
  try {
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
      } catch (e: any) {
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
      // Dynamic import to avoid crashing route if native deps are missing
      try {
        const pdfParse = await import('pdf-parse');
        const PDFParseClass = pdfParse.PDFParse;
        const parser = new PDFParseClass({ data: buffer });
        const data = await parser.getText();
        text = data.text;
        await parser.destroy();
      } catch (e: any) {
        console.error('PDF parse fallback:', e.message);
        // If pdf-parse fails (e.g. no canvas on Vercel), return a helpful message
        text = '[PDF text extraction is temporarily unavailable. Please paste the text directly or use a DOCX file.]';
      }
    } else if (file.name.endsWith('.docx') || file.name.endsWith('.doc')) {
      try {
        const mammoth = await import('mammoth');
        const result = await mammoth.default.extractRawText({ buffer });
        text = result.value;
      } catch (e: any) {
        console.error('DOCX parse error:', e.message);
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

  } catch (error: any) {
    console.error('Extraction error:', error);
    return NextResponse.json({ error: 'Failed to extract file content. Please try a different file format.' }, { status: 500 });
  }
}
