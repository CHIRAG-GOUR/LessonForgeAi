"use client";

import { Copy, Download, Printer, Cloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

// A generic renderer that takes the JSON output and renders it as clean HTML
export default function OutputRenderer({ data }: { data: any }) {
  
  const [isSavingDrive, setIsSavingDrive] = useState(false);

  if (!data) return (
    <div className="flex flex-col items-center justify-center h-full text-slate-400">
      <p>Fill out the form and click Generate to see the magic happen.</p>
    </div>
  );

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    alert("Copied to clipboard!");
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportWord = () => {
    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' " +
         "xmlns:w='urn:schemas-microsoft-com:office:word' " +
         "xmlns='http://www.w3.org/TR/REC-html40'>" +
         "<head><meta charset='utf-8'><title>LessonForge Export</title></head><body>";
    const footer = "</body></html>";
    
    const contentHtml = document.getElementById("document-content")?.innerHTML || "";
    const sourceHTML = header + contentHtml + footer;
    const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sourceHTML);
    
    const fileDownload = document.createElement("a");
    document.body.appendChild(fileDownload);
    fileDownload.href = source;
    fileDownload.download = (data.title || 'LessonForge_Document').replace(/ /g, '_') + '.doc';
    fileDownload.click();
    document.body.removeChild(fileDownload);
  };

  const handleSaveToDrive = async () => {
    setIsSavingDrive(true);
    try {
      // @ts-ignore
      if (!window.google?.accounts?.oauth2) {
        await new Promise((resolve) => {
          const script = document.createElement('script');
          script.src = 'https://accounts.google.com/gsi/client';
          script.async = true;
          script.onload = resolve;
          document.body.appendChild(script);
        });
      }

      const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
      if (!clientId) {
        alert("Google Drive Integration requires a Google Client ID in your Vercel Environment Variables (NEXT_PUBLIC_GOOGLE_CLIENT_ID). Please add it to enable this feature.");
        setIsSavingDrive(false);
        return;
      }

      // @ts-ignore
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'https://www.googleapis.com/auth/drive.file',
        callback: async (response: any) => {
          if (response.error !== undefined) {
            alert('Drive authorization failed.');
            setIsSavingDrive(false);
            return;
          }
          
          const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>LessonForge Export</title></head><body>";
          const footer = "</body></html>";
          const contentHtml = document.getElementById("document-content")?.innerHTML || "";
          const sourceHTML = header + contentHtml + footer;
          
          const blob = new Blob([sourceHTML], { type: 'application/vnd.ms-word' });
          const metadata = {
            name: (data.title || 'LessonForge_Document') + '.doc',
            mimeType: 'application/vnd.ms-word'
          };

          const form = new FormData();
          form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
          form.append('file', blob);

          try {
            const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
              method: 'POST',
              headers: { Authorization: `Bearer ${response.access_token}` },
              body: form
            });
            if (res.ok) {
              alert('Successfully saved to your Google Drive! Check your recent files.');
            } else {
              alert('Failed to upload to Google Drive.');
            }
          } catch (e) {
             alert('Error uploading file to Drive.');
          }
          setIsSavingDrive(false);
        },
      });
      client.requestAccessToken();
    } catch (err) {
      setIsSavingDrive(false);
      console.error(err);
    }
  };

  // Simple recursive renderer for JSON objects
  const renderValue = (val: any): React.ReactNode => {
    if (typeof val === 'string' || typeof val === 'number') return <span>{val}</span>;
    if (Array.isArray(val)) {
      return (
        <ul className="list-disc pl-5 space-y-1">
          {val.map((item, idx) => <li key={idx}>{renderValue(item)}</li>)}
        </ul>
      );
    }
    if (typeof val === 'object') {
      return (
        <div className="space-y-2 mt-2">
          {Object.entries(val).map(([k, v]) => (
            <div key={k} className="border-l-2 border-slate-200 dark:border-slate-700 pl-4 py-1">
              <span className="font-semibold capitalize">{k.replace(/([A-Z])/g, ' $1').trim()}: </span>
              {renderValue(v)}
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-full flex flex-col items-center pb-12 pt-4">
      
      {/* Paper Sheet */}
      <div className="w-full max-w-3xl flex-1 bg-white dark:bg-slate-900 rounded-sm shadow-[0_10px_40px_-10px_rgba(0,0,0,0.1),_0_0_10px_rgba(0,0,0,0.02)] border border-slate-200/60 dark:border-slate-800 flex flex-col relative overflow-hidden transition-all print:shadow-none print:border-none">
        
        {/* Subtle paper texture overlay */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.02] mix-blend-multiply bg-[url('/texture.png')]"></div>
        
        {/* Header with Export Actions */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-8 py-5 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-900 z-10 no-print gap-4">
          <h3 className="font-semibold text-slate-800 dark:text-slate-200">Generated Lesson Document</h3>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint} className="skeu-panel text-rose-600 shadow-sm border-rose-200 hover:bg-rose-50 dark:bg-rose-950 dark:border-rose-900">
              <Printer className="w-4 h-4 mr-2" /> Download as PDF
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportWord} className="skeu-panel text-blue-600 shadow-sm border-blue-200 hover:bg-blue-50 dark:bg-blue-950 dark:border-blue-900">
              <Download className="w-4 h-4 mr-2" /> Download as Word Doc
            </Button>
            <Button variant="outline" size="sm" onClick={handleSaveToDrive} disabled={isSavingDrive} className="skeu-panel text-emerald-600 shadow-sm border-emerald-200 hover:bg-emerald-50 dark:bg-emerald-950 dark:border-emerald-900 disabled:opacity-50">
              <Cloud className="w-4 h-4 mr-2" /> {isSavingDrive ? 'Saving...' : 'Save to Google Drive'}
            </Button>
            <Button variant="outline" size="sm" onClick={handleCopy} className="skeu-panel text-slate-600 shadow-sm border-slate-200">
              <Copy className="w-4 h-4 mr-2" /> Copy
            </Button>
          </div>
        </div>

        {/* Content Area */}
        <div id="document-content" className="px-10 py-12 overflow-y-auto flex-1 prose dark:prose-invert max-w-none text-slate-800 dark:text-slate-200 z-10">
          {data.title && <h1 className="text-3xl font-serif text-slate-900 dark:text-white mb-8 border-b-2 border-slate-900 dark:border-white pb-4 inline-block">{data.title}</h1>}
          
          {Object.entries(data).map(([key, value]) => {
            if (key === 'title') return null; // Already rendered
            
            return (
              <div key={key} className="mb-8">
                <h2 className="text-xl font-bold font-serif text-slate-800 dark:text-slate-200 capitalize border-b border-slate-200 dark:border-slate-800 pb-2 mb-4">
                  {key.replace(/([A-Z])/g, ' $1').trim()}
                </h2>
                <div className="text-slate-700 dark:text-slate-300 leading-relaxed font-sans">
                  {renderValue(value)}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
