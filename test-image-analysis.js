const { GoogleGenAI } = require('@google/genai');
const fs = require('fs');
require('dotenv').config({ path: '.env.local' });

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error("No GEMINI_API_KEY found in .env.local");
  process.exit(1);
}

const gemini = new GoogleGenAI({ apiKey });

async function runTest() {
  const imagePath = 'C:\\Users\\HP\\.gemini\\antigravity\\brain\\e83b467e-c7c6-4f3c-8e43-99abadb6536f\\photosynthesis_diagram_1783056716542.png';
  const imgData = fs.readFileSync(imagePath).toString('base64');
  
  const userPrompt = "You are the LessonForge AI. Please analyze this educational diagram and give me a highly detailed breakdown of what is shown, suitable for a science class.";
  
  const parts = [
    { text: userPrompt },
    {
      inlineData: {
        data: imgData,
        mimeType: 'image/png'
      }
    }
  ];

  console.log("Analyzing image...");

  const stream = await gemini.models.generateContentStream({
    model: 'gemini-2.5-pro',
    contents: [
      { role: 'user', parts }
    ]
  });

  console.log("\n--- AI RESPONSE ---\n");
  for await (const chunk of stream) {
    if (chunk.text) {
      process.stdout.write(chunk.text);
    }
  }
  console.log("\n-------------------\n");
}

runTest().catch(console.error);
