import { z } from 'zod';

// POST /job-imports: either a link to the job post or the job post's text, never both.
export const importJobSchema = z
  .strictObject({
    url: z.url({ protocol: /^https?$/ }).max(2048).optional(),
    text: z.string().trim().min(50, 'Paste the whole job post (at least 50 characters)').max(20000).optional(),
  })
  .refine((body) => Boolean(body.url) !== Boolean(body.text), 'Send either a url or a text');
export type ImportJob = z.infer<typeof importJobSchema>;
