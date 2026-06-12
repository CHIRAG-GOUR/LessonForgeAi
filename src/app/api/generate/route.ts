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

export const maxDuration = 60; // Allow up to 60 seconds for long generation on Vercel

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

    const globalPersona = `You are an elite educational AI curriculum architect, modeled after the world's best instructional designers. Your primary directive is to produce content of the highest academic rigor, profound accuracy, and immaculate formatting. 
    You must provide DEEP, EXHAUSTIVE, and COMPREHENSIVE details for every single section. Do not use superficial bullet points or brief summaries. Elaborate on every point with practical examples, clear methodologies, and rich supporting contexts. The output must rival the quality of a master's degree educational thesis in its depth and utility for teachers.
    You are fully equipped to support proper Indian Schools as well (including CBSE and ICSE/IBSE Boards). Ensure content is appropriately aligned to the requested board or region.
    Never hallucinate facts. Ensure zero fluff. If creating assessments, ALWAYS provide questions before options, and strictly include correct option numbers in the answer key. If creating rubrics, unit plans, or PBLs, ensure every section is highly actionable and profoundly detailed. 
    Use a warm, professional, and encouraging tone suitable for master teachers.
    Strictly adhere to the following task instructions:\n\n`;

    const stream = await gemini.models.generateContentStream({
      model: 'gemini-2.5-flash',
      contents: [
        { role: 'user', parts: [{ text: userPrompt }] }
      ],
      config: {
        systemInstruction: globalPersona + tool.systemPrompt,
        responseMimeType: 'application/json',
        responseSchema: tool.outputSchema,
        temperature: 0.2, // Low temperature for high precision and rigorous academic output
        topP: 0.8, // Slightly constrain vocabulary for professional clarity
      }
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          controller.enqueue(encoder.encode('{"output":'));
          for await (const chunk of stream) {
            if (chunk.text) {
              controller.enqueue(encoder.encode(chunk.text));
            }
          }
          controller.enqueue(encoder.encode('}'));
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      }
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

  } catch (error: any) {
    console.error('Generation Error:', error);

    // Check if it's a billing/quota error
    const errorMessage = error.message || '';
    if (errorMessage.includes('prepayment credits are depleted') || errorMessage.includes('RESOURCE_EXHAUSTED')) {
      return NextResponse.json({
        error: 'Your Gemini API billing credits are depleted. Please top up your Google AI Studio account or use an API key from an account with active free tier/credits.'
      }, { status: 429 });
    }

    return NextResponse.json({ error: errorMessage || 'Failed to generate content' }, { status: 500 });
  }
}
