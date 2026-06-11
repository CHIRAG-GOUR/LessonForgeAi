const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function test() {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: "Generate an image of a red apple on a desk",
      config: {
        responseModalities: ["IMAGE"]
      }
    });
    console.log("Success!", response.candidates[0].content.parts[0]);
  } catch (err) {
    console.error("Error:", err);
  }
}

test();
