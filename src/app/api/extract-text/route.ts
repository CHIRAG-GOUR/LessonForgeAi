import { NextResponse } from 'next/server';
import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';
import * as cheerio from 'cheerio';
import axios from 'axios';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File;
    const url = formData.get('url') as string;

    if (url) {
      // Scrape URL
      const response = await axios.get(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      const $ = cheerio.load(response.data);
      // Remove scripts and styles
      $('script, style, nav, footer, iframe, noscript').remove();
      const text = $('body').text().replace(/\s+/g, ' ').trim();
      return NextResponse.json({ text: text.substring(0, 150000) });
    }

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let text = '';

    if (file.name.endsWith('.pdf')) {
      const parser = new PDFParse({ data: buffer });
      const data = await parser.getText();
      text = data.text;
      await parser.destroy();
    } else if (file.name.endsWith('.docx')) {
      const result = await mammoth.extractRawText({ buffer });
      text = result.value;
    } else if (file.name.endsWith('.txt') || file.name.endsWith('.md') || file.name.endsWith('.csv')) {
      text = buffer.toString('utf-8');
    } else {
      return NextResponse.json({ error: 'Unsupported file format. Please upload PDF, DOCX, TXT, MD, or CSV.' }, { status: 400 });
    }

    // Limit text to avoid blowing up context window (e.g. max ~150k chars)
    const limitedText = text.replace(/\s+/g, ' ').trim().substring(0, 150000);

    return NextResponse.json({ text: limitedText });

  } catch (error: any) {
    console.error('Extraction error:', error);
    return NextResponse.json({ error: error.message || 'Failed to extract text' }, { status: 500 });
  }
}
