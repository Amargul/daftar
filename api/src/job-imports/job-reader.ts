// The ports of the job import: something that fetches a page, and something that reads a job post's
// text. No SDK or network code here, so the service can be tested with fakes.
import type { FetchedPage } from './safe-fetch.js';

export const PAGE_FETCHER = 'PAGE_FETCHER';
export const JOB_READER = 'JOB_READER';

export interface PageFetcher {
  fetch(url: URL): Promise<FetchedPage>;
}

/** What the AI may see: the job text (contact details already removed) and, for a page, its title and address. */
export type JobText = {
  text: string;
  pageTitle: string | null;
  pageUrl: string | null; // origin and path only, never the query string
};

/** Empty strings from the AI become null here: "not stated in the post". */
export type JobReading = {
  isJobPost: boolean;
  company: string | null;
  role: string | null;
  location: string | null;
  aiModel: string;
};

export interface JobReader {
  read(input: JobText): Promise<JobReading>;
}
