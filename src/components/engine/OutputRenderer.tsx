"use client";

import {
  Copy, Download, Printer, FileText, ImagePlus, Plus, Trash2, Loader2,
  Bold, Italic, Underline, Strikethrough,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Minus, Table, ChevronDown, ChevronUp, EyeOff, Wand2, PlusCircle, RefreshCw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRef, useState, useCallback, useEffect, useMemo } from "react";

// Helper: convert camelCase key to Title Case
const formatKey = (key: string): string => {
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (s) => s.toUpperCase())
    .trim();
};

// ---- Convert markdown-like text to styled HTML ----
const renderTextToHTML = (val: string): string => {
  return val
    .replace(/^###\s+(.*?)$/gm, "<strong style='font-weight:bold;font-size:1.1em;color:#0f172a'>$1</strong>")
    .replace(/^##\s+(.*?)$/gm, "<strong style='font-weight:bold;font-size:1.2em;color:#0f172a'>$1</strong>")
    .replace(/^#\s+(.*?)$/gm, "<strong style='font-weight:bold;font-size:1.4em;color:#0f172a'>$1</strong>")
    .replace(/^[-*]\s+(.*?)$/gm, "&bull; $1")
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, "<img src='$2' alt='$1' style='max-width:100%;height:auto;border-radius:8px;margin:12px auto;display:block;border:1px solid #e2e8f0;' />")
    .replace(/\*\*(.*?)\*\*/g, "<strong style='font-weight:600;color:#0f172a'>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em style='color:#334155'>$1</em>")
    .replace(/\n/g, "<br />");
};

// ---- Recursively convert JSON data to HTML string for contentEditable ----
const buildValueHTML = (val: any): string => {
  if (val === null || val === undefined || val === "") return "";
  if (typeof val === "string" || typeof val === "number") {
    const html = renderTextToHTML(String(val));
    return `<div style="margin-bottom:10px;color:#334155;line-height:1.7;font-size:15px">${html}</div>`;
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return "";
    const items = val.map(item => `<li style="padding-left:4px;margin-bottom:6px">${buildValueHTML(item)}</li>`).join("");
    return `<ul style="list-style-type:disc;padding-left:20px;margin:6px 0 14px 0;color:#334155;font-size:15px">${items}</ul>`;
  }
  if (typeof val === "object") {
    const entries = Object.entries(val);
    if (entries.length === 0) return "";
    const parts = entries.map(([k, v]) => {
      const content = buildValueHTML(v);
      if (!content) return "";
      return `<div style="margin-bottom:12px"><h4 style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;font-weight:700;color:#4f46e5;margin-bottom:6px">${formatKey(k)}</h4><div>${content}</div></div>`;
    }).filter(Boolean).join("");
    return `<div style="margin-top:10px">${parts}</div>`;
  }
  return "";
};

// ---- Build full document HTML from data ----
const buildDocumentHTML = (docData: any): string => {
  if (!docData) return "";
  let html = "";
  // Title
  if (docData.title) {
    html += `<h1 style="font-family:Georgia,'Times New Roman',serif;font-size:18pt;font-weight:bold;border-bottom:2px solid #222;padding-bottom:6px;margin-bottom:16px">${docData.title}</h1>`;
  }
  // All other sections
  for (const [key, value] of Object.entries(docData)) {
    if (key === "title") continue;
    const content = buildValueHTML(value);
    html += `<div id="section-${key}" style="margin-bottom:4px">`;
    html += `<h2 style="font-family:Georgia,'Times New Roman',serif;font-size:13pt;font-weight:bold;text-transform:capitalize;border-bottom:1px solid #bbb;padding-bottom:3px;margin-top:20px;margin-bottom:8px">${formatKey(key)}</h2>`;
    html += `<div>${content}</div>`;
    html += `</div>`;
  }
  return html;
};

// ---- Shared clean stylesheet for Word/PDF exports (no Tailwind) ----
const EXPORT_STYLES = `
  @page { size: A4; margin: 20mm 18mm; }
  body {
    font-family: 'Segoe UI', Calibri, Arial, sans-serif;
    font-size: 11pt;
    line-height: 1.7;
    color: #1a1a1a;
    margin: 0;
    padding: 0;
  }
  h1 {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 18pt;
    font-weight: bold;
    border-bottom: 2px solid #222;
    padding-bottom: 6px;
    margin: 0 0 16px 0;
  }
  h2 {
    font-family: Georgia, 'Times New Roman', serif;
    font-size: 13pt;
    font-weight: bold;
    text-transform: capitalize;
    border-bottom: 1px solid #bbb;
    padding-bottom: 3px;
    margin: 20px 0 8px 0;
  }
  h3 {
    font-size: 11pt;
    font-weight: 600;
    margin: 14px 0 6px 0;
  }
  p {
    margin: 4px 0 8px 0;
    text-align: justify;
  }
  ul, ol {
    margin: 6px 0 12px 24px;
    padding: 0;
  }
  ul { list-style-type: disc; }
  ol { list-style-type: decimal; }
  li {
    margin-bottom: 4px;
  }
  strong, b { font-weight: 600; }
  em, i { font-style: italic; }
  u { text-decoration: underline; }
  s { text-decoration: line-through; }
  hr { border: none; border-top: 1px solid #ccc; margin: 16px 0; }
  table { border-collapse: collapse; width: 100%; margin: 10px 0; }
  th, td { border: 1px solid #999; padding: 6px 10px; text-align: left; font-size: 10pt; }
  th { background: #f0f0f0; font-weight: 600; }
  img { max-width: 100%; display: block; margin: 10px auto; }
  .img-insert-btn, .add-block-bar, [data-no-export] { display: none !important; }
  .proofread-correction { color: #1a1a1a !important; font-weight: inherit !important; }
`;

// ---- The OutputRenderer Component ----
export default function OutputRenderer({ data, onRefineSection }: { data: any; onRefineSection?: (prompt: string) => void }) {
  const [localData, setLocalData] = useState<any>(data);
  const [isStudentMode, setIsStudentMode] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const [showAddBlockMenu, setShowAddBlockMenu] = useState<string | null>(null);
  const [activeFormats, setActiveFormats] = useState<Record<string, boolean>>({});
  const [isExportingPptx, setIsExportingPptx] = useState(false);
  const [pptxTemplate, setPptxTemplate] = useState('professional');
  const [customColors, setCustomColors] = useState({ bg: '', title: '', text: '' });
  const [includeImages, setIncludeImages] = useState(true);
  const lastInjectedRef = useRef<string>("");

  useEffect(() => { setLocalData(data); }, [data]);

  // ---- Inject HTML into contentEditable div when data changes (non-slides only) ----
  useEffect(() => {
    if (!localData || !contentRef.current) return;
    // Don't inject if this is a slides-based output
    const hasSlides = localData?.slides || localData?.Slides || localData?.presentationSlides ||
      Object.values(localData).find((val: any) => Array.isArray(val) && val.length > 0 && typeof val[0] === 'object' && ('slideTitle' in val[0] || 'bulletPoints' in val[0] || 'speakerNotes' in val[0]));
    if (hasSlides) return;

    const html = buildDocumentHTML(localData);
    // Only inject if the data actually changed (prevents wiping user edits)
    if (html && html !== lastInjectedRef.current) {
      contentRef.current.innerHTML = html;
      lastInjectedRef.current = html;
    }
  }, [localData]);

  if (!localData) return (
    <div className="flex flex-col items-center justify-center h-full text-slate-400">
      <p>Fill out the form and click Generate to see the magic happen.</p>
    </div>
  );

  const docTitle = (localData.title || "LessonForge_Document").replace(/ /g, "_");

  // ---- Track active formatting state ----
  const updateActiveFormats = () => {
    setActiveFormats({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      underline: document.queryCommandState("underline"),
      strikeThrough: document.queryCommandState("strikeThrough"),
      justifyLeft: document.queryCommandState("justifyLeft"),
      justifyCenter: document.queryCommandState("justifyCenter"),
      justifyRight: document.queryCommandState("justifyRight"),
      justifyFull: document.queryCommandState("justifyFull"),
      insertUnorderedList: document.queryCommandState("insertUnorderedList"),
      insertOrderedList: document.queryCommandState("insertOrderedList"),
    });
  };

  // ---- Toolbar commands ----
  const execCmd = (cmd: string, value?: string) => {
    document.execCommand(cmd, false, value);
    contentRef.current?.focus();
    updateActiveFormats();
  };

  const setBlockType = (tag: string) => {
    document.execCommand("formatBlock", false, tag);
    contentRef.current?.focus();
  };

  // ---- Get clean export HTML (strip out buttons/toolbars) ----
  const getExportHTML = (): string => {
    if (!contentRef.current) return "";
    const clone = contentRef.current.cloneNode(true) as HTMLElement;
    // Remove all non-export elements
    clone.querySelectorAll(".img-insert-btn, .add-block-bar, [data-no-export]").forEach(el => el.remove());
    return clone.innerHTML;
  };

  // ---- Copy text to clipboard ----
  const handleCopy = () => {
    const el = contentRef.current;
    if (el) navigator.clipboard.writeText(el.innerText);
    else navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    alert("Copied to clipboard!");
  };

  // ---- PDF: open a clean print window with full content ----
  const handlePrint = () => {
    const cleanHTML = getExportHTML();
    const printWindow = window.open("", "_blank", "width=800,height=900");
    if (!printWindow) { window.print(); return; }

    printWindow.document.write(`<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${data.title || "LessonForge Document"}</title>
<style>${EXPORT_STYLES}</style>
</head>
<body>${cleanHTML}</body>
</html>`);
    printWindow.document.close();

    // Wait for images to load then print
    printWindow.onload = () => {
      setTimeout(() => {
        printWindow.focus();
        printWindow.print();
        printWindow.close();
      }, 300);
    };
    // Fallback if onload doesn't fire (no images)
    setTimeout(() => {
      if (!printWindow.closed) {
        printWindow.focus();
        printWindow.print();
        printWindow.close();
      }
    }, 1500);
  };

  // ---- Word: clean standalone HTML ----
  const handleExportWord = () => {
    const cleanHTML = getExportHTML();
    const fullDoc = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
<head>
<meta charset='utf-8'>
<title>${data.title || "LessonForge Export"}</title>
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

  // ---- TXT export ----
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
        for (const item of val) s += indent + "• " + process(item, indent + "  ").trim() + "\n";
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
      txt += process(value) + "\n";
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

  // ---- Get template styles for preview and export ----
  const getTemplateStyles = (templateId: string) => {
    let bgColor = '#FFFFFF';
    let titleColor = '#1E293B';
    let textColor = '#334155';
    
    switch (templateId) {
      case 'colorful': bgColor = '#FDF2F8'; titleColor = '#BE185D'; textColor = '#831843'; break;
      case 'kids': bgColor = '#FFFBEB'; titleColor = '#D97706'; textColor = '#92400E'; break;
      case 'dark': bgColor = '#0F172A'; titleColor = '#F8FAFC'; textColor = '#CBD5E1'; break;
      case 'minimalist': bgColor = '#FFFFFF'; titleColor = '#000000'; textColor = '#555555'; break;
      case 'creative': bgColor = '#EEF2FF'; titleColor = '#4338CA'; textColor = '#3730A3'; break;
      case 'modern-business': bgColor = '#F0FDFA'; titleColor = '#0F766E'; textColor = '#115E59'; break;
      case 'medical': bgColor = '#ECFEFF'; titleColor = '#0369A1'; textColor = '#0C4A6E'; break;
      case 'corporate': bgColor = '#1A1A1A'; titleColor = '#FCA5A5'; textColor = '#F3F4F6'; break;
      case 'creative-agency': bgColor = '#FDF4FF'; titleColor = '#C026D3'; textColor = '#701A75'; break;
    }
    return { bgColor, titleColor, textColor };
  };

  const activeTheme = {
    bgColor: customColors.bg || getTemplateStyles(pptxTemplate).bgColor,
    titleColor: customColors.title || getTemplateStyles(pptxTemplate).titleColor,
    textColor: customColors.text || getTemplateStyles(pptxTemplate).textColor,
  };

  // Robustly find slides array regardless of Gemini casing
  const slidesArray = localData?.slides || localData?.Slides || localData?.presentationSlides || 
    (localData ? Object.values(localData).find((val: any) => Array.isArray(val) && val.length > 0 && typeof val[0] === 'object' && ('slideTitle' in val[0] || 'bulletPoints' in val[0] || 'speakerNotes' in val[0])) : null);

  // ---- PPTX Export (Gamma-style) ----
  const handleExportPptx = async () => {
    if (!slidesArray || !Array.isArray(slidesArray)) {
      alert("This document does not contain slides.");
      return;
    }
    setIsExportingPptx(true);
    
    const stripHtml = (html: any) => {
      if (typeof html !== 'string') return '';
      return html.replace(/<[^>]*>?/gm, '').replace(/\*\*/g, '').replace(/\*/g, '').replace(/&nbsp;/g, ' ').trim();
    };

    try {
      const PptxGenJS = (await import("pptxgenjs")).default;
      const pptx = new PptxGenJS();
      pptx.layout = 'LAYOUT_16x9';

      for (let i = 0; i < slidesArray.length; i++) {
        const slideData = slidesArray[i];
        const slide = pptx.addSlide();
        
        const bgColor = activeTheme.bgColor.replace('#', '');
        const titleColor = activeTheme.titleColor.replace('#', '');
        const textColor = activeTheme.textColor.replace('#', '');
        let titleFontSize = pptxTemplate === 'kids' ? 32 : 28;

        slide.background = { color: bgColor };

        // Add some shapes/designs based on template
        if (pptxTemplate === 'professional') {
          slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '5%', h: '100%', fill: { color: '1877F2' } });
        } else if (pptxTemplate === 'colorful') {
          slide.addShape(pptx.ShapeType.ellipse, { x: '-10%', y: '-20%', w: '40%', h: '60%', fill: { color: 'FBCFE8' } });
          slide.addShape(pptx.ShapeType.ellipse, { x: '80%', y: '70%', w: '30%', h: '50%', fill: { color: 'F9A8D4' } });
        } else if (pptxTemplate === 'kids') {
          slide.addShape(pptx.ShapeType.roundRect, { x: 0, y: '85%', w: '100%', h: '15%', fill: { color: 'FCD34D' }, rectRadius: 0.1 });
        } else if (pptxTemplate === 'dark') {
          slide.addShape(pptx.ShapeType.rect, { x: '5%', y: '90%', w: '90%', h: 0.05, fill: { color: '38BDF8' } });
        } else if (pptxTemplate === 'creative') {
          slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '50%', h: '100%', fill: { color: 'E0E7FF' } });
        } else if (pptxTemplate === 'modern-business') {
          slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: '25%', h: '100%', fill: { color: '0F766E' } });
          slide.addShape(pptx.ShapeType.rect, { x: '25%', y: '80%', w: '75%', h: '20%', fill: { color: '14B8A6' } });
        } else if (pptxTemplate === 'medical') {
          slide.addShape(pptx.ShapeType.rect, { x: 0, y: '10%', w: '100%', h: '15%', fill: { color: '0284C7' } });
          slide.addShape(pptx.ShapeType.rect, { x: 0, y: '85%', w: '100%', h: '15%', fill: { color: '38BDF8' } });
        } else if (pptxTemplate === 'corporate') {
          slide.addShape(pptx.ShapeType.rect, { x: '5%', y: '5%', w: '90%', h: '90%', fill: { color: '262626' } });
          slide.addShape(pptx.ShapeType.rect, { x: 0, y: '95%', w: '100%', h: '5%', fill: { color: 'EF4444' } });
        } else if (pptxTemplate === 'creative-agency') {
          slide.addShape(pptx.ShapeType.ellipse, { x: '-10%', y: '-10%', w: '40%', h: '60%', fill: { color: 'F0ABFC' } });
          slide.addShape(pptx.ShapeType.rect, { x: '85%', y: 0, w: '15%', h: '100%', fill: { color: 'D946EF' } });
        }

        // Add Dynamic AI Image for every slide
        const query = encodeURIComponent(`${localData.title || ''} ${slideData.slideTitle || ''} illustration presentation`.trim().substring(0, 100));
        const imgUrl = `https://image.pollinations.ai/prompt/${query}?width=800&height=600&nologo=true`;
        
        let textX: any = '10%';
        let textW: any = '80%';
        let titleY: any = '10%';
        let bodyY: any = '25%';
        let imgX: any, imgY: any, imgW: any, imgH: any;
        
        if (pptxTemplate === 'creative') {
          imgX = '55%'; imgY = '10%'; imgW = '40%'; imgH = '80%';
          textX = '5%'; textW = '45%'; titleY = '15%'; bodyY = '30%';
        } else if (pptxTemplate === 'modern-business') {
          imgX = '65%'; imgY = '10%'; imgW = '30%'; imgH = '60%';
          textX = '30%'; textW = '30%'; titleY = '15%'; bodyY = '30%';
        } else if (pptxTemplate === 'medical') {
          imgX = '65%'; imgY = '30%'; imgW = '30%'; imgH = '50%';
          textX = '10%'; textW = '50%'; titleY = '30%'; bodyY = '45%';
        } else if (pptxTemplate === 'corporate') {
          imgX = '60%'; imgY = '20%'; imgW = '30%'; imgH = '60%';
          textX = '10%'; textW = '45%'; titleY = '20%'; bodyY = '35%';
        } else if (pptxTemplate === 'creative-agency') {
          imgX = '50%'; imgY = '20%'; imgW = '30%'; imgH = '60%';
          textX = '10%'; textW = '35%'; titleY = '15%'; bodyY = '30%';
        } else if (pptxTemplate === 'professional' || pptxTemplate === 'dark') {
          imgX = '65%'; imgY = '20%'; imgW = '30%'; imgH = '60%';
          textX = '10%'; textW = '50%'; titleY = '20%'; bodyY = '35%';
        } else {
          imgX = '65%'; imgY = '10%'; imgW = '30%'; imgH = '50%';
          textX = '10%'; textW = '50%'; titleY = '10%'; bodyY = '25%';
        }

        if (includeImages) {
          try {
            slide.addImage({ path: imgUrl, x: imgX, y: imgY, w: imgW, h: imgH, sizing: { type: 'cover', w: imgW, h: imgH } });
          } catch(e) {
            console.warn("Could not add image", e);
            slide.addShape(pptx.ShapeType.rect, { x: imgX, y: imgY, w: imgW, h: imgH, fill: { color: 'E2E8F0' } });
            slide.addText('Image Placeholder', { x: imgX, y: imgY, w: imgW, h: imgH, color: '64748B', align: 'center', valign: 'middle' });
          }
        } else {
          slide.addShape(pptx.ShapeType.rect, { x: imgX, y: imgY, w: imgW, h: imgH, fill: { color: 'E2E8F0' } });
          slide.addText('Image Placeholder', { x: imgX, y: imgY, w: imgW, h: imgH, color: '64748B', align: 'center', valign: 'middle' });
        }

        // Title
        if (slideData.slideTitle) {
          slide.addText(stripHtml(slideData.slideTitle), {
            x: textX, y: titleY, w: textW, h: '15%', 
            fontSize: titleFontSize, bold: true, color: titleColor, align: 'left', fontFace: 'Segoe UI',
            valign: 'middle', breakLine: true
          });
        }
        
        // Bullet points
        if (slideData.bulletPoints && Array.isArray(slideData.bulletPoints)) {
          slide.addText(slideData.bulletPoints.map(stripHtml).join('\n'), {
            x: textX, y: bodyY, w: textW, h: '60%',
            fontSize: 16, color: textColor, bullet: { code: '2022' }, align: 'left', valign: 'top', fontFace: 'Segoe UI',
            breakLine: true, lineSpacing: 24
          });
        }
        
        // Speaker notes
        if (slideData.speakerNotes) {
          slide.addNotes(stripHtml(slideData.speakerNotes));
        }
      }
      
      await pptx.writeFile({ fileName: docTitle + ".pptx" });
    } catch (err) {
      console.error(err);
      alert("Error generating PowerPoint file. Please try again.");
    } finally {
      setIsExportingPptx(false);
    }
  };

  // ---- Insert blocks ----
  const handleInsertImage = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e: any) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        document.execCommand("insertHTML", false,
          `<img src="${reader.result}" style="max-width:100%;display:block;margin:12px auto;border-radius:4px;" />`
        );
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  const handleInsertTable = () => {
    const tableHTML = `<table style="border-collapse:collapse;width:100%;margin:12px 0;">
      <tr><th style="border:1px solid #999;padding:6px 10px;background:#f0f0f0;">Header 1</th><th style="border:1px solid #999;padding:6px 10px;background:#f0f0f0;">Header 2</th><th style="border:1px solid #999;padding:6px 10px;background:#f0f0f0;">Header 3</th></tr>
      <tr><td style="border:1px solid #999;padding:6px 10px;">Cell 1</td><td style="border:1px solid #999;padding:6px 10px;">Cell 2</td><td style="border:1px solid #999;padding:6px 10px;">Cell 3</td></tr>
      <tr><td style="border:1px solid #999;padding:6px 10px;">Cell 4</td><td style="border:1px solid #999;padding:6px 10px;">Cell 5</td><td style="border:1px solid #999;padding:6px 10px;">Cell 6</td></tr>
    </table>`;
    document.execCommand("insertHTML", false, tableHTML);
    contentRef.current?.focus();
  };

  const handleInsertDivider = () => {
    document.execCommand("insertHTML", false, '<hr style="border:none;border-top:1px solid #ccc;margin:16px 0;"/>');
    contentRef.current?.focus();
  };

  // ---- Toolbar button component ----
  const ToolbarBtn = ({ onClick, active, title, children }: {
    onClick: () => void; active?: boolean; title: string; children: React.ReactNode;
  }) => (
    <button
      type="button"
      onMouseDown={(e) => { e.preventDefault(); onClick(); }}
      title={title}
      className={`p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors ${active ? "bg-slate-200 dark:bg-slate-700 text-indigo-600" : "text-slate-600 dark:text-slate-400"
        }`}
    >
      {children}
    </button>
  );

  // ---- Recursive JSX renderer ----
  const renderValue = (val: any): React.ReactNode => {
    if (val === null || val === undefined) return null;
    if (typeof val === "string" || typeof val === "number") {
      const text = String(val)
        .replace(/(?:\*|\(|\[)?(?:Prompt|Image Prompt|Image Description|Caption):\s*[^*)\n\r]+(?:\*|\)|\])?/gi, "")
        .replace(/!\[([^\]]*)\]\(([^)]+)\)\s*(?:Prompt|Image Prompt|Description|Caption)?:?\s*[^\n\r<]*/gi, "![]($2)")
        .replace(/^###\s+(.*?)$/gm, "<strong class='font-bold text-slate-900 dark:text-slate-100 text-lg'>$1</strong>")
        .replace(/^##\s+(.*?)$/gm, "<strong class='font-bold text-slate-900 dark:text-slate-100 text-xl'>$1</strong>")
        .replace(/^#\s+(.*?)$/gm, "<strong class='font-bold text-slate-900 dark:text-slate-100 text-2xl'>$1</strong>")
        .replace(/^[-*]\s+(.*?)$/gm, "&bull; $1")
        .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, "<img src='$2' alt='' class='max-w-full h-auto rounded-lg shadow-sm my-4 border border-slate-200 dark:border-slate-700 mx-auto block' />")
        .replace(/\*\*(.*?)\*\*/g, "<strong class='font-semibold text-slate-900 dark:text-slate-100'>$1</strong>")
        .replace(/\*(.*?)\*/g, "<em class='text-slate-800 dark:text-slate-200'>$1</em>")
        .replace(/\n/g, "<br />");
      return <div className="mb-3 text-slate-700 dark:text-slate-300 leading-relaxed text-[15px]" dangerouslySetInnerHTML={{ __html: text }} />;
    }
    if (Array.isArray(val)) {
      return (
        <ul className="list-disc pl-5 mb-4 space-y-2 text-slate-700 dark:text-slate-300 text-[15px]">
          {val.map((item, idx) => (
            <li key={idx} className="pl-1 marker:text-slate-300 dark:marker:text-slate-600">{renderValue(item)}</li>
          ))}
        </ul>
      );
    }
    if (typeof val === "object") {
      return (
        <div className="mt-3 space-y-4">
          {Object.entries(val).map(([k, v]) => {
            if (isStudentMode && (k === 'answerKey' || k === 'howToSolve')) return null;
            if (k === 'analyticRubric' && Array.isArray(v)) {
              return (
                <div key={k} className="mb-6 print-page-break">
                  <h4 className="text-[12px] uppercase tracking-widest font-bold text-indigo-600 dark:text-indigo-400 mb-2">4-Point Analytic Assessment Rubric</h4>
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-lg shadow-sm">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700">
                          <th className="p-3 font-bold border-r border-slate-200 dark:border-slate-700 w-1/5">Criteria</th>
                          <th className="p-3 font-bold border-r border-slate-200 dark:border-slate-700 w-1/5 text-emerald-600 dark:text-emerald-400">Exemplary (4 Points)</th>
                          <th className="p-3 font-bold border-r border-slate-200 dark:border-slate-700 w-1/5 text-blue-600 dark:text-blue-400">Proficient (3 Points)</th>
                          <th className="p-3 font-bold border-r border-slate-200 dark:border-slate-700 w-1/5 text-amber-600 dark:text-amber-400">Developing (2 Points)</th>
                          <th className="p-3 font-bold text-rose-600 dark:text-rose-400 w-1/5">Needs Improvement (1 Point)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {v.map((row: any, i: number) => (
                          <tr key={i} className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/50">
                            <td className="p-3 font-semibold text-slate-800 dark:text-slate-200 border-r border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30">{row.criteria}</td>
                            <td className="p-3 text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-700">{row.exemplary}</td>
                            <td className="p-3 text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-700">{row.proficient}</td>
                            <td className="p-3 text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-700">{row.developing}</td>
                            <td className="p-3 text-slate-600 dark:text-slate-300">{row.needsImprovement}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            }

            const isPageBreakSection = k === 'studentHandoutsAndWorksheets' || k === 'answerKey';
            return (
              <SectionBlock 
                key={k} 
                sectionKey={k} 
                className={isPageBreakSection ? "print-page-break" : ""}
                onInsertImage={handleInsertImage} 
                onInsertTable={handleInsertTable} 
                onInsertDivider={handleInsertDivider}
                onRefineSection={onRefineSection}
              >
                <div className="mb-3">
                  <h4 className="text-[12px] uppercase tracking-widest font-bold text-indigo-600 dark:text-indigo-400 mb-1.5">{formatKey(k)}</h4>
                  <div className="pl-0">
                    {renderValue(v)}
                  </div>
                </div>
              </SectionBlock>
            );
          })}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="h-full flex flex-col">

      {/* ═══ Top bar: document title + export actions ═══ */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 gap-3 shrink-0">
        <h3 className="font-semibold text-sm text-slate-700 dark:text-slate-300 truncate max-w-[300px]">
          {data.title || "Generated Document"}
        </h3>
        <div className="flex flex-wrap gap-1.5">
          <Button
            variant={isStudentMode ? "default" : "outline"}
            size="sm"
            onClick={() => setIsStudentMode(!isStudentMode)}
            className={`text-xs h-8 ${isStudentMode ? "bg-emerald-600 text-white hover:bg-emerald-700 font-semibold" : "text-slate-600 border-slate-200 hover:bg-slate-50"}`}
            title="Hide Answer Keys for Student Handout Printing"
          >
            <EyeOff className="w-3.5 h-3.5 mr-1.5" />
            {isStudentMode ? "Student Mode (Active)" : "Student Mode"}
          </Button>
          <Button variant="outline" size="sm" onClick={handlePrint} className="text-xs h-8 text-rose-600 border-rose-200 hover:bg-rose-50">
            <Printer className="w-3.5 h-3.5 mr-1.5" /> PDF
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportWord} className="text-xs h-8 text-blue-600 border-blue-200 hover:bg-blue-50">
            <Download className="w-3.5 h-3.5 mr-1.5" /> Word
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportTxt} className="text-xs h-8 text-emerald-600 border-emerald-200 hover:bg-emerald-50">
            <FileText className="w-3.5 h-3.5 mr-1.5" /> TXT
          </Button>
          {localData.slides && (
            <div className="flex items-center shadow-sm rounded-md">
              <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 mr-3 cursor-pointer">
                <input type="checkbox" checked={includeImages} onChange={(e) => setIncludeImages(e.target.checked)} className="rounded border-slate-300" />
                Include AI Images
              </label>
              <select
                value={pptxTemplate}
                onChange={(e) => {
                  setPptxTemplate(e.target.value);
                  setCustomColors({ bg: '', title: '', text: '' });
                }}
                disabled={isExportingPptx}
                className="text-xs h-8 pl-2 pr-6 rounded-l-md border border-orange-200 bg-orange-50 text-orange-800 focus:outline-none appearance-none disabled:opacity-50"
                style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'currentColor\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'%3E%3C/polyline%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 6px center' }}
              >
                <option value="professional">Professional</option>
                <option value="colorful">Colorful</option>
                <option value="kids">Kids Friendly</option>
                <option value="dark">Dark Mode</option>
                <option value="minimalist">Minimalist</option>
                <option value="creative">Creative</option>
                <option value="modern-business">Modern Business (Teal)</option>
                <option value="medical">Medical / Health (Cyan)</option>
                <option value="corporate">Corporate (Dark/Red)</option>
                <option value="creative-agency">Creative Agency (Pink)</option>
              </select>
              <Button 
                variant="outline" 
                size="sm" 
                disabled={isExportingPptx}
                onClick={handleExportPptx} 
                className="text-xs h-8 text-orange-600 border-orange-200 border-l-0 rounded-l-none hover:bg-orange-100 font-semibold bg-orange-50/50 disabled:opacity-50"
              >
                {isExportingPptx ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Download className="w-3.5 h-3.5 mr-1.5" />}
                {isExportingPptx ? "Exporting..." : "PPTX"}
              </Button>
            </div>
          )}
          <Button variant="outline" size="sm" onClick={handleCopy} className="text-xs h-8 text-slate-600 border-slate-200">
            <Copy className="w-3.5 h-3.5 mr-1.5" /> Copy
          </Button>
        </div>
      </div>

      {/* ═══ Formatting Toolbar ═══ */}
      <div className="flex items-center gap-0.5 px-4 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 overflow-x-auto shrink-0" onMouseDown={(e) => e.preventDefault()}>

        {/* Block type selector */}
        <select
          className="text-xs h-7 px-2 pr-6 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 mr-1 cursor-pointer"
          onMouseDown={(e) => e.stopPropagation()}
          onChange={(e) => { setBlockType(e.target.value); e.target.value = ""; }}
          defaultValue=""
        >
          <option value="" disabled>¶ Paragraph</option>
          <option value="p">Normal Text</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
          <option value="blockquote">Quote</option>
        </select>

        <div className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        {/* Text formatting */}
        <ToolbarBtn onClick={() => execCmd("bold")} active={activeFormats.bold} title="Bold">
          <Bold className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("italic")} active={activeFormats.italic} title="Italic">
          <Italic className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("underline")} active={activeFormats.underline} title="Underline">
          <Underline className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("strikeThrough")} active={activeFormats.strikeThrough} title="Strikethrough">
          <Strikethrough className="w-4 h-4" />
        </ToolbarBtn>

        <div className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        {/* Text color */}
        <div className="relative">
          <label title="Text Color" onMouseDown={(e) => e.stopPropagation()} className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer flex items-center text-slate-600 dark:text-slate-400">
            <span className="text-sm font-bold mr-0.5">A</span>
            <ChevronDown className="w-3 h-3" />
            <input
              type="color"
              className="absolute opacity-0 w-0 h-0"
              onChange={(e) => execCmd("foreColor", e.target.value)}
            />
          </label>
        </div>

        <div className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        {/* Alignment */}
        <ToolbarBtn onClick={() => execCmd("justifyLeft")} active={activeFormats.justifyLeft} title="Align Left">
          <AlignLeft className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("justifyCenter")} active={activeFormats.justifyCenter} title="Align Center">
          <AlignCenter className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("justifyRight")} active={activeFormats.justifyRight} title="Align Right">
          <AlignRight className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("justifyFull")} active={activeFormats.justifyFull} title="Justify">
          <AlignJustify className="w-4 h-4" />
        </ToolbarBtn>

        <div className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        {/* Lists */}
        <ToolbarBtn onClick={() => execCmd("insertUnorderedList")} active={activeFormats.insertUnorderedList} title="Bullet List">
          <List className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("insertOrderedList")} active={activeFormats.insertOrderedList} title="Numbered List">
          <ListOrdered className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("indent")} title="Indent">
          <span className="text-xs font-mono">→</span>
        </ToolbarBtn>
        <ToolbarBtn onClick={() => execCmd("outdent")} title="Outdent">
          <span className="text-xs font-mono">←</span>
        </ToolbarBtn>

        <div className="w-px h-5 bg-slate-300 dark:bg-slate-600 mx-1" />

        {/* Add block dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowAddBlockMenu(showAddBlockMenu ? null : "toolbar")}
            className="flex items-center gap-1 px-2 py-1 rounded text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950 border border-indigo-200 dark:border-indigo-800"
          >
            <Plus className="w-3.5 h-3.5" /> Add Block
          </button>
          {showAddBlockMenu === "toolbar" && (
            <div className="fixed mt-1 w-52 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl py-1" style={{ zIndex: 9999 }}>
              <button type="button" onClick={() => { handleInsertImage(); setShowAddBlockMenu(null); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                <ImagePlus className="w-4 h-4 text-indigo-500" />
                <div className="text-left"><div className="font-medium">Image</div><div className="text-xs text-slate-400">Upload or embed an image</div></div>
              </button>
              <button type="button" onClick={() => { handleInsertTable(); setShowAddBlockMenu(null); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                <Table className="w-4 h-4 text-indigo-500" />
                <div className="text-left"><div className="font-medium">Table</div><div className="text-xs text-slate-400">Table with editable cells</div></div>
              </button>
              <button type="button" onClick={() => { handleInsertDivider(); setShowAddBlockMenu(null); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
                <Minus className="w-4 h-4 text-indigo-500" />
                <div className="text-left"><div className="font-medium">Divider</div><div className="text-xs text-slate-400">Horizontal separator line</div></div>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ═══ Editable Document Content ═══ */}
      <div
        id="document-content"
        ref={contentRef}
        className={`flex-1 overflow-y-auto px-12 py-10 bg-white dark:bg-slate-950 outline-none text-slate-800 dark:text-slate-200 relative ${slidesArray ? 'bg-slate-50 dark:bg-slate-900' : ''}`}
        contentEditable={!slidesArray}
        suppressContentEditableWarning={true}
        onKeyUp={updateActiveFormats}
        onMouseUp={updateActiveFormats}
        onClick={() => setShowAddBlockMenu(null)}
        style={{ fontFamily: "'Segoe UI', Calibri, Arial, sans-serif", fontSize: "11pt", lineHeight: "1.7" }}
      >
        {slidesArray ? (
          <div className="max-w-5xl mx-auto" contentEditable={false}>
            {/* Theme controls */}
            <div className="flex flex-wrap gap-4 mb-8 bg-white dark:bg-slate-800 p-4 rounded-lg shadow-sm items-center border border-slate-200 dark:border-slate-700">
               <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Live Slide Editor</span>
               <div className="w-px h-5 bg-slate-300 dark:bg-slate-600" />
               <label className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-2">Bg: <input type="color" className="w-6 h-6 p-0 border-0 rounded cursor-pointer" value={activeTheme.bgColor} onChange={e => setCustomColors(prev => ({...prev, bg: e.target.value}))}/></label>
               <label className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-2">Title: <input type="color" className="w-6 h-6 p-0 border-0 rounded cursor-pointer" value={activeTheme.titleColor} onChange={e => setCustomColors(prev => ({...prev, title: e.target.value}))}/></label>
               <label className="text-xs font-medium text-slate-600 dark:text-slate-400 flex items-center gap-2">Text: <input type="color" className="w-6 h-6 p-0 border-0 rounded cursor-pointer" value={activeTheme.textColor} onChange={e => setCustomColors(prev => ({...prev, text: e.target.value}))}/></label>
               <Button variant="ghost" size="sm" className="h-7 text-xs ml-auto" onClick={() => setCustomColors({bg: '', title: '', text: ''})}>Reset Colors</Button>
            </div>

            <div className="space-y-10">
              {slidesArray.map((slide: any, idx: number) => {
                const query = encodeURIComponent(`${localData.title || ''} ${slide.slideTitle || ''} illustration presentation`.trim().substring(0, 100));
                const imgUrl = `https://image.pollinations.ai/prompt/${query}?width=800&height=600&nologo=true`;

                const handleUpdateSlide = (field: string, val: any) => {
                  const newSlides = [...slidesArray];
                  newSlides[idx] = { ...newSlides[idx], [field]: val };
                  
                  let updatedData = { ...localData };
                  if (localData.slides) updatedData.slides = newSlides;
                  else if (localData.Slides) updatedData.Slides = newSlides;
                  else if (localData.presentationSlides) updatedData.presentationSlides = newSlides;
                  else {
                    const arrayKey = Object.keys(localData).find(k => Array.isArray(localData[k]) && localData[k].length > 0 && typeof localData[k][0] === 'object');
                    if (arrayKey) updatedData[arrayKey] = newSlides;
                  }
                  
                  setLocalData(updatedData);
                };

                return (
                  <div key={idx} className="relative group">
                    <div className="absolute -left-10 top-0 text-slate-400 font-bold text-xl">{idx + 1}</div>
                    
                    {/* Presentation Slide View */}
                    <div className="aspect-[16/9] w-full relative rounded-xl overflow-hidden shadow-xl border border-slate-300 dark:border-slate-700 transition-all" style={{ backgroundColor: activeTheme.bgColor }}>
                      
                      {/* Shapes */}
                      {pptxTemplate === 'professional' && <div className="absolute left-0 top-0 bottom-0 w-[5%] bg-[#1877F2]" />}
                      {pptxTemplate === 'colorful' && (
                          <>
                            <div className="absolute -left-[10%] -top-[20%] w-[40%] h-[60%] rounded-full bg-[#FBCFE8] opacity-50" />
                            <div className="absolute left-[80%] top-[70%] w-[30%] h-[50%] rounded-full bg-[#F9A8D4] opacity-50" />
                          </>
                      )}
                      {pptxTemplate === 'kids' && <div className="absolute left-0 bottom-0 w-full h-[15%] bg-[#FCD34D]" />}
                      {pptxTemplate === 'dark' && <div className="absolute left-[5%] bottom-[5%] w-[90%] h-[2%] bg-[#38BDF8]" />}
                      {pptxTemplate === 'creative' && <div className="absolute left-0 top-0 bottom-0 w-[50%] bg-[#E0E7FF]" />}
                      {pptxTemplate === 'modern-business' && (
                        <>
                          <div className="absolute left-0 top-0 bottom-0 w-[25%] bg-[#0F766E]" />
                          <div className="absolute left-[25%] bottom-0 w-[75%] h-[20%] bg-[#14B8A6]" />
                        </>
                      )}
                      {pptxTemplate === 'medical' && (
                        <>
                          <div className="absolute left-0 top-[10%] w-full h-[15%] bg-[#0284C7]" />
                          <div className="absolute left-0 bottom-[0%] w-full h-[15%] bg-[#38BDF8]" />
                        </>
                      )}
                      {pptxTemplate === 'corporate' && (
                        <>
                          <div className="absolute left-[5%] top-[5%] w-[90%] h-[90%] bg-[#262626]" />
                          <div className="absolute left-0 bottom-0 w-full h-[5%] bg-[#EF4444]" />
                        </>
                      )}
                      {pptxTemplate === 'creative-agency' && (
                        <>
                          <div className="absolute -left-[10%] -top-[10%] w-[40%] h-[60%] rounded-full bg-[#F0ABFC] opacity-70" />
                          <div className="absolute right-0 top-0 w-[15%] h-full bg-[#D946EF]" />
                        </>
                      )}

                      {/* Image */}
                      {includeImages ? (
                        pptxTemplate === 'creative' ? (
                            <img src={imgUrl} className="absolute right-0 top-0 w-[50%] h-full object-cover" alt="Slide Art" />
                        ) : pptxTemplate === 'modern-business' ? (
                            <img src={imgUrl} className="absolute right-[5%] top-[10%] w-[35%] h-[65%] object-cover shadow-lg" alt="Slide Art" />
                        ) : pptxTemplate === 'creative-agency' ? (
                            <img src={imgUrl} className="absolute right-[20%] top-[20%] w-[35%] h-[60%] object-cover rounded-xl shadow-xl" alt="Slide Art" />
                        ) : (pptxTemplate === 'professional' || pptxTemplate === 'dark' || pptxTemplate === 'corporate') ? (
                            <img src={imgUrl} className="absolute right-[5%] top-[20%] w-[35%] h-[60%] object-cover rounded-2xl shadow-lg" alt="Slide Art" />
                        ) : (
                            <img src={imgUrl} className="absolute right-[5%] top-[20%] w-[30%] h-[40%] object-cover shadow-md" alt="Slide Art" />
                        )
                      ) : (
                        <div className={`absolute border-2 border-dashed border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 flex items-center justify-center ${
                             pptxTemplate === 'creative' ? 'right-0 top-0 w-[50%] h-full' :
                             pptxTemplate === 'modern-business' ? 'right-[5%] top-[10%] w-[35%] h-[65%] shadow-lg' :
                             pptxTemplate === 'creative-agency' ? 'right-[20%] top-[20%] w-[35%] h-[60%] rounded-xl shadow-xl' :
                             (pptxTemplate === 'professional' || pptxTemplate === 'dark' || pptxTemplate === 'corporate') ? 'right-[5%] top-[20%] w-[35%] h-[60%] rounded-2xl shadow-lg' :
                             'right-[5%] top-[20%] w-[30%] h-[40%] shadow-md'
                         }`}>
                           <span className="text-slate-400 font-medium text-sm">Image Placeholder</span>
                         </div>
                      )}

                      {/* Text Overlays */}
                      <div className="absolute inset-0 p-8 md:p-12 flex flex-col z-10" 
                           style={{ 
                             left: (pptxTemplate === 'professional' || pptxTemplate === 'corporate') ? '5%' : pptxTemplate === 'modern-business' ? '25%' : '0', 
                             top: pptxTemplate === 'medical' ? '20%' : '0',
                             width: pptxTemplate === 'creative' ? '50%' : pptxTemplate === 'modern-business' ? '40%' : pptxTemplate === 'creative-agency' ? '65%' : '60%' 
                           }}>
                          <input 
                            value={slide.slideTitle || ''} 
                            onChange={(e) => handleUpdateSlide('slideTitle', e.target.value)}
                            style={{ color: activeTheme.titleColor }}
                            className="bg-transparent text-3xl md:text-4xl font-bold border-none outline-none focus:ring-2 ring-indigo-500/50 rounded px-2 -ml-2"
                            placeholder="Slide Title..."
                          />
                          <textarea 
                            value={slide.bulletPoints ? slide.bulletPoints.join('\n') : ''}
                            onChange={(e) => handleUpdateSlide('bulletPoints', e.target.value.split('\n'))}
                            style={{ color: activeTheme.textColor }}
                            className="bg-transparent text-lg md:text-xl flex-1 mt-6 resize-none border-none outline-none focus:ring-2 ring-indigo-500/50 rounded px-2 -ml-2 leading-relaxed whitespace-pre-wrap"
                            placeholder="• Bullet point 1&#10;• Bullet point 2"
                          />
                      </div>
                    </div>

                    {/* Speaker Notes */}
                    <div className="mt-3 bg-white dark:bg-slate-800 p-4 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm relative">
                      <div className="font-bold mb-2 text-xs uppercase tracking-wider text-slate-500 flex justify-between">
                        Speaker Notes
                        <button onClick={() => {
                          const newSlides = slidesArray.filter((_: any, i: number) => i !== idx);
                          let updatedData = { ...localData };
                          if (localData.slides) updatedData.slides = newSlides;
                          else if (localData.Slides) updatedData.Slides = newSlides;
                          else if (localData.presentationSlides) updatedData.presentationSlides = newSlides;
                          else {
                            const arrayKey = Object.keys(localData).find(k => Array.isArray(localData[k]) && localData[k].length > 0 && typeof localData[k][0] === 'object');
                            if (arrayKey) updatedData[arrayKey] = newSlides;
                          }
                          setLocalData(updatedData);
                        }} className="text-red-500 hover:text-red-700 flex items-center gap-1"><Trash2 className="w-3 h-3"/> Delete Slide</button>
                      </div>
                      <textarea 
                        value={slide.speakerNotes || ''}
                        onChange={(e) => handleUpdateSlide('speakerNotes', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-900 rounded resize-none border-none outline-none focus:ring-1 ring-indigo-500 p-3 text-sm text-slate-700 dark:text-slate-300 h-24"
                        placeholder="Write your speaker notes here..."
                      />
                    </div>
                  </div>
                );
              })}
              
              <Button 
                variant="outline" 
                className="w-full h-14 border-dashed border-2 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20"
                onClick={() => {
                  const newSlides = [...slidesArray, { slideTitle: "New Slide", bulletPoints: ["New Point"], speakerNotes: "" }];
                  let updatedData = { ...localData };
                  if (localData.slides) updatedData.slides = newSlides;
                  else if (localData.Slides) updatedData.Slides = newSlides;
                  else if (localData.presentationSlides) updatedData.presentationSlides = newSlides;
                  else {
                    const arrayKey = Object.keys(localData).find(k => Array.isArray(localData[k]) && localData[k].length > 0 && typeof localData[k][0] === 'object');
                    if (arrayKey) updatedData[arrayKey] = newSlides;
                  }
                  setLocalData(updatedData);
                }}
              >
                <Plus className="w-5 h-5 mr-2" /> Add New Slide
              </Button>
            </div>
          </div>
        ) : (
          null /* Content is injected via ref in useEffect — see buildDocumentHTML */
        )}
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════
// SectionBlock — wraps each section with hover controls
// ═══════════════════════════════════════════════════
function SectionBlock({ sectionKey, className, children, onInsertImage, onInsertTable, onInsertDivider, onRefineSection }: {
  sectionKey: string;
  className?: string;
  children: React.ReactNode;
  onInsertImage: () => void;
  onInsertTable: () => void;
  onInsertDivider: () => void;
  onRefineSection?: (prompt: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  const handleDelete = () => {
    if (sectionRef.current) {
      sectionRef.current.remove();
    }
  };

  const handleMoveUp = () => {
    if (sectionRef.current && sectionRef.current.previousElementSibling) {
      sectionRef.current.parentNode?.insertBefore(sectionRef.current, sectionRef.current.previousElementSibling);
    }
  };

  const handleMoveDown = () => {
    if (sectionRef.current && sectionRef.current.nextElementSibling) {
      sectionRef.current.parentNode?.insertBefore(sectionRef.current.nextElementSibling, sectionRef.current);
    }
  };

  const insertAtEnd = (callback: () => void) => {
    if (sectionRef.current) {
      const range = document.createRange();
      const sel = window.getSelection();
      range.selectNodeContents(sectionRef.current);
      range.collapse(false);
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
    callback();
    setMenuOpen(false);
  };

  return (
    <div
      ref={sectionRef}
      id={`section-${sectionKey}`}
      className={className}
      style={{ marginBottom: "4px", position: "relative" }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setMenuOpen(false); }}
    >
      {children}

      {/* ─── Hover bar between sections ─── */}
      <div
        data-no-export="true"
        contentEditable={false}
        className={`transition-opacity duration-150 ${hovered || menuOpen ? "opacity-100" : "opacity-0"}`}
        style={{ position: "relative", height: "32px", display: "flex", alignItems: "center", justifyContent: "center", margin: "4px 0", userSelect: "none" }}
      >
        {/* Faint line */}
        <div style={{ position: "absolute", left: 0, right: 0, top: "50%", height: "1px", background: "#e2e8f0" }} />

        {/* Controls */}
        <div style={{ position: "relative", zIndex: 10, display: "flex", gap: "6px", background: "#fff", padding: "0 8px" }} className="items-center">
          {/* AI Quick Actions */}
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onRefineSection?.(`Make the section '${formatKey(sectionKey)}' 20% simpler for students to read.`); }}
            title="Make section 20% simpler"
            className="px-2 py-1 rounded border border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100 transition-all text-xs flex items-center gap-1 shadow-sm font-medium"
          >
            <Wand2 className="w-3 h-3 text-purple-600" /> Simplify 20%
          </button>
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onRefineSection?.(`Add 2 more detailed items/questions to the section '${formatKey(sectionKey)}'.`); }}
            title="Add 2 more items to section"
            className="px-2 py-1 rounded border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-all text-xs flex items-center gap-1 shadow-sm font-medium"
          >
            <PlusCircle className="w-3 h-3 text-blue-600" /> +2 Items
          </button>
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onRefineSection?.(`Regenerate the section '${formatKey(sectionKey)}' with fresh creative ideas.`); }}
            title="Regenerate this section"
            className="px-2 py-1 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-all text-xs flex items-center gap-1 shadow-sm font-medium"
          >
            <RefreshCw className="w-3 h-3 text-emerald-600" /> Regenerate
          </button>

          <div className="w-px h-4 bg-slate-200 mx-1" />

          {/* Move Up / Down */}
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleMoveUp(); }}
            title="Move Section Up"
            className="w-6 h-6 flex items-center justify-center rounded border border-slate-300 bg-white text-slate-500 hover:bg-slate-100 transition-all text-xs shadow-sm"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleMoveDown(); }}
            title="Move Section Down"
            className="w-6 h-6 flex items-center justify-center rounded border border-slate-300 bg-white text-slate-500 hover:bg-slate-100 transition-all text-xs shadow-sm"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {/* + button */}
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); setMenuOpen(!menuOpen); }}
            title="Add Block"
            className="w-6 h-6 flex items-center justify-center rounded border border-slate-300 bg-white text-slate-500 hover:bg-indigo-50 hover:text-indigo-600 hover:border-indigo-300 transition-all text-sm shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          {/* Delete button */}
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDelete(); }}
            title="Delete Section"
            className="w-6 h-6 flex items-center justify-center rounded border border-slate-300 bg-white text-slate-400 hover:bg-red-50 hover:text-red-500 hover:border-red-300 transition-all text-sm shadow-sm"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Dropdown menu */}
        {menuOpen && (
          <div
            className="absolute left-1/2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-2xl py-1.5 w-56"
            style={{ zIndex: 9999, top: "32px", transform: "translateX(-50%)" }}
          >
            <p className="px-4 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Media</p>
            <button type="button" onClick={() => insertAtEnd(onInsertImage)}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
              <ImagePlus className="w-4 h-4 text-indigo-500" />
              <div className="text-left"><div className="font-medium">Image</div><div className="text-[11px] text-slate-400">Upload or embed an image</div></div>
            </button>
            <div className="my-1 border-t border-slate-100 dark:border-slate-700" />
            <p className="px-4 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Technical</p>
            <button type="button" onClick={() => insertAtEnd(onInsertTable)}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
              <Table className="w-4 h-4 text-indigo-500" />
              <div className="text-left"><div className="font-medium">Table</div><div className="text-[11px] text-slate-400">Table with editable cells</div></div>
            </button>
            <div className="my-1 border-t border-slate-100 dark:border-slate-700" />
            <p className="px-4 py-1 text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Basic Blocks</p>
            <button type="button" onClick={() => insertAtEnd(onInsertDivider)}
              className="w-full flex items-center gap-3 px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700">
              <Minus className="w-4 h-4 text-indigo-500" />
              <div className="text-left"><div className="font-medium">Divider</div><div className="text-[11px] text-slate-400">Horizontal separator line</div></div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

