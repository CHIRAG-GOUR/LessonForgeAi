import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    
    // Upload to tmpfiles.org for temporary hosting (lasts 60 mins)
    // This allows us to get a public URL for Google Slides to import
    // without requiring Firebase Authentication or Google Drive API credentials.
    const response = await fetch('https://tmpfiles.org/api/v1/upload', {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      throw new Error('Failed to upload to temporary storage');
    }

    const data = await response.json();
    
    // tmpfiles.org returns a URL like: https://tmpfiles.org/12345/ppt_...pptx
    // We need the direct download link which inserts /dl/
    const originalUrl = data.data.url;
    const directUrl = originalUrl.replace('tmpfiles.org/', 'tmpfiles.org/dl/');

    return NextResponse.json({ url: directUrl });
  } catch (error) {
    console.error('Temp upload error:', error);
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
  }
}
