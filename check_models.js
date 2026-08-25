// Reads the key from the environment rather than carrying it in the file.
// A previous revision had the key inline, so it is in this repository's git history and should
// be rotated in the Google AI Studio console.
function loadKey() {
  const fromEnv = process.env.GEMINI_API_KEY;
  if (fromEnv) return fromEnv;
  const fs = require('fs');
  for (const raw of fs.readFileSync('.env', 'utf8').split(String.fromCharCode(10))) {
    const line = raw.trim();
    const eq = line.indexOf('=');
    if (eq === -1 || line.startsWith('#')) continue;
    if (line.slice(0, eq).trim() === 'GEMINI_API_KEY') return line.slice(eq + 1).trim();
  }

  throw new Error('GEMINI_API_KEY is not set and was not found in .env');
}

const key = loadKey();

async function listModels() {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
    const data = await res.json();
    
    if (data.error) {
      console.error("API Error:", data.error.message);
      return;
    }

    console.log("=== Available Pro/Flash Models on this Key ===");
    for (const model of data.models) {
      if (model.name.includes('pro') || model.name.includes('flash')) {
        console.log(`- ${model.name.replace('models/', '')}`);
      }
    }
  } catch (error) {
    console.error("Network Error:", error);
  }
}

listModels();
