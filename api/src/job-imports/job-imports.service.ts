import {
  BadGatewayException,
  BadRequestException,
  GatewayTimeoutException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common';
import { aiErrorToHttp } from '../ai/ai-http.js';
import { redactContactDetails } from '../messages/redact.js';
import { clipDescription, findJobPosting, pageText, pageTitle, type PostingFields } from './job-page.js';
import type { ImportJob } from './job-imports.dto.js';
import { JOB_READER, PAGE_FETCHER, type JobReader, type JobReading, type PageFetcher } from './job-reader.js';
import { checkUrl, PageFetchError, type FetchedPage, type PageFetchErrorCode } from './safe-fetch.js';

export const IMPORT_FIELDS = ['company', 'role', 'location'] as const;
export type ImportField = (typeof IMPORT_FIELDS)[number];

/** What the add form is filled with. Nothing is stored: the person checks it and saves the form. */
export type JobImportView = {
  company: string | null;
  role: string | null;
  location: string | null;
  jobUrl: string | null;
  description: string | null;
  // page: read from the job data the page publishes; ai: the AI read the text.
  method: 'page' | 'ai';
  // The fields that could not be found, for the person to type in.
  missing: ImportField[];
  aiModel: string | null;
};

// Sites whose rules forbid reading their pages with an app. Daftar asks for the text instead.
const NO_READING = /(^|\.)(linkedin\.com|lnkd\.in)$/i;

// Less text than this is a page that needs a browser to show the job (or an empty page).
const MIN_PAGE_TEXT = 200;

// A few imports at once is plenty for one person; more is someone using the API as a proxy.
const MAX_IN_FLIGHT = 3;

const PASTE = 'Paste the job text below instead.';

const FETCH_ERRORS: Record<PageFetchErrorCode, () => HttpException> = {
  bad_url: () => new BadRequestException('Use the full http or https link to the job post.'),
  private_address: () =>
    new BadRequestException('That link points to a private network address, so Daftar will not open it.'),
  not_found: () => new UnprocessableEntityException(`That page was not found. Check the link, or paste the job text below.`),
  refused: () => new UnprocessableEntityException(`This site does not let apps read its pages. ${PASTE}`),
  not_html: () => new UnprocessableEntityException(`That link is not a web page (it may be a PDF). ${PASTE}`),
  too_large: () => new UnprocessableEntityException(`That page is too large to read. ${PASTE}`),
  timeout: () => new GatewayTimeoutException(`The site took too long to answer. Try again, or paste the job text below.`),
  unreachable: () => new BadGatewayException('Daftar could not open that page. Check the link, or paste the job text below.'),
};

@Injectable()
export class JobImportsService {
  private inFlight = 0;

  constructor(
    @Inject(PAGE_FETCHER) private readonly fetcher: PageFetcher,
    @Inject(JOB_READER) private readonly reader: JobReader,
  ) {}

  async importJob(input: ImportJob): Promise<JobImportView> {
    if (this.inFlight >= MAX_IN_FLIGHT) {
      throw new HttpException('Daftar is already reading other job posts. Try again in a moment.', HttpStatus.TOO_MANY_REQUESTS);
    }
    this.inFlight += 1;
    try {
      return input.url ? await this.fromLink(input.url) : await this.fromText(input.text ?? '');
    } finally {
      this.inFlight -= 1;
    }
  }

  private async fromLink(link: string): Promise<JobImportView> {
    let url: URL;
    try {
      url = checkUrl(link);
    } catch (error) {
      throw this.fetchError(error);
    }
    if (NO_READING.test(url.hostname)) {
      throw new UnprocessableEntityException(
        'LinkedIn does not allow apps to read its job pages. Open the job, copy the description and paste it below.',
      );
    }

    let page: FetchedPage;
    try {
      page = await this.fetcher.fetch(url);
    } catch (error) {
      throw this.fetchError(error);
    }

    const posting = findJobPosting(page.html);
    const text = pageText(page.html);
    const jobUrl = url.toString();

    // The page's own job data is exact and free: use it alone when it names the company and the role.
    if (posting?.company && posting.role) return view(posting, posting.description ?? text, jobUrl, 'page', null);

    if (!posting && text.length < MIN_PAGE_TEXT) {
      throw new UnprocessableEntityException(`This page has no job text Daftar can read. It may need a browser to show it. ${PASTE}`);
    }

    let reading: JobReading;
    try {
      reading = await this.reader.read({
        text: redactContactDetails(posting?.description ?? text),
        pageTitle: pageTitle(page.html),
        pageUrl: `${url.origin}${url.pathname}`,
      });
    } catch (error) {
      // Some job data is better than an error: keep what the page gave and let the person type the rest.
      if (posting && (posting.company || posting.role)) return view(posting, posting.description ?? text, jobUrl, 'page', null);
      throw aiErrorToHttp(error, 'import');
    }

    if (!posting && !reading.isJobPost) {
      throw new UnprocessableEntityException(
        'This page does not look like a single job post. Check the link, or paste the job text below.',
      );
    }
    // What the page states wins; the AI fills only the gaps.
    const merged: PostingFields = {
      company: posting?.company ?? reading.company,
      role: posting?.role ?? reading.role,
      location: posting?.location ?? reading.location,
      description: posting?.description ?? text,
    };
    return view(merged, merged.description, jobUrl, 'ai', reading.aiModel);
  }

  private async fromText(text: string): Promise<JobImportView> {
    let reading: JobReading;
    try {
      reading = await this.reader.read({ text: redactContactDetails(text), pageTitle: null, pageUrl: null });
    } catch (error) {
      throw aiErrorToHttp(error, 'import');
    }
    if (!reading.isJobPost) {
      throw new UnprocessableEntityException('This text does not look like a job post. Paste the full job description.');
    }
    return view(reading, text, null, 'ai', reading.aiModel);
  }

  private fetchError(error: unknown): HttpException {
    if (error instanceof PageFetchError) return FETCH_ERRORS[error.code]();
    return FETCH_ERRORS.unreachable();
  }
}

function view(
  fields: Pick<PostingFields, 'company' | 'role' | 'location'>,
  description: string | null,
  jobUrl: string | null,
  method: JobImportView['method'],
  aiModel: string | null,
): JobImportView {
  return {
    company: fields.company,
    role: fields.role,
    location: fields.location,
    jobUrl,
    description: description ? clipDescription(description) : null,
    method,
    missing: IMPORT_FIELDS.filter((name) => !fields[name]),
    aiModel,
  };
}
