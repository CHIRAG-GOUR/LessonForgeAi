"use client";

import { Copy, Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

// A generic renderer that takes the JSON output and renders it as clean HTML
export default function OutputRenderer({ data }: { data: any }) {
  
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
    // This doubles as "Save as PDF" via the browser's print dialog
    window.print();
  };

  const handleExportWord = () => {
    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' " +
         "xmlns:w='urn:schemas-microsoft-com:office:word' " +
         "xmlns='http://www.w3.org/TR/REC-html40'>" +
         "<head><meta charset='utf-8'><title>LessonForge Export</title></head><body>";
    const footer = "</body></html>";
    
    // Grab the rendered HTML
    const contentHtml = document.getElementById("document-content")?.innerHTML || "";
    
    // We clean up Tailwind classes for Word by adding inline styles dynamically if needed
    // But Word usually handles basic h1, h2, ul, li gracefully.
    const sourceHTML = header + contentHtml + footer;
    const source = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(sourceHTML);
    
    const fileDownload = document.createElement("a");
    document.body.appendChild(fileDownload);
    fileDownload.href = source;
    fileDownload.download = (data.title || 'LessonForge_Document').replace(/ /g, '_') + '.doc';
    fileDownload.click();
    document.body.removeChild(fileDownload);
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
        <div className="flex justify-between items-center px-8 py-5 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-900 z-10 no-print">
          <h3 className="font-semibold text-slate-800 dark:text-slate-200">Generated Lesson Document</h3>
          <div className="flex space-x-2">
            <Button variant="outline" size="sm" onClick={handleCopy} className="skeu-panel text-slate-600 shadow-sm border-slate-200">
              <Copy className="w-4 h-4 mr-2" /> Copy
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint} className="skeu-panel text-slate-600 shadow-sm border-slate-200">
              <Printer className="w-4 h-4 mr-2" /> Print
            </Button>
            <div className="relative group">
              <Button variant="outline" size="sm" className="skeu-panel text-blue-600 shadow-sm border-blue-200 hover:bg-blue-50">
                <Download className="w-4 h-4 mr-2" /> Export
              </Button>
              <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 overflow-hidden">
                <button onClick={handlePrint} className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">Save as PDF</button>
                <button onClick={handleExportWord} className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">Export to Word</button>
                <button onClick={() => alert('Google Drive coming soon')} className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">Save to Google Drive</button>
                <button onClick={() => alert('OneDrive coming soon')} className="w-full text-left px-4 py-2 text-sm text-slate-600 hover:bg-slate-50">Save to OneDrive</button>
              </div>
            </div>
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
