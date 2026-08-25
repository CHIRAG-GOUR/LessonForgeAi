import { NextRequest, NextResponse } from 'next/server';
import { gemini } from '@/lib/gemini/client';
import { MODELS } from '@/lib/gemini/models';
import { getRequestUser, unauthorized } from '@/lib/auth/verify-token';
import { errorMessage } from '@/lib/errors';

export async function POST(req: NextRequest) {
  try {
    // Reject anonymous callers before spending model quota on them.
    const authedUser = await getRequestUser(req);
    if (!authedUser) return unauthorized();

    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'Messages are required' }, { status: 400 });
    }

    // Format messages for @google/genai
    // The history needs to be mapped to the expected format if using chat session,
    // or we can just send the conversation as a single prompt for simplicity if it's stateless.
    
    // Better to use structured conversation if possible, or just build a prompt string
    let promptString = "You are the LessonForge Support Assistant, a helpful AI bot that helps users understand how to use the LessonForge platform. LessonForge is a tool for teachers to generate lesson plans, presentations, rubrics, and unit plans. Be concise, polite, and helpful.\n\nConversation history:\n";
    
    for (const msg of messages) {
      promptString += `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.text}\n`;
    }
    
    promptString += "Assistant: ";

    const response = await gemini.models.generateContent({
      model: MODELS.fast,
      contents: promptString,
    });

    return NextResponse.json({ text: response.text });

  } catch (error: unknown) {
    console.error("Chat API Error:", error);
    return NextResponse.json({ error: errorMessage(error) || 'Failed to generate chat response' }, { status: 500 });
  }
}
