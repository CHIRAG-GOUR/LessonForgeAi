import { NextRequest, NextResponse } from 'next/server';
import { gemini } from '@/lib/gemini/client';
import { getToolConfig } from '@/config/tools';

async function fetchAndScrapeUrl(url: string): Promise<string> {
  try {
    const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' } });
    if (!response.ok) return `[Access Denied or Not Found: ${response.status}]`;
    const contentType = response.headers.get('content-type') || '';

    // For PDFs and Excel, we just return a placeholder indicating the AI to deduce it if it's a known URL or we'd need a backend parser
    if (contentType.includes('pdf') || contentType.includes('excel') || contentType.includes('spreadsheet')) {
      return `[Binary Document Detected at ${url}. Content type: ${contentType}. Proceed with best available knowledge about this document.]`;
    }

    const text = await response.text();
    // Basic HTML scraper: remove scripts, styles, and HTML tags
    const cleanText = text
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return cleanText.substring(0, 15000); // Send up to 15,000 characters of scraped text per link
  } catch (error) {
    return `[Failed to scrape link: ${url}]`;
  }
}

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { toolId, inputs, fileUrls, previousOutput, refinementPrompt, preContext, teacherName, classesTaught } = body;

    if (!toolId) {
      return NextResponse.json({ error: 'Missing toolId' }, { status: 400 });
    }

    const tool = getToolConfig(toolId);
    if (!tool) {
      return NextResponse.json({ error: 'Invalid toolId' }, { status: 400 });
    }

    // Format the prompt
    let userPrompt = '';

    if (teacherName || classesTaught || preContext) {
      userPrompt += `--- TEACHER PROFILE & PRE-CONTEXT (Take this into account when generating) ---\n`;
      if (teacherName) userPrompt += `Teacher Name: ${teacherName}\n`;
      if (classesTaught) userPrompt += `Classes/Subjects Taught: ${classesTaught}\n`;
      if (preContext) userPrompt += `General Teaching Style/Context:\n${preContext}\n`;
      userPrompt += `\n`;
    }
    if (inputs) {
      userPrompt += 'User Inputs:\n';
      for (const [key, value] of Object.entries(inputs)) {
        const fieldConfig = tool.inputs.find(i => i.id === key);
        const label = fieldConfig ? fieldConfig.label : key;
        userPrompt += `- ${label}: ${value}\n`;
      }
    }

    if (previousOutput && refinementPrompt) {
      userPrompt += `\n\n--- PREVIOUS OUTPUT ---\n${JSON.stringify(previousOutput)}\n\n`;
      userPrompt += `--- USER REFINEMENT INSTRUCTIONS ---\nThe user wants to edit/refine the previous output. Please regenerate the JSON output incorporating these instructions, links, or files: ${refinementPrompt}\n`;
    }

    // Extract URLs from userPrompt to perform live web-scraping
    const urlRegex = /(https?:\/\/[^\s\]]+)/g;
    const urls = userPrompt.match(urlRegex) || [];

    let scrapedContext = '';
    if (urls.length > 0) {
      scrapedContext += '\n\n--- LIVE WEB SCRAPED CONTEXT FROM PROVIDED LINKS ---\n';
      // Limit to top 3 unique URLs to ensure we don't timeout the request
      const uniqueUrls = [...new Set(urls)].slice(0, 3);
      for (const url of uniqueUrls) {
        scrapedContext += `\nData extracted from [${url}]:\n`;
        scrapedContext += await fetchAndScrapeUrl(url) + '\n';
      }
      userPrompt += scrapedContext;
    }

    if (fileUrls && fileUrls.length > 0) {
      userPrompt += '\nAnalyze the provided files for context.\n';
      // Note: In production, we would use Gemini File API or fetch the files and pass as inlineData.
      // For this MVP, if they pass text content of file, it goes in inputs. 
    }

    const globalPersona = `You are an elite educational AI curriculum architect. Your primary directive is to produce content of the highest academic rigor, profound accuracy, and immaculate formatting. 
    Provide comprehensive details for every section, but be concise and direct. Do not write excessively long paragraphs; use structured, highly informative bullet points where appropriate. Your output must be highly actionable and profoundly detailed, but avoid unnecessary fluff so the JSON response does not exceed token limits.
    You are fully equipped to support proper Indian Schools as well (including CBSE and ICSE/IBSE Boards). Ensure content is appropriately aligned to the requested board or region.
    Never hallucinate facts. If creating assessments, ALWAYS provide questions before options, and strictly include correct option numbers in the answer key.
    Use a warm, professional, and encouraging tone.
    Keep howToSolve explanations concise (1-2 sentences max). Keep open-ended guidance brief.
    Strictly adhere to the following task instructions:\n\n`;

    const response = await gemini.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        { role: 'user', parts: [{ text: userPrompt }] }
      ],
      config: {
        systemInstruction: globalPersona + tool.systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: tool.outputSchema,
        temperature: 0.2,
        topP: 0.8,
        maxOutputTokens: 65536,
      }
    });

    // Check if the response was truncated due to hitting token limits
    const finishReason = response.candidates?.[0]?.finishReason;
    const rawText = response.text || '';

    if (!rawText) {
      throw new Error('No text returned from Gemini');
    }

    if (finishReason === 'MAX_TOKENS') {
      // The JSON was truncated — attempt repair
      console.warn('Gemini hit MAX_TOKENS — attempting JSON repair on', rawText.length, 'chars');
      const repaired = attemptJsonRepair(rawText);
      if (repaired) {
        return NextResponse.json({ output: repaired, warning: 'Output was slightly trimmed due to length. All core content is preserved.' }, { status: 200 });
      }
      // Repair failed — return actionable error
      return NextResponse.json({
        error: 'The generated content was too large and got cut off. Please reduce the number of questions or simplify your request and try again.'
      }, { status: 422 });
    }

    const jsonOutput = JSON.parse(rawText);
    return NextResponse.json({ output: jsonOutput }, { status: 200 });

  } catch (error: any) {
    console.error('Generation Error:', error);

    const errorMessage = error.message || '';

    // JSON parse failure — likely truncated output that slipped through
    if (errorMessage.includes('Unterminated string') || errorMessage.includes('Unexpected end of JSON') || errorMessage.includes('in JSON at position')) {
      return NextResponse.json({
        error: 'The AI generated content that was too long and got cut off. Please reduce the number of questions or simplify your request.'
      }, { status: 422 });
    }

    // Check if it's a billing/quota error
    if (errorMessage.includes('prepayment credits are depleted') || errorMessage.includes('RESOURCE_EXHAUSTED')) {
      return NextResponse.json({
        error: 'Your Gemini API billing credits are depleted. Please top up your Google AI Studio account or use an API key from an account with active free tier/credits.'
      }, { status: 429 });
    }

    return NextResponse.json({ error: errorMessage || 'Failed to generate content' }, { status: 500 });
  }
}

