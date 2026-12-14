import { z } from 'zod';
import { INTERVIEW_KINDS } from './interview-kinds.js';

// POST /applications/:id/interview-prep. The type defaults to the next interview's type.
export const prepareInterviewSchema = z.strictObject({
  kind: z.enum(INTERVIEW_KINDS).optional(),
});
export type PrepareInterview = z.infer<typeof prepareInterviewSchema>;

// POST /applications/:id/interview-practice. Nothing here is stored.
export const practiceInterviewSchema = z.strictObject({
  question: z.string().trim().min(5).max(300),
  answer: z
    .string()
    .trim()
    .min(20, 'write a little more (at least 20 characters)')
    .max(4000),
});
export type PracticeInterview = z.infer<typeof practiceInterviewSchema>;
