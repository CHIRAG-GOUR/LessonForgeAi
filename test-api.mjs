const apiKey = 'AIzaSyBKohd5u-1t3CPU85PyRj_aVQ60Z2um0hA';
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
