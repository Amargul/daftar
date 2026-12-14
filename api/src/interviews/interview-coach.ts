// The port: what the interviews feature needs from "something that coaches for an interview".
// No SDK import here. The Gemini code lives in gemini-interview-coach.ts.
import type { InterviewKind, QuestionCategory } from './interview-kinds.js';

/** The token Nest uses to inject the coach. */
export const INTERVIEW_COACH = 'INTERVIEW_COACH';

/** Everything the AI may see to prepare questions. Notes and the person's stories are never part of it. */
export type PrepContext = {
  kind: InterviewKind;
  company: string;
  role: string;
  roleSummary: string | null;
  mustHave: Array<{ skill: string; has: boolean }>;
  niceToHave: Array<{ skill: string; has: boolean }>;
};

export type PrepResult = {
  questions: Array<{
    question: string;
    category: QuestionCategory;
    checking: string;
    outline: string;
  }>;
  brushUp: Array<{ skill: string; why: string; tip: string }>;
  askThem: string[];
  aiModel: string;
};

/** One practice answer to review. Contact details are removed before it gets here. */
export type PracticeInput = { role: string; question: string; answer: string };

export type PracticeFeedback = {
  strengths: string[];
  missing: string[];
  betterAnswer: string;
  aiModel: string;
};

export interface InterviewCoach {
  prepare(context: PrepContext): Promise<PrepResult>;
  review(input: PracticeInput): Promise<PracticeFeedback>;
}