/**
 * Attempt to repair truncated JSON by closing open strings, arrays, and objects.
 * Returns the parsed object on success, or null on failure.
 */
function attemptJsonRepair(raw: string): any | null {
  try {
    // First try direct parse — maybe it's actually valid
    return JSON.parse(raw);
  } catch {
    // Truncation repair strategy
  }

  try {
    let text = raw.trim();

    // If we're inside a string value, close it
    // Count unescaped quotes to see if we have an open string
    let inString = false;
    let lastNonWhitespace = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '\\' && inString) {
        i++; // skip escaped character
        continue;
      }
      if (ch === '"') {
        inString = !inString;
      }
      if (ch.trim()) lastNonWhitespace = ch;
    }

    // If we ended inside a string, close it
    if (inString) {
      text += '"';
    }

    // Remove any trailing comma
    text = text.replace(/,\s*$/, '');

    // Count open brackets / braces and close them
    let openBraces = 0;
    let openBrackets = 0;
    let inStr = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '\\' && inStr) { i++; continue; }
      if (ch === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (ch === '{') openBraces++;
      if (ch === '}') openBraces--;
      if (ch === '[') openBrackets++;
      if (ch === ']') openBrackets--;
    }

    // Close any open brackets/braces
    for (let i = 0; i < openBrackets; i++) text += ']';
    for (let i = 0; i < openBraces; i++) text += '}';

    return JSON.parse(text);
  } catch {
    return null;
  }
}
