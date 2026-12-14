import { HttpException } from '@nestjs/common';
import { AiError } from '../ai/ai-error.js';
import type { JobReader, JobReading, PageFetcher } from './job-reader.js';
import { JobImportsService } from './job-imports.service.js';
import { PageFetchError } from './safe-fetch.js';

const jsonLd = (value: unknown) => `<script type="application/ld+json">${JSON.stringify(value)}</script>`;
const JOB_TEXT = `Senior Shopify Developer at Kestrel Commerce, Lahore. Email jobs@kestrel.example.com or call +92 300 1234567. ${'You will build checkout extensions with React. '.repeat(8)}`;

const reading = (over: Partial<JobReading> = {}): JobReading => ({
  isJobPost: true,
  company: 'Kestrel Commerce',
  role: 'Senior Shopify Developer',
  location: 'Lahore, Pakistan',
  aiModel: 'test-model',
  ...over,
});

function setup(html: string | Error, result: JobReading | Error = reading()) {
  // The mocks are kept as plain functions, so the tests never read a method off an object.
  const fetch = vi.fn<PageFetcher['fetch']>(async () => {
    if (html instanceof Error) throw html;
    return { html, finalUrl: 'https://jobs.example.com/1' };
  });
  const read = vi.fn<JobReader['read']>(async () => {
    if (result instanceof Error) throw result;
    return result;
  });
  return { service: new JobImportsService({ fetch }, { read }), fetch, read };
}

/** The HTTP status and message of a failed import. */
async function failure(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    if (error instanceof HttpException) return { status: error.getStatus(), message: String((error.getResponse() as { message: string }).message) };
    throw error;
  }
  throw new Error('expected the import to fail');
}

describe('JobImportsService', () => {
  it('uses the page job data alone when it names the company and role (no AI call)', async () => {
    const html = jsonLd({ '@type': 'JobPosting', title: 'React Developer', hiringOrganization: { name: 'Bluecrest' }, description: '<p>Build things.</p>' });
    const { service, read } = setup(html);
    const result = await service.importJob({ url: 'https://jobs.example.com/1?ref=feed' });
    expect(result).toEqual({
      company: 'Bluecrest',
      role: 'React Developer',
      location: null,
      jobUrl: 'https://jobs.example.com/1?ref=feed',
      description: 'Build things.',
      method: 'page',
      missing: ['location'],
      aiModel: null,
    });
    expect(read).not.toHaveBeenCalled();
  });

  it('asks the AI when the page has no job data, without contact details or the query string', async () => {
    const { service, read } = setup(`<html><title>Careers</title><body><main>${JOB_TEXT}</main></body></html>`);
    const result = await service.importJob({ url: 'https://kestrel.example.com/careers/42?utm_source=x' });
    expect(result).toMatchObject({ company: 'Kestrel Commerce', role: 'Senior Shopify Developer', method: 'ai', missing: [], aiModel: 'test-model' });
    expect(result.description).toContain('checkout extensions');
    const sent = read.mock.calls[0][0];
    expect(sent.text).not.toContain('jobs@kestrel.example.com');
    expect(sent.text).not.toContain('1234567');
    expect(sent).toMatchObject({ pageTitle: 'Careers', pageUrl: 'https://kestrel.example.com/careers/42' });
  });

  it('lets the page data win and the AI fill only the gaps', async () => {
    const html = jsonLd({ '@type': 'JobPosting', title: 'Frontend Engineer', description: JOB_TEXT });
    const { service } = setup(html, reading({ role: 'Something else', location: null }));
    expect(await service.importJob({ url: 'https://jobs.example.com/1' })).toMatchObject({
      company: 'Kestrel Commerce',
      role: 'Frontend Engineer',
      location: null,
      method: 'ai',
      missing: ['location'],
    });
  });

  it('keeps partial page data when the AI fails', async () => {
    const html = jsonLd({ '@type': 'JobPosting', title: 'Frontend Engineer' });
    const { service } = setup(html, new AiError('unavailable'));
    expect(await service.importJob({ url: 'https://jobs.example.com/1' })).toMatchObject({
      role: 'Frontend Engineer',
      method: 'page',
      missing: ['company', 'location'],
    });
  });

  it('never fetches LinkedIn, and explains how to paste the text instead', async () => {
    const { service, fetch } = setup('<html></html>');
    const error = await failure(service.importJob({ url: 'https://www.linkedin.com/jobs/view/123' }));
    expect(error.status).toBe(422);
    expect(error.message).toContain('paste it below');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('turns fetch failures into plain messages', async () => {
    expect(await failure(setup(new PageFetchError('refused')).service.importJob({ url: 'https://a.example.com/' }))).toMatchObject({
      status: 422,
      message: expect.stringContaining('does not let apps read'),
    });
    expect((await failure(setup(new PageFetchError('private_address')).service.importJob({ url: 'https://a.example.com/' }))).status).toBe(400);
    expect((await failure(setup(new PageFetchError('timeout')).service.importJob({ url: 'https://a.example.com/' }))).status).toBe(504);
    expect((await failure(setup(new Error('boom')).service.importJob({ url: 'https://a.example.com/' }))).status).toBe(502);
  });

  it('refuses an empty page without calling the AI, and a page that is not one job post', async () => {
    const empty = setup('<html><body><div id="root"></div></body></html>');
    expect((await failure(empty.service.importJob({ url: 'https://a.example.com/' }))).status).toBe(422);
    expect(empty.read).not.toHaveBeenCalled();

    const list = setup(`<body>${JOB_TEXT}</body>`, reading({ isJobPost: false }));
    expect(await failure(list.service.importJob({ url: 'https://a.example.com/' }))).toMatchObject({
      status: 422,
      message: expect.stringContaining('does not look like a single job post'),
    });
  });

  it('reads pasted text and keeps it whole as the description', async () => {
    const { service, fetch } = setup('');
    const result = await service.importJob({ text: JOB_TEXT });
    expect(result).toMatchObject({ company: 'Kestrel Commerce', jobUrl: null, method: 'ai', description: JOB_TEXT });
    expect(fetch).not.toHaveBeenCalled();
    expect((await failure(setup('', new AiError('rate_limited')).service.importJob({ text: JOB_TEXT }))).status).toBe(429);
  });

  it('allows three imports at once and answers 429 to a fourth', async () => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const read = vi.fn<JobReader['read']>(async () => {
      await gate;
      return reading();
    });
    const service = new JobImportsService({ fetch: vi.fn() }, { read });
    const running = [1, 2, 3].map(() => service.importJob({ text: JOB_TEXT }));
    expect((await failure(service.importJob({ text: JOB_TEXT }))).status).toBe(429);
    release();
    await Promise.all(running);
    await expect(service.importJob({ text: JOB_TEXT })).resolves.toMatchObject({ method: 'ai' });
  });
});
