// Interview types and the prep checklist, shared by the schema, the validation and the AI prompt.
export const INTERVIEW_KINDS = ['hr', 'technical', 'final', 'other'] as const;
export type InterviewKind = (typeof INTERVIEW_KINDS)[number];

// One key per checklist item; the web app owns the wording.
export const CHECKLIST_KEYS = [
  'research-company',
  'find-interviewer',
  'prepare-stories',
  'review-gaps',
  'questions-ready',
  'test-setup',
  'cv-open',
] as const;
export type ChecklistKey = (typeof CHECKLIST_KEYS)[number];

export const QUESTION_CATEGORIES = [
  'technical',
  'behavioural',
  'role',
  'company',
] as const;
export type QuestionCategory = (typeof QUESTION_CATEGORIES)[number];
