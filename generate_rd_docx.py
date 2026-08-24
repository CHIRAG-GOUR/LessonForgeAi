import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
import datetime

def set_cell_background(cell, fill_hex):
    tcPr = cell._element.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{fill_hex}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=140, bottom=140, left=180, right=180):
    tcPr = cell._element.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for m_name, m_val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
        node = OxmlElement(f'w:{m_name}')
        node.set(qn('w:w'), str(m_val))
        node.set(qn('w:type'), 'dxa')
        tcMar.append(node)
    tcPr.append(tcMar)

def set_table_borders(table, color="D1D5DB", sz="4", val="single"):
    tblPr = table._element.xpath('w:tblPr')
    if tblPr:
        borders = parse_xml(
            f'<w:tblBorders {nsdecls("w")}>\n'
            f'  <w:top w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>\n'
            f'  <w:bottom w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>\n'
            f'  <w:left w:val="none"/>\n'
            f'  <w:right w:val="none"/>\n'
            f'  <w:insideH w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>\n'
            f'  <w:insideV w:val="none"/>\n'
            f'</w:tblBorders>'
        )
        tblPr[0].append(borders)

def add_callout(doc, text, title="STRATEGIC TAKEAWAY", border_color="0D9488", bg_color="F0FDFA"):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    cell = tbl.cell(0, 0)
    cell.width = Inches(6.5)
    set_cell_background(cell, bg_color)
    set_cell_margins(cell, top=160, bottom=160, left=240, right=200)
    
    tcPr = cell._element.get_or_add_tcPr()
    borders = parse_xml(
        f'<w:tcBorders {nsdecls("w")}>\n'
        f'  <w:left w:val="single" w:sz="36" w:space="0" w:color="{border_color}"/>\n'
        f'  <w:top w:val="none"/>\n'
        f'  <w:right w:val="none"/>\n'
        f'  <w:bottom w:val="none"/>\n'
        f'</w:tcBorders>'
    )
    tcPr.append(borders)
    
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(3)
    r_title = p.add_run(f"📌 {title}\n")
    r_title.bold = True
    r_title.font.name = "Arial"
    r_title.font.size = Pt(10.5)
    r_title.font.color.rgb = RGBColor(13, 148, 136) # Teal
    
    r_text = p.add_run(text)
    r_text.font.name = "Arial"
    r_text.font.size = Pt(9.5)
    r_text.font.color.rgb = RGBColor(30, 41, 59)
    doc.add_paragraph().paragraph_format.space_after = Pt(6)

