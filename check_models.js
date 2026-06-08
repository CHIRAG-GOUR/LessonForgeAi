const key = 'AIzaSyBKohd5u-1t3CPU85PyRj_aVQ60Z2um0hA';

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
