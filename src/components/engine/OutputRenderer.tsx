"use client";

import { Copy, Download, Printer, FileText, ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRef, useCallback } from "react";

// Helper: convert camelCase key to Title Case
const formatKey = (key: string): string => {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (s) => s.toUpperCase())
    .trim();
};

// ---- Build clean semantic HTML from the JSON data (no Tailwind) ----
function buildCleanHTML(data: any): string {
  let html = "";

  if (data.title) {
    html += `<h1>${data.title}</h1>\n`;
  }

  const renderVal = (val: any): string => {
    if (val === null || val === undefined) return "";
    if (typeof val === "string" || typeof val === "number") {
      return `<p>${String(val)}</p>\n`;
    }
    if (Array.isArray(val)) {
      let out = "<ul>\n";
      for (const item of val) {
        if (typeof item === "string" || typeof item === "number") {
          out += `  <li>${String(item)}</li>\n`;
        } else if (typeof item === "object") {
          out += `  <li>\n${renderVal(item)}  </li>\n`;
        }
      }
      out += "</ul>\n";
      return out;
    }
    if (typeof val === "object") {
      let out = "";
      for (const [k, v] of Object.entries(val)) {
        out += `<p><strong>${formatKey(k)}:</strong></p>\n`;
        out += renderVal(v);
      }
      return out;
    }
    return "";
  };

  for (const [key, value] of Object.entries(data)) {
    if (key === "title") continue;
    html += `<h2>${formatKey(key)}</h2>\n`;
    html += renderVal(value);
  }

  return html;
}

// ---- Shared style block for export documents ----
const EXPORT_STYLES = `
  @page { size: A4; margin: 25mm 20mm; }
  body {
    font-family: 'Segoe UI', Calibri, Arial, sans-serif;
    font-size: 11pt;
    line-height: 1.65;
    color: #1a1a1a;
    margin: 0;
    padding: 0;
  }
  h1 {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 20pt;
    font-weight: bold;
    border-bottom: 2px solid #222;
    padding-bottom: 8px;
    margin: 0 0 18px 0;
    color: #111;
  }
  h2 {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 14pt;
    font-weight: bold;
    text-transform: capitalize;
    border-bottom: 1px solid #bbb;
    padding-bottom: 4px;
    margin: 22px 0 10px 0;
    color: #222;
  }
  p {
    margin: 6px 0;
    text-align: justify;
  }
  ul {
    margin: 8px 0 14px 22px;
    padding: 0;
    list-style-type: disc;
  }
  li {
    margin-bottom: 5px;
    display: list-item;
  }
  strong {
    font-weight: 600;
  }
  img {
    max-width: 100%;
    display: block;
    margin: 12px auto;
  }
`;

