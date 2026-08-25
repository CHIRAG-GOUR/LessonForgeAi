import fs from 'fs';

// Reads the key from the environment rather than carrying it in the file.
// A previous revision had the key inline, so it is in this repository's git history and should
// be rotated in the Google AI Studio console.
function loadKey() {
  const fromEnv = process.env.GEMINI_API_KEY;
  if (fromEnv) return fromEnv;
  for (const raw of fs.readFileSync('.env', 'utf8').split(String.fromCharCode(10))) {
    const line = raw.trim();
    const eq = line.indexOf('=');
    if (eq === -1 || line.startsWith('#')) continue;
    if (line.slice(0, eq).trim() === 'GEMINI_API_KEY') return line.slice(eq + 1).trim();
  }

  throw new Error('GEMINI_API_KEY is not set and was not found in .env');
}

const apiKey = loadKey();
const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`;

async function test() {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: "Hello" }] }] })
    });
    const data = await res.text();
    console.log("Status:", res.status);
    console.log("Data:", data);
  } catch(e) {
    console.error(e);
  }
}
test();
