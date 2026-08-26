/**
 * Curriculum anchoring across boards.
 *
 * CBSE and IB are not the same shape and forcing them into one is what makes generated material
 * feel wrong to one set of teachers or the other:
 *
 *  - CBSE follows NCERT textbooks. The unit of work is a numbered chapter in a named book, and a
 *    teacher expects the book's own sequence and vocabulary.
 *  - IB prescribes no textbook at all. The unit of work is a unit in a subject guide, and what a
 *    teacher expects is a key concept, a global context, ATL skills and criterion-based
 *    assessment written with the right command terms.
 *
 * Both resolve to a `CurriculumAnchor`, so the generation pipeline handles one thing while each
 * board keeps the structure it actually has.
 */

export type Board = 'CBSE' | 'IB';

/** Grades this app covers. IB spans these as MYP years 1–5 and DP years 1–2. */
export type GradeLevel = 6 | 7 | 8 | 9 | 10 | 11 | 12;

/** What a resolved curriculum position gives the generation pipeline. */
export interface CurriculumAnchor {
  board: Board;
  /** Human-readable position, e.g. "NCERT Class 7 Science, Chapter 1: Nutrition in Plants". */
  label: string;
  /** The block injected into the model prompt. */
  promptContext: string;
  /**
   * Whether a teacher has checked this entry against the published source.
   * Unverified entries steer vocabulary and scope but are never cited as fact.
   */
  verified: boolean;
  /** 0–1 confidence in the match. */
  confidence: number;
  /** How the match was made, for logging and for the UI to explain itself. */
  method: 'title' | 'section' | 'keyword' | 'model';
}

// ─────────────────────────────────────────────────────────────────────────────
// IB
// ─────────────────────────────────────────────────────────────────────────────

/** MYP covers roughly grades 6–10; DP covers 11–12. */
export type IbProgramme = 'MYP' | 'DP';

/** DP subjects are taught at one of two levels; MYP has no such split. */
export type IbLevel = 'SL' | 'HL';

export interface IbUnit {
  /** Position in the guide, where the guide numbers them. */
  number?: number;
  title: string;
  /**
   * MYP: the single key concept the unit is built on — Change, Systems, Relationships and so on.
   * A unit without one is not an MYP unit, which is why teachers notice when it is missing.
   */
  keyConcept?: string;
  /** MYP: the more specific concepts the subject contributes. */
  relatedConcepts?: string[];
  /** MYP: which of the six global contexts frames the inquiry. */
  globalContext?: string;
  /** DP: the syllabus topics and sub-topics this unit covers. */
  topics?: string[];
  /** Approaches to Learning skills the unit develops. */
  atlSkills?: string[];
  /** MYP criteria A–D, or the DP assessment objectives. */
  assessmentCriteria?: string[];
  /** The verbs assessment is written with — analyse, evaluate, justify. */
  commandTerms?: string[];
}

export interface IbSubjectGuide {
  programme: IbProgramme;
  /** Grade range this guide serves, so a teacher's year maps onto it. */
  gradeFrom: GradeLevel;
  gradeTo: GradeLevel;
  /** MYP subject group, or DP group number and name. */
  group: string;
  subject: string;
  level?: IbLevel;
  units: IbUnit[];
  verified: boolean;
  source?: string;
}
