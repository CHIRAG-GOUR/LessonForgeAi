import { GoogleGenAI } from '@google/genai';

// Initialize the official Gemini SDK
// Make sure to add GEMINI_API_KEY to your .env.local file
export const gemini = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
