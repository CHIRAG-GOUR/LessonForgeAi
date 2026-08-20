# LessonForge AI

LessonForge AI is an educational curriculum architect and master teacher platform powered by Next.js, Google Gemini, and Firebase.

---

## 🌟 Key Features

- **11 Professional Teaching Tools**:
  1. **Lesson Forge**: Comprehensive 5E lesson planning with custom blueprint support and embedded diagrams.
  2. **Assessment Studio**: Tests, quizzes, and practice papers with automatic mark distribution and question diagrams.
  3. **Project Based Learning (PBL)**: In-depth inquiry units, engineering blueprints, and showcase models.
  4. **Worksheet Generator**: Differentiated worksheets with diagrams, puzzles, and full answer keys.
  5. **Presentation Builder (Pro)**: Slide outline generator with dynamic layouts, themes, and slide visuals.
  6. **Academic Content**: Rigorous reading passages, stories, and textbook pages across all grade levels.
  7. **Rubric Builder**: 4-point analytic rubric matrices evaluating student mastery.
  8. **Unit Plan Generator**: Multi-week scope, sequence, and pacing guides.
  9. **Differentiated Instruction**: Tiered learning activities tailored for all learner types.
  10. **Vocabulary Builder**: Contextual word lists, student-friendly definitions, and examples.
  11. **Classroom Management & Routines**: Procedure charts, behavior rubrics, and transition routines.

- **High-Definition Visual Generation Engine**:
  - Uses `gemini-3.1-flash-lite-image` to generate textbook-grade educational diagrams, charts, and illustrations on demand.
  - Saved and cached in Firebase Storage and Firestore Shared Asset Vault with exact SHA-256 hash matching.
  - Multi-image support: Allows users to specify any number of images in any section.
  - Zero duplicate images guarantee with active document URL exclusion.

- **Clean Document Engine**:
  - Auto-sanitizes raw markdown tags from headers, navigation bars, and export files.
  - Real-time WYSIWYG editing, student/teacher mode toggle, and instant export to DOCX, PDF, and PPTX.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation
```bash
npm install
```

### Development
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to access the application.

### Production Build
```bash
npm run build
npm start
```

---

## 🛠️ Tech Stack
- **Framework**: Next.js 16 (Turbopack, App Router)
- **AI Models**: Google Gemini (`gemini-2.5-pro`, `gemini-2.5-flash`, `gemini-3.1-flash-lite-image`)
- **Database & Storage**: Firebase Authentication, Cloud Firestore, Firebase Storage
- **Styling**: Tailwind CSS, Lucide React