// A generic renderer that takes the JSON output and renders it as clean HTML
export default function OutputRenderer({ data }: { data: any }) {

  const contentRef = useRef<HTMLDivElement>(null);

  if (!data) return (
    <div className="flex flex-col items-center justify-center h-full text-slate-400">
      <p>Fill out the form and click Generate to see the magic happen.</p>
    </div>
  );

  const getContentHTML = () => contentRef.current?.innerHTML || "";
  const docTitle = (data.title || "LessonForge_Document").replace(/ /g, "_");

  // ---- Copy JSON to clipboard ----
  const handleCopy = () => {
    const el = contentRef.current;
    if (el) {
      navigator.clipboard.writeText(el.innerText);
    } else {
      navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    }
    alert("Copied to clipboard!");
  };

  // ---- PDF: use print media on the current page, hiding everything else ----
  const handlePrint = () => {
    // Inject a temporary stylesheet that hides everything except #document-content
    const style = document.createElement("style");
    style.id = "lessonforge-print-style";
    style.textContent = `
      @media print {
        @page { size: A4; margin: 20mm 18mm; }
        body * { visibility: hidden !important; }
        #document-content, #document-content * { visibility: visible !important; }
        #document-content {
          position: absolute !important;
          left: 0; top: 0;
          width: 100% !important;
          max-width: none !important;
          padding: 0 !important;
          margin: 0 !important;
          font-family: 'Segoe UI', Calibri, Arial, sans-serif !important;
          font-size: 11pt !important;
          line-height: 1.65 !important;
          color: #000 !important;
        }
        #document-content h1 {
          font-family: Georgia, 'Times New Roman', serif !important;
          font-size: 20pt !important;
          border-bottom: 2px solid #000 !important;
          padding-bottom: 8px !important;
          margin-bottom: 18px !important;
          color: #000 !important;
        }
        #document-content h2 {
          font-family: Georgia, 'Times New Roman', serif !important;
          font-size: 14pt !important;
          border-bottom: 1px solid #999 !important;
          padding-bottom: 4px !important;
          margin-top: 22px !important;
          margin-bottom: 10px !important;
          text-transform: capitalize !important;
          color: #000 !important;
          page-break-after: avoid !important;
        }
        #document-content p { 
          margin: 6px 0 !important; 
          text-align: justify !important; 
          orphans: 3 !important; 
          widows: 3 !important;
        }
        #document-content ul {
          list-style-type: disc !important;
          margin: 8px 0 14px 22px !important;
        }
        #document-content li { margin-bottom: 5px !important; }
        #document-content .section-block { page-break-inside: avoid; }
        #document-content .img-insert-btn { display: none !important; }
      }
    `;
    document.head.appendChild(style);
    window.print();
    // Remove the style after a brief delay so it doesn't persist
    setTimeout(() => style.remove(), 1000);
  };

  // ---- Word: build fully styled standalone HTML document ----
  const handleExportWord = () => {
    const cleanHTML = getContentHTML();
    const fullDoc = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
<meta charset='utf-8'>
<title>${data.title || 'LessonForge Export'}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View></w:WordDocument></xml><![endif]-->
<style>${EXPORT_STYLES}</style>
</head>
<body>${cleanHTML}</body>
</html>`;

    const blob = new Blob(["\ufeff" + fullDoc], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = docTitle + ".doc";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // ---- TXT: structured plain text ----
  const handleExportTxt = () => {
    let txt = "";
    if (data.title) {
      txt += data.title.toUpperCase() + "\n";
      txt += "=".repeat(data.title.length) + "\n\n";
    }

    const process = (val: any, indent = ""): string => {
      let s = "";
      if (typeof val === "string" || typeof val === "number") return indent + val + "\n";
      if (Array.isArray(val)) {
        for (const item of val) {
          s += indent + "• " + process(item, indent + "  ").trim() + "\n";
        }
        return s;
      }
      if (typeof val === "object" && val !== null) {
        for (const [k, v] of Object.entries(val)) {
          s += "\n" + indent + formatKey(k) + ":\n";
          s += process(v, indent + "  ");
        }
        return s;
      }
      return s;
    };

    for (const [key, value] of Object.entries(data)) {
      if (key === "title") continue;
      txt += formatKey(key).toUpperCase() + "\n";
      txt += "-".repeat(formatKey(key).length) + "\n";
      txt += process(value);
      txt += "\n";
    }

    const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = docTitle + ".txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // ---- Insert image after a section ----
  const handleInsertImage = useCallback((sectionKey: string) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = document.createElement("img");
        img.src = reader.result as string;
        img.style.maxWidth = "100%";
        img.style.display = "block";
        img.style.margin = "16px auto";
        img.style.borderRadius = "6px";
        img.draggable = true;

        // Find the section and insert after it
        const section = document.getElementById(`section-${sectionKey}`);
        if (section) {
          section.appendChild(img);
        }
      };
      reader.readAsDataURL(file);
    };
    input.click();
  }, []);

  // ---- Recursive renderer for JSON data into JSX ----
  const renderValue = (val: any): React.ReactNode => {
    if (val === null || val === undefined) return null;
    if (typeof val === "string" || typeof val === "number") {
      return <p className="my-1 leading-relaxed">{String(val)}</p>;
    }
    if (Array.isArray(val)) {
      return (
        <ul className="list-disc pl-6 space-y-1 my-2">
          {val.map((item, idx) => (
            <li key={idx} className="leading-relaxed">{renderValue(item)}</li>
          ))}
        </ul>
      );
    }
    if (typeof val === "object") {
      return (
        <div className="my-2 ml-1">
          {Object.entries(val).map(([k, v]) => (
            <div key={k} className="mb-2">
              <p className="font-semibold capitalize inline">{formatKey(k)}: </p>
              <span className="text-slate-700 dark:text-slate-300">{renderValue(v)}</span>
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
      <div className="w-full max-w-3xl flex-1 bg-white dark:bg-slate-900 rounded-sm shadow-[0_10px_40px_-10px_rgba(0,0,0,0.1),_0_0_10px_rgba(0,0,0,0.02)] border border-slate-200/60 dark:border-slate-800 flex flex-col relative overflow-hidden transition-all">
        
        {/* Header with Export Actions */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-8 py-5 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-900 z-10 gap-4">
          <h3 className="font-semibold text-slate-800 dark:text-slate-200">Generated Document</h3>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint} className="skeu-panel text-rose-600 shadow-sm border-rose-200 hover:bg-rose-50 dark:bg-rose-950 dark:border-rose-900">
              <Printer className="w-4 h-4 mr-2" /> Download as PDF
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportWord} className="skeu-panel text-blue-600 shadow-sm border-blue-200 hover:bg-blue-50 dark:bg-blue-950 dark:border-blue-900">
              <Download className="w-4 h-4 mr-2" /> Download as Word Doc
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportTxt} className="skeu-panel text-emerald-600 shadow-sm border-emerald-200 hover:bg-emerald-50 dark:bg-emerald-950 dark:border-emerald-900">
              <FileText className="w-4 h-4 mr-2" /> Download as Txt
            </Button>
            <Button variant="outline" size="sm" onClick={handleCopy} className="skeu-panel text-slate-600 shadow-sm border-slate-200">
              <Copy className="w-4 h-4 mr-2" /> Copy
            </Button>
          </div>
        </div>

        {/* Content Area – editable, drag-droppable */}
        <div 
          id="document-content" 
          ref={contentRef}
          className="px-10 py-12 overflow-y-auto flex-1 prose dark:prose-invert max-w-none text-slate-800 dark:text-slate-200 z-10 outline-none"
          contentEditable={true}
          suppressContentEditableWarning={true}
        >
          {data.title && (
            <h1 className="text-2xl font-serif text-slate-900 dark:text-white mb-6 border-b-2 border-slate-900 dark:border-white pb-3">
              {data.title}
            </h1>
          )}
          
          {Object.entries(data).map(([key, value]) => {
            if (key === "title") return null;
            
            return (
              <div key={key} id={`section-${key}`} className="section-block mb-6">
                <h2 className="text-lg font-bold font-serif text-slate-800 dark:text-slate-200 capitalize border-b border-slate-200 dark:border-slate-800 pb-2 mb-3">
                  {formatKey(key)}
                </h2>
                <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-sans">
                  {renderValue(value)}
                </div>

                {/* Insert Image button after each section */}
                <button
                  type="button"
                  contentEditable={false}
                  onClick={(e) => { e.preventDefault(); handleInsertImage(key); }}
                  className="img-insert-btn flex items-center gap-1.5 mt-3 px-3 py-1.5 text-xs text-indigo-500 border border-dashed border-indigo-300 rounded-md hover:bg-indigo-50 dark:hover:bg-indigo-950 transition-colors cursor-pointer select-none"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  Insert Image
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