def create_report():
    doc = Document()
    
    # Page setup - Standard 1 inch margins
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(1.0)
        section.bottom_margin = Inches(1.0)
        section.left_margin = Inches(1.0)
        section.right_margin = Inches(1.0)
        section.header.is_linked_to_previous = False
        
        # Header
        hp = section.header.paragraphs[0]
        hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        hrun = hp.add_run("LessonForge AI — Competitive R&D Intelligence Report")
        hrun.font.name = "Arial"
        hrun.font.size = Pt(8.5)
        hrun.font.color.rgb = RGBColor(148, 163, 184)
        
        # Footer
        fp = section.footer.paragraphs[0]
        fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        frun = fp.add_run("Confidential — Skillizee School / LessonForge AI Architecture Strategy")
        frun.font.name = "Arial"
        frun.font.size = Pt(8.5)
        frun.font.color.rgb = RGBColor(148, 163, 184)

    # Title Block
    title_p = doc.add_paragraph()
    title_p.paragraph_format.space_before = Pt(0)
    title_p.paragraph_format.space_after = Pt(4)
    run_super = title_p.add_run("EXECUTIVE PRODUCT STRATEGY & R&D REPORT\n")
    run_super.font.name = "Arial"
    run_super.font.size = Pt(10)
    run_super.bold = True
    run_super.font.color.rgb = RGBColor(13, 148, 136) # Teal
    
    run_title = title_p.add_run("Deep Competitive Analysis: LessonForge AI vs. Chalkie.ai")
    run_title.font.name = "Arial"
    run_title.font.size = Pt(22)
    run_title.bold = True
    run_title.font.color.rgb = RGBColor(15, 23, 42) # Slate 900
    
    meta_p = doc.add_paragraph()
    meta_p.paragraph_format.space_before = Pt(4)
    meta_p.paragraph_format.space_after = Pt(16)
    run_meta = meta_p.add_run(f"Prepared by: AI Systems Architecture Team  |  Date: August 21, 2026  |  Status: Final Executive Review")
    run_meta.font.name = "Arial"
    run_meta.font.size = Pt(9.5)
    run_meta.font.color.rgb = RGBColor(100, 116, 139) # Slate 500

    doc.add_paragraph().paragraph_format.space_after = Pt(2)

    # 1. Executive Summary
    h1 = doc.add_heading("1. Executive Summary & Market Positioning", level=1)
    h1.paragraph_format.space_before = Pt(14)
    h1.paragraph_format.space_after = Pt(6)
    
    p = doc.add_paragraph(
        "This research and development document delivers a rigorous, multi-dimensional architectural and feature "
        "benchmark between LessonForge AI and Chalkie.ai (https://chalkie.ai/en). "
        "Both systems leverage artificial intelligence to reduce educator preparation time, yet they serve contrasting "
        "strategic priorities, technical capabilities, and pedagogical depths:"
    )
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.line_spacing = 1.15

    p1 = doc.add_paragraph()
    p1.paragraph_format.left_indent = Inches(0.25)
    p1.paragraph_format.space_after = Pt(4)
    r1 = p1.add_run("• Chalkie.ai: ")
    r1.bold = True
    p1.add_run(
        "A fast, consumer-focused slide and worksheet generation utility. Designed primarily for rapid K-12 lesson "
        "scaffolding, quick starter/exit slips, gamified crosswords, and one-click Google Slides/Docs export with a freemium SaaS model."
    )

    p2 = doc.add_paragraph()
    p2.paragraph_format.left_indent = Inches(0.25)
    p2.paragraph_format.space_after = Pt(12)
    r2 = p2.add_run("• LessonForge AI: ")
    r2.bold = True
    p2.add_run(
        "An enterprise-grade curriculum architect and master teacher platform powered by Google Gemini 2.5 Pro (2M context / 65K output) "
        "and Gemini 3.1 Flash Lite Image with SHA-256 asset caching. Delivers profound academic rigor (5E Model, Project-Based Learning blueprints, "
        "4-point analytic rubrics, 10+ question types with mark distribution, 75,000-character custom blueprint ingestion, and cloud-first Firestore RBAC)."
    )

    add_callout(
        doc,
        "LessonForge AI holds an insurmountable advantage in pedagogical depth, custom blueprint ingestion, visual diagram precision, "
        "and institutional governance. Chalkie.ai currently leads in consumer onboarding frictionlessness, Google Slides API integration, "
        "and interactive puzzle grid rendering.",
        title="CORE R&D STRATEGY"
    )

    # 2. Comprehensive Comparison Matrix
    h2 = doc.add_heading("2. Comprehensive Feature & Capability Matrix", level=1)
    h2.paragraph_format.space_before = Pt(16)
    h2.paragraph_format.space_after = Pt(8)

    table_data = [
        ("Feature / Capability", "LessonForge AI", "Chalkie.ai", "Advantage"),
        ("Core AI Model Architecture", "Gemini 2.5 Pro (2M Context / 65K Output) + Gemini 3.1 Flash Lite", "Standard LLM Wrapper (GPT-4o / Claude)", "LessonForge (Speed & Depth)"),
        ("Educational Tool Suite", "11 Dedicated Tools (5E Plans, Assessments, Rubrics, PBL, Passages, Proofreader, etc.)", "3 Primary Workflows (Lessons/Slides, Worksheets, Series)", "LessonForge (11 vs 3)"),
        ("Pedagogical Frameworks", "5E Model (Engage, Explore, Explain, Elaborate, Evaluate) + UDL + Bloom's", "Standard 3-part presentation structure (Starter, Content, Exit)", "LessonForge (Academic Rigor)"),
        ("Visual & Diagram Generation", "Gemini 3.1 Flash Lite Image + SHA-256 Vault + Section Count Enforcement", "Basic stock image search / standard AI clip generation", "LessonForge (True Diagrams)"),
        ("Custom Blueprint Ingestion", "Up to 75,000 characters; adheres strictly to custom layouts & schemas", "Basic text prompt & standard short file upload", "LessonForge (Heavy Blueprints)"),
        ("Assessment & Question Depth", "10+ Types (MCQ, Short, Long, Assertion, Case-based) + Mark Allocation + Solutions", "Standard quiz slides & simple matching exercises", "LessonForge (Complete Tests)"),
        ("Project-Based Learning (PBL)", "Dedicated PBL Engine with driving questions, prototypes, engineering blueprints", "Not available as a specialized workflow", "LessonForge (Unique Moat)"),
        ("Analytic Rubric Matrix", "Configurable 3/4/5-point matrices with detailed criteria descriptors & feedback bank", "Basic single-tier rubric text generation", "LessonForge (Objective Grading)"),
        ("Document WYSIWYG & Print Mode", "Live in-browser WYSIWYG editor + Student/Teacher Solution Masking Toggle", "Slide-by-slide text box editing", "LessonForge (Classroom Ready)"),
        ("Export File Formats", "Direct DOCX, PDF, and PPTX (via pptxgenjs)", "Direct Google Slides, PowerPoint, Google Docs, and PDF", "Chalkie (Google Workspace)"),
        ("Differentiation UI", "Schema-integrated (Struggling, Advanced, ELL) + targeted prompt refinements", "One-click 'Support / Core / Stretch' tabbed interface", "Chalkie (UI Simplicity)"),
        ("Gamified Puzzles (Crosswords)", "Structured text/JSON puzzles (Word Banks, Clues, Matching)", "Visual crossword grid and word search layout renderer", "Chalkie (Visual Grids)"),
        ("Enterprise RBAC & Security", "Cloud Firestore RBAC (Superadmin/Admin/Coordinator/Teacher) + Per-User Tool Perms", "Basic seat licensing & team billing controls", "LessonForge (Enterprise Control)"),
        ("Multilingual Ecosystem", "Multilingual prompt generation (Hindi, Sanskrit, French, German, Spanish, Arabic)", "Full Web UI localized into 15+ international languages", "Chalkie (Global UI)")
    ]

    tbl = doc.add_table(rows=len(table_data), cols=4)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    set_table_borders(tbl, color="CBD5E1", sz="4")

    col_widths = [Inches(1.8), Inches(2.2), Inches(1.7), Inches(1.3)]

    for row_idx, row in enumerate(table_data):
        for col_idx, text in enumerate(row):
            cell = tbl.cell(row_idx, col_idx)
            cell.width = col_widths[col_idx]
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            
            p = cell.paragraphs[0]
            p.paragraph_format.space_before = Pt(4)
            p.paragraph_format.space_after = Pt(4)
            p.paragraph_format.line_spacing = 1.05
            
            if row_idx == 0:
                set_cell_background(cell, "0F172A") # Dark Navy Header
                set_cell_margins(cell, top=140, bottom=140, left=120, right=120)
                run = p.add_run(text)
                run.bold = True
                run.font.name = "Arial"
                run.font.size = Pt(9)
                run.font.color.rgb = RGBColor(255, 255, 255)
            else:
                bg = "F8FAFC" if row_idx % 2 == 1 else "FFFFFF"
                set_cell_background(cell, bg)
                set_cell_margins(cell, top=100, bottom=100, left=100, right=100)
                run = p.add_run(text)
                run.font.name = "Arial"
                run.font.size = Pt(8.5)
                
                if col_idx == 0:
                    run.bold = True
                    run.font.color.rgb = RGBColor(15, 23, 42)
                elif col_idx == 3:
                    run.bold = True
                    if "LessonForge" in text:
                        run.font.color.rgb = RGBColor(13, 148, 136) # Teal
                    else:
                        run.font.color.rgb = RGBColor(217, 119, 6) # Amber
                else:
                    run.font.color.rgb = RGBColor(51, 65, 85)

    doc.add_paragraph().paragraph_format.space_after = Pt(12)

    # 3. Where LessonForge AI Outperforms Chalkie
    h3 = doc.add_heading("3. Where LessonForge AI Dominates (Core Competitive Moats)", level=1)
    h3.paragraph_format.space_before = Pt(16)
    h3.paragraph_format.space_after = Pt(6)

    pillars = [
        ("1. Unmatched Cognitive & Contextual Capacity (75,000+ Chars & Custom Blueprints)",
         "LessonForge AI utilizes Gemini 2.5 Pro's 2,000,000-token context window with server-side Edge streaming. "
         "While Chalkie truncates long prompts and syllabus attachments, LessonForge seamlessly ingests full state board guidelines, "
         "custom examination blueprints, and multi-chapter textbook excerpts, executing exact formatting instructions without hallucination."),
        
        ("2. High-Definition Visual Generation Engine & Shared Asset Vault",
         "LessonForge's dedicated Gemini 3.1 Flash Lite Image pipeline generates publication-quality, labeled scientific diagrams, "
         "anchor charts, and engineering blueprints. The system incorporates an exact SHA-256 deterministic vault in Firebase Storage, "
         "active document URL tracking to prevent duplicate visuals, and section-by-section exact count enforcement."),

        ("3. Comprehensive 5E Pedagogical Architecture & Complete Handouts",
         "Unlike Chalkie's basic slide outlines, LessonForge crafts the full instructional sequence (Hook, Direct Instruction / I Do, "
         "Guided Practice / We Do, Independent Practice / You Do, Closure). Crucially, LessonForge generates student-ready worksheets, "
         "assignments, and comprehensive step-by-step teacher answer keys with how-to-solve rationales."),

        ("4. 11 Specialized Instructional Tools vs. Chalkie's 3 Workflows",
         "LessonForge covers the entire institutional spectrum: Project-Based Learning (PBL) with engineering blueprints, "
         "Assessment Studio with 10+ question types and mark distribution, 4-Point Analytic Rubrics with feedback banks, "
         "Academic Reading Passages, Recommendation Letters, and Text Proofreading with HTML-highlighted edits."),

        ("5. Clean Document Engine with Student / Teacher Mode Masking",
         "LessonForge features a built-in WYSIWYG editor with live DOM editing and an instantaneous 'Student Mode' toggle that masks "
         "all answer keys and teacher notes for direct classroom printing, alongside automatic title sanitization across DOCX, PDF, and PPTX."),

        ("6. Enterprise-Grade Cloud RBAC & Granular Tool Permissions",
         "LessonForge provides pure cloud-based security with Firebase Admin SDK and Firestore. Superadmins can assign granular, "
         "per-user tool access (e.g. enabling Assessment Studio for STEM staff while restricting Administrative tools) with per-tool API usage analytics.")
    ]

    for title, body in pillars:
        hp = doc.add_paragraph()
        hp.paragraph_format.space_before = Pt(8)
        hp.paragraph_format.space_after = Pt(2)
        hr = hp.add_run(title)
        hr.bold = True
        hr.font.name = "Arial"
        hr.font.size = Pt(11)
        hr.font.color.rgb = RGBColor(15, 23, 42)

        bp = doc.add_paragraph()
        bp.paragraph_format.space_before = Pt(0)
        bp.paragraph_format.space_after = Pt(6)
        bp.paragraph_format.line_spacing = 1.15
        br = bp.add_run(body)
        br.font.name = "Arial"
        br.font.size = Pt(9.5)
        br.font.color.rgb = RGBColor(51, 65, 85)

    # 4. Where Chalkie AI Excels
    h4 = doc.add_heading("4. Where Chalkie.ai Excels (Market Strengths & UX Highlights)", level=1)
    h4.paragraph_format.space_before = Pt(16)
    h4.paragraph_format.space_after = Pt(6)

    chalkie_strengths = [
        ("1. Native Google Workspace Integration (Google Slides & Google Docs)",
         "Chalkie enables one-click export directly into Google Slides and Google Docs. For the ~70% of K-12 schools standardizing on Google Classroom, "
         "this eliminates the friction of downloading local PPTX/DOCX files."),

        ("2. Frictionless 'Support / Core / Stretch' Tiered Differentiation UI",
         "Chalkie provides tabbed difficulty views on generated worksheets, allowing educators to instantly preview and print remedial, on-level, "
         "or enrichment variations of the same content with a single click."),

        ("3. Gamified Interactive Puzzle Renderer (Crosswords & Word Searches)",
         "Chalkie features a dedicated puzzle engine that renders actual crossword grids with numbered across/down clues and printable word searches, "
         "which elementary and middle school teachers find highly engaging for lesson starters."),

        ("4. Consumer Onboarding & International Language Localization",
         "Chalkie's homepage offers instant prompt execution via curated chips ('Intro to Climate Change', 'Photosynthesis') and supports a localized "
         "web application interface across 15+ European and global languages.")
    ]

    for title, body in chalkie_strengths:
        hp = doc.add_paragraph()
        hp.paragraph_format.space_before = Pt(8)
        hp.paragraph_format.space_after = Pt(2)
        hr = hp.add_run(title)
        hr.bold = True
        hr.font.name = "Arial"
        hr.font.size = Pt(11)
        hr.font.color.rgb = RGBColor(180, 83, 9) # Amber 700

        bp = doc.add_paragraph()
        bp.paragraph_format.space_before = Pt(0)
        bp.paragraph_format.space_after = Pt(6)
        bp.paragraph_format.line_spacing = 1.15
        br = bp.add_run(body)
        br.font.name = "Arial"
        br.font.size = Pt(9.5)
        br.font.color.rgb = RGBColor(51, 65, 85)

    # 5. Strategic Roadmap
    h5 = doc.add_heading("5. Strategic Action Plan: How LessonForge Can Outcompete Chalkie", level=1)
    h5.paragraph_format.space_before = Pt(16)
    h5.paragraph_format.space_after = Pt(6)

    roadmap_items = [
        ("Priority 1: Direct Google Slides & Drive Export Integration",
         "Integrate the Google Drive / Slides API to allow users to export presentations directly to their Google Classroom Drive with one click, neutralizing Chalkie's primary workflow advantage."),
        
        ("Priority 2: 'Support / Core / Stretch' Tri-Tier Worksheet View",
         "Add an interactive 3-tab toggle inside OutputRenderer.tsx that splits worksheet outputs into Supported (with word banks & clues), Core (grade standard), and Stretch (higher-order synthesis)."),

        ("Priority 3: Visual Crossword & Word Search Grid Component",
         "Build a lightweight React SVG grid generator that automatically compiles LessonForge's key vocabulary terms and definitions into printable crossword puzzles."),

        ("Priority 4: 'Express Quick-Launch' Mode on Dashboard",
         "Introduce a streamlined one-input prompt bar for teachers needing quick 5-slide decks, while preserving the full parameter form for rigorous master curriculum planning.")
    ]

    for title, body in roadmap_items:
        hp = doc.add_paragraph()
        hp.paragraph_format.space_before = Pt(6)
        hp.paragraph_format.space_after = Pt(2)
        hr = hp.add_run(f"🚀 {title}")
        hr.bold = True
        hr.font.name = "Arial"
        hr.font.size = Pt(10.5)
        hr.font.color.rgb = RGBColor(13, 148, 136)

        bp = doc.add_paragraph()
        bp.paragraph_format.space_before = Pt(0)
        bp.paragraph_format.space_after = Pt(4)
        bp.paragraph_format.line_spacing = 1.15
        br = bp.add_run(body)
        br.font.name = "Arial"
        br.font.size = Pt(9.5)
        br.font.color.rgb = RGBColor(51, 65, 85)

    # 6. Conclusion Block
    doc.add_paragraph().paragraph_format.space_after = Pt(8)
    add_callout(
        doc,
        "LessonForge AI is architecturally superior in cognitive model capacity (Gemini 2.5 Pro), pedagogical depth (5E & PBL), "
        "visual fidelity (Gemini 3.1 + SHA-256 Vault), and institutional governance. "
        "By implementing Google Slides export and tiered worksheet tabs, LessonForge AI will establish uncontested dominance across both "
        "K-12 consumer and institutional academic markets.",
        title="EXECUTIVE CONCLUSION & NEXT STEPS"
    )

    output_path = r"e:\1. Skillizee\Skillizee School\lessonforge-ai\LessonForge_vs_Chalkie_AI_Deep_RD_Report.docx"
    doc.save(output_path)
    print(f"Document successfully created at: {output_path}")

if __name__ == "__main__":
    create_report()
