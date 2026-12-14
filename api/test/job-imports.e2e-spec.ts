import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { GeminiJobReader } from '../src/job-imports/gemini-job-reader.js';
import { JOB_READER, PAGE_FETCHER, type PageFetcher } from '../src/job-imports/job-reader.js';

// No network in these tests: a fake page fetcher and a fake model client.
const pages = new Map<string, string>();
const fakeFetcher: PageFetcher = {
  fetch: vi.fn(async (url: URL) => {
    const html = pages.get(url.toString());
    if (html === undefined) throw new Error('unexpected fetch');
    return { html, finalUrl: url.toString() };
  }),
};
const fakeSdk = { models: { generateContent: vi.fn() } };
const answer = (json: unknown) => ({ text: JSON.stringify(json), candidates: [{ finishReason: 'STOP' }] });

const POSTING_PAGE = `<html><head><script type="application/ld+json">${JSON.stringify({
  '@type': 'JobPosting',
  title: 'Full Stack Developer',
  hiringOrganization: { name: 'Tessellate Studio' },
  jobLocation: { address: { addressLocality: 'Gujranwala', addressCountry: 'PK' } },
  description: '<p>MERN stack role. React, Node.js and MongoDB.</p>',
})}</script></head><body>Apply</body></html>`;
const PLAIN_PAGE = `<html><body><main>${'Orbit Analytics is hiring a Software Engineer (Node.js) in Karachi. '.repeat(6)}</main></body></html>`;

describe('Job imports (e2e)', () => {
  let app: INestApplication<App>;
  // An app with the real reader factory, which sees no key in tests.
  let unconfigured: INestApplication<App>;
  const api = () => request(app.getHttpServer());

  beforeAll(async () => {
    process.env.MONGODB_DB_NAME = `jobtracker_test_jobs_${Date.now()}`;
    const { AppModule } = await import('../src/app.module.js');

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PAGE_FETCHER)
      .useValue(fakeFetcher)
      .overrideProvider(JOB_READER)
      .useValue(new GeminiJobReader(fakeSdk, 'test-model'))
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();

    const plainRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PAGE_FETCHER)
      .useValue(fakeFetcher)
      .compile();
    unconfigured = plainRef.createNestApplication();
    await unconfigured.init();

    pages.set('https://careers.example.com/jobs/1', POSTING_PAGE);
    pages.set('https://orbit.example.com/careers/node', PLAIN_PAGE);
  });

  beforeEach(() => {
    fakeSdk.models.generateContent.mockReset();
    fakeSdk.models.generateContent.mockResolvedValue(
      answer({ isJobPost: true, company: 'Orbit Analytics', role: 'Software Engineer (Node.js)', location: 'Karachi' }),
    );
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    if (!app) return;
    const connection = app.get<Connection>(getConnectionToken());
    // Safety check: only ever drop a test database.
    if (connection.db?.databaseName.startsWith('jobtracker_test_')) await connection.dropDatabase();
    await app.close();
    await unconfigured?.close();
  });

  describe('POST /job-imports', () => {
    it('fills the form from the page job data without calling the AI', async () => {
      const res = await api().post('/job-imports').send({ url: 'https://careers.example.com/jobs/1' }).expect(200);
      expect(res.body).toEqual({
        company: 'Tessellate Studio',
        role: 'Full Stack Developer',
        location: 'Gujranwala, Pakistan',
        jobUrl: 'https://careers.example.com/jobs/1',
        description: 'MERN stack role. React, Node.js and MongoDB.',
        method: 'page',
        missing: [],
        aiModel: null,
      });
      expect(fakeSdk.models.generateContent).not.toHaveBeenCalled();
    });

    it('asks the AI when the page has no job data, and reads pasted text', async () => {
      const fromPage = await api().post('/job-imports').send({ url: 'https://orbit.example.com/careers/node' }).expect(200);
      expect(fromPage.body).toMatchObject({ company: 'Orbit Analytics', location: 'Karachi', method: 'ai', aiModel: 'test-model' });

      const text = 'Orbit Analytics is hiring a Software Engineer (Node.js) in Karachi. Apply now.';
      const fromText = await api().post('/job-imports').send({ text }).expect(200);
      expect(fromText.body).toMatchObject({ role: 'Software Engineer (Node.js)', jobUrl: null, description: text });
    });

    it('rejects a bad body', async () => {
      await api().post('/job-imports').send({}).expect(400);
      await api().post('/job-imports').send({ url: 'https://a.example.com/', text: 'x'.repeat(60) }).expect(400);
      await api().post('/job-imports').send({ url: 'ftp://a.example.com/job' }).expect(400);
      await api().post('/job-imports').send({ text: 'too short' }).expect(400);
      await api().post('/job-imports').send({ url: 'https://a.example.com/', extra: 1 }).expect(400);
    });

    it('asks for pasted text on LinkedIn, and answers 503 when AI is not set up', async () => {
      const linkedIn = await api().post('/job-imports').send({ url: 'https://www.linkedin.com/jobs/view/42' }).expect(422);
      expect(linkedIn.body.message).toContain('paste it below');

      // The page job data needs no AI, so it still works without a key.
      await request(unconfigured.getHttpServer()).post('/job-imports').send({ url: 'https://careers.example.com/jobs/1' }).expect(200);
      const res = await request(unconfigured.getHttpServer()).post('/job-imports').send({ url: 'https://orbit.example.com/careers/node' }).expect(503);
      expect(res.body.message).toContain('JOB_TRACKER_GEMINI_API_KEY');
    });
  });

  describe('the saved job description', () => {
    it('is saved with the application, shown on one application, left out of the list, and can be cleared', async () => {
      const created = await api()
        .post('/applications')
        .send({ company: 'Tessellate Studio', role: 'Full Stack Developer', jobDescription: 'MERN stack role. React, Node.js and MongoDB.' })
        .expect(201);
      const id = created.body.id as string;
      expect(created.body.jobDescription).toBe('MERN stack role. React, Node.js and MongoDB.');

      const one = await api().get(`/applications/${id}`).expect(200);
      expect(one.body.jobDescription).toContain('MERN');

      const list = await api().get('/applications').expect(200);
      expect(list.body.items[0]).not.toHaveProperty('jobDescription');

      const cleared = await api().patch(`/applications/${id}`).send({ jobDescription: null }).expect(200);
      expect(cleared.body).not.toHaveProperty('jobDescription');
      await api().post('/applications').send({ company: 'A', role: 'B', jobDescription: 'x'.repeat(20001) }).expect(400);
    });
  });
});
