import { NextRequest, NextResponse } from 'next/server';
import { gemini } from '@/lib/gemini/client';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { prompt, artStyle } = await req.json();

    if (!prompt) {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    const stylePrefix = artStyle ? `[Art Style: ${artStyle}] ` : '';
    const finalPrompt = `${stylePrefix}${prompt}, extremely high quality, presentation slide ready, highly detailed`;

    const response = await gemini.models.generateContent({
      model: 'gemini-3.1-flash-image',
      contents: finalPrompt,
      config: {
        responseModalities: ["IMAGE"]
      }
    });

    if (!response.candidates || response.candidates.length === 0) {
      throw new Error('No image returned from Gemini');
    }

    const base64Image = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Image) {
      console.error('Gemini Image Response:', JSON.stringify(response, null, 2));
      const textFallback = response.candidates?.[0]?.content?.parts?.[0]?.text;
      throw new Error(`Image bytes are missing. Model returned: ${textFallback || 'Unknown structure'}`);
    }
    
    const imageUrl = `data:image/jpeg;base64,${base64Image}`;

    return NextResponse.json({ imageUrl }, { status: 200 });
    
  } catch (error: any) {
    console.error('Image Generation Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to generate image' }, { status: 500 });
  }
}
