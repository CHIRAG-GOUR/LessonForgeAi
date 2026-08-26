/**
 * The NCERT curriculum map.
 *
 * This is bibliographic structure — which chapters exist, what they are called, what they cover —
 * not textbook content. It exists so a generated document can be anchored to a real chapter
 * instead of relying on the model's recollection of one, which is where wrong chapter numbers and
 * out-of-grade concepts come from.
 *
 * Every entry carries its `verified` state. An unverified entry is still useful for steering the
 * model, but must never be shown to a teacher as fact — a wrong chapter number printed on a
 * lesson plan is worse than no chapter number at all.
 */

export type NcertClass = 6 | 7 | 8 | 9 | 10 | 11 | 12;

export type NcertSubject =
  // Middle school and science stream
  | 'Science'
  | 'Physics'
  | 'Chemistry'
  | 'Biology'
  | 'Mathematics'
  | 'Social Science'
  | 'History'
  | 'Geography'
  | 'Political Science'
  | 'Civics'
  | 'Economics'
  | 'English'
  | 'Hindi'
  // Commerce stream (Classes 11–12)
  | 'Accountancy'
  | 'Business Studies'
  // Humanities stream (Classes 11–12)
  | 'Sociology'
  | 'Psychology'
  | 'Philosophy'
  | 'Fine Arts'
  | 'Home Science';

export interface NcertChapter {
  /** 1-based chapter number as printed in the book. */
  number: number;
  /** Chapter title exactly as printed. */
  title: string;
  /** Numbered sections within the chapter, in order, where known. */
  sections?: string[];
  /** Terms the chapter introduces — the vocabulary a teacher expects to see used. */
  keyTerms?: string[];
  /** What a student should be able to do after the chapter. */
  learningOutcomes?: string[];
}

export interface NcertBook {
  class: NcertClass;
  subject: NcertSubject;
  /** Book title where the subject spans several (e.g. "Our Pasts III" for Class 8 History). */
  bookTitle?: string;
  chapters: NcertChapter[];
  /**
   * Whether a human has checked this book against the printed contents page.
   *
   * The map is drafted by a model and then verified. Drafting is fast and mostly right; the
   * residue of "mostly" is exactly the sort of error that reads as authoritative on a printed
   * lesson plan, so the two states are kept distinct and the resolver treats them differently.
   */
  verified: boolean;
  /** Where this entry came from, so a correction can be traced. */
  source?: string;
}

/** A chapter located within the map, with enough context to build a prompt. */
export interface ResolvedChapter {
  class: NcertClass;
  subject: NcertSubject;
  bookTitle?: string;
  chapter: NcertChapter;
  verified: boolean;
  /** 0–1. How strongly the teacher's topic matched this chapter. */
  confidence: number;
  /** How the match was made, for logging and for the UI to explain itself. */
  method: 'title' | 'section' | 'keyword' | 'model';
}
