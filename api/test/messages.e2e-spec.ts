import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import type { Connection, Model } from 'mongoose';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { Application } from '../src/applications/application.schema.js';
import { EMAIL_WRITER } from '../src/messages/email-writer.js';
import { GeminiEmailWriter } from '../src/messages/gemini-email-writer.js';

// The fake SDK: the only model client in these tests. No real key, no network.
const fakeSdk = { models: { generateContent: vi.fn() } };
const reply = (subject: string, body: string) => ({
  text: JSON.stringify({ subject, body }),
  candidates: [{ finishReason: 'STOP' }],
});
const HR_MESSAGE =
  'Thanks for applying. What is your expected salary and notice period?\nSana Khan\nhr@techsurge.example.com\n+92 300 1234567';

describe('Email drafts and contacts (e2e)', () => {
  let app: INestApplication<App>;
  // An app with no provider override: it uses the real factory, which sees no key in tests.
  let unconfigured: INestApplication<App>;
  let applications: Model<Application>;
  const api = () => request(app.getHttpServer());

  const createApp = async (body: Record<string, unknown> = {}) => {
    const res = await api()
      .post('/applications')
      .send({
        company: 'TechSurge',
        role: 'Front End Developer',
        notes: 'Private note',
        ...body,
      })
      .expect(201);
    return res.body.id as string;
  };
  const sentPrompt = () =>
    JSON.stringify(fakeSdk.models.generateContent.mock.calls[0][0]);

  beforeAll(async () => {
    // Its own throwaway database, so it never clashes with the other e2e files.
    process.env.MONGODB_DB_NAME = `jobtracker_test_messages_${Date.now()}`;
    const { AppModule } = await import('../src/app.module.js');

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(EMAIL_WRITER)
      .useValue(new GeminiEmailWriter(fakeSdk, 'test-model'))
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();

    const plainRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    unconfigured = plainRef.createNestApplication();
    await unconfigured.init();

    applications = app.get<Model<Application>>(getModelToken(Application.name));
  });

  beforeEach(async () => {
    await applications.deleteMany({});
    fakeSdk.models.generateContent.mockReset();
    fakeSdk.models.generateContent.mockResolvedValue(
      reply(
        'Re: Salary and notice period',
        'Hi Sana,\n\nMy expected salary is [your expected salary].\n\nBest regards,',
      ),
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
    if (connection.db?.databaseName.startsWith('jobtracker_test_')) {
      await connection.dropDatabase();
    }
    await unconfigured?.close();
    await app.close();
  });

  describe('POST /applications/:id/email-drafts', () => {
    it('answers 200 with a tidied draft and saves nothing', async () => {
      const id = await createApp();
      const res = await api()
        .post(`/applications/${id}/email-drafts`)
        .send({ kind: 'reply', message: HR_MESSAGE, recipientName: 'Sana' })
        .expect(200);
      expect(res.body).toEqual({
        kind: 'reply',
        subject: 'Re: Salary and notice period',
        body: 'Hi Sana,\n\nMy expected salary is [your expected salary].',
        aiModel: 'test-model',
      });
      const stored = await applications.findById(id).lean();
      expect(stored?.contacts).toBeUndefined();
    });

    it('removes contact details and never sends the notes', async () => {
      const id = await createApp();
      await api()
        .post(`/applications/${id}/email-drafts`)
        .send({ kind: 'reply', message: HR_MESSAGE })
        .expect(200);
      const prompt = sentPrompt();
      expect(prompt).not.toContain('hr@techsurge.example.com');
      expect(prompt).not.toContain('1234567');
      expect(prompt).toContain('[email]');
      expect(prompt).not.toContain('Private note');
    });

    it('does not send a pasted message for kinds other than a reply', async () => {
      const id = await createApp();
      await api()
        .post(`/applications/${id}/email-drafts`)
        .send({ kind: 'follow_up', message: HR_MESSAGE })
        .expect(200);
      expect(sentPrompt()).not.toContain('expected salary and notice period');
    });

    it('answers 400 for a reply with no message, an unknown kind or an unknown field', async () => {
      const id = await createApp();
      await api()
        .post(`/applications/${id}/email-drafts`)
        .send({ kind: 'reply' })
        .expect(400);
      await api()
        .post(`/applications/${id}/email-drafts`)
        .send({ kind: 'apology' })
        .expect(400);
      await api()
        .post(`/applications/${id}/email-drafts`)
        .send({ kind: 'follow_up', tone: 'funny' })
        .expect(400);
      expect(fakeSdk.models.generateContent).not.toHaveBeenCalled();
    });

    it('answers 404 for an unknown id, and spends no model call', async () => {
      await api()
        .post('/applications/6b2025d8c3eb52216da2c3ff/email-drafts')
        .send({ kind: 'follow_up' })
        .expect(404);
      expect(fakeSdk.models.generateContent).not.toHaveBeenCalled();
    });

    it('answers 429 with a plain message when the free-tier limit is reached', async () => {
      const id = await createApp();
      fakeSdk.models.generateContent.mockRejectedValue(
        Object.assign(new Error('quota text from provider'), { status: 429 }),
      );
      const res = await api()
        .post(`/applications/${id}/email-drafts`)
        .send({ kind: 'follow_up' })
        .expect(429);
      expect(res.body.message).toBe(
        'The free-tier limit for AI writing was reached, try again later',
      );
      expect(JSON.stringify(res.body)).not.toContain('quota text');
    });

    it('answers 503 when no key is set (the real factory, no override)', async () => {
      const res = await request(unconfigured.getHttpServer())
        .post('/applications')
        .send({ company: 'A', role: 'B' });
      await request(unconfigured.getHttpServer())
        .post(`/applications/${res.body.id as string}/email-drafts`)
        .send({ kind: 'follow_up' })
        .expect(503);
    });
  });

  describe('POST /applications/:id/contacts', () => {
    it('logs the email and sets the next follow-up in one step', async () => {
      const id = await createApp({ followUpAt: '2026-12-09' });
      const res = await api()
        .post(`/applications/${id}/contacts`)
        .send({
          kind: 'follow_up',
          sentAt: '2026-12-14',
          followUpAt: '2026-12-21',
        })
        .expect(201);
      expect(res.body.contacts).toEqual([
        { kind: 'follow_up', sentAt: '2026-12-14T00:00:00.000Z' },
      ]);
      expect(res.body.followUpAt).toBe('2026-12-21T00:00:00.000Z');
    });

    it('clears the follow-up with null and keeps it when left out', async () => {
      const id = await createApp({ followUpAt: '2026-12-09' });
      const kept = await api()
        .post(`/applications/${id}/contacts`)
        .send({ kind: 'thank_you', sentAt: '2026-12-14' })
        .expect(201);
      expect(kept.body.followUpAt).toBe('2026-12-09T00:00:00.000Z');
      const cleared = await api()
        .post(`/applications/${id}/contacts`)
        .send({ kind: 'reply', sentAt: '2026-12-15', followUpAt: null })
        .expect(201);
      expect(cleared.body.followUpAt).toBeUndefined();
      expect(cleared.body.contacts).toHaveLength(2);
    });

    it('answers 400 for a bad body and 404 for an unknown id', async () => {
      const id = await createApp();
      await api()
        .post(`/applications/${id}/contacts`)
        .send({ kind: 'follow_up' })
        .expect(400);
      await api()
        .post(`/applications/${id}/contacts`)
        .send({ kind: 'follow_up', sentAt: 'yesterday' })
        .expect(400);
      await api()
        .post('/applications/6b2025d8c3eb52216da2c3ff/contacts')
        .send({ kind: 'follow_up', sentAt: '2026-12-14' })
        .expect(404);
    });

    it('keeps contacts out of PATCH: the client cannot rewrite the history', async () => {
      const id = await createApp();
      await api()
        .patch(`/applications/${id}`)
        .send({ contacts: [] })
        .expect(400);
    });
  });
});
