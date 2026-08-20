import { NextRequest, NextResponse } from 'next/server';
import { gemini } from '@/lib/gemini/client';
import { findMatchingImage, saveImageToVault } from '@/lib/firebase/image-vault';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { prompt, artStyle, userEmail, excludeUrls, forceNew } = await req.json();

    if (!prompt) {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    const cleanPrompt = prompt.trim();
    const cleanArtStyle = artStyle || 'modern professional presentation';
    const excludedList = Array.isArray(excludeUrls) ? excludeUrls : [];

    // 1. Check Shared Educational Asset Vault in Firebase Storage & Firestore (exact hash match only)
    if (!forceNew) {
      const cachedAsset = await findMatchingImage(cleanPrompt, cleanArtStyle, excludedList);
      if (cachedAsset && cachedAsset.storageUrl && !excludedList.includes(cachedAsset.storageUrl)) {
        return NextResponse.json({
          imageUrl: cachedAsset.storageUrl,
          cached: true,
          reuseCount: cachedAsset.reuseCount,
          primaryTopic: cachedAsset.primaryTopic,
          possibleTopics: cachedAsset.possibleTopics
        }, { status: 200 });
      }
    }

    // 2. Cache Miss or Excluded: Generate fresh unique image with Gemini 3.1 Flash
    const stylePrefix = cleanArtStyle ? `[Art Style: ${cleanArtStyle}] ` : '';
    const finalPrompt = `${stylePrefix}${cleanPrompt}, educational visual, high quality, presentation slide ready, clean composition, distinct unique details`;

    const response = await gemini.models.generateContent({
      model: 'gemini-3.1-flash-lite-image',
      contents: finalPrompt,
      config: {
        responseModalities: ["IMAGE"]
      }
    });

    if (!response.candidates || response.candidates.length === 0) {
      throw new Error('No image returned from the AI model');
    }

    const base64Image = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Image) {
      console.error('AI Image Response:', JSON.stringify(response, null, 2));
      const textFallback = response.candidates?.[0]?.content?.parts?.[0]?.text;
      throw new Error(`Image bytes are missing. Model returned: ${textFallback || 'Unknown structure'}`);
    }

    // 3. Save to Firebase Storage and index metadata in Firestore
    let storedAsset;
    try {
      storedAsset = await saveImageToVault(base64Image, cleanPrompt, cleanArtStyle, userEmail);
    } catch (saveErr) {
      console.error('Failed to save image to Firebase Storage vault:', saveErr);
      // Fallback to data URI if storage fails
      return NextResponse.json({ 
        imageUrl: `data:image/jpeg;base64,${base64Image}`,
        cached: false,
        reuseCount: 1 
      }, { status: 200 });
    }

    return NextResponse.json({
      imageUrl: storedAsset.storageUrl,
      cached: false,
      reuseCount: 1,
      primaryTopic: storedAsset.primaryTopic,
      possibleTopics: storedAsset.possibleTopics
    }, { status: 200 });
    
  } catch (error: unknown) {
    console.error('Image Generation Error:', error);
    const message = error instanceof Error ? error.message : 'Failed to generate image';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
