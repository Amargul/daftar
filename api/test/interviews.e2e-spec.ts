import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import type { Connection, Model } from 'mongoose';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { Application } from '../src/applications/application.schema.js';
import { INTERVIEW_COACH } from '../src/interviews/interview-coach.js';
import { GeminiInterviewCoach } from '../src/interviews/gemini-interview-coach.js';

// The fake SDK: the only model client in these tests. No real key, no network.
const fakeSdk = { models: { generateContent: vi.fn() } };
const reply = (value: unknown) => ({
  text: JSON.stringify(value),
  candidates: [{ finishReason: 'STOP' }],
});
const question = (n: number) => ({
  question: `Q${n}?`,
  category: 'technical',
  checking: 'Depth.',
  outline: 'Use [your example].',
});
const prep = {
  questions: [1, 2, 3, 4, 5, 6, 7, 8].map(question),
  brushUp: [{ skill: 'Redux', why: 'State.', tip: 'Build one.' }],
  askThem: ['A?', 'B?', 'C?'],
};

describe('Interview prep and practice (e2e)', () => {
  let app: INestApplication<App>;
  let unconfigured: INestApplication<App>;
  let applications: Model<Application>;
  const api = () => request(app.getHttpServer());
  const createApp = async (body: Record<string, unknown> = {}) => {
    const res = await api()
      .post('/applications')
      .send({
        company: 'TechSurge',
        role: 'Dev',
        status: 'interviewing',
        notes: 'Private note',
        ...body,
      })
      .expect(201);
    return res.body.id as string;
  };
  const sent = () =>
    JSON.stringify(fakeSdk.models.generateContent.mock.calls[0][0]);

  beforeAll(async () => {
    process.env.MONGODB_DB_NAME = `jobtracker_test_intv_${Date.now()}`;
    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(INTERVIEW_COACH)
      .useValue(new GeminiInterviewCoach(fakeSdk, 'test-model'))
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
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => vi.restoreAllMocks());

  afterAll(async () => {
    if (!app) return;
    const connection = app.get<Connection>(getConnectionToken());
    if (connection.db?.databaseName.startsWith('jobtracker_test_'))
      await connection.dropDatabase();
    await unconfigured?.close();
    await app.close();
  });

  describe('PATCH interviews and checklist', () => {
    it('saves interview rounds and checklist ticks, and clears them with null', async () => {
      const id = await createApp();
      const res = await api()
        .patch(`/applications/${id}`)
        .send({
          interviews: [
            {
              scheduledAt: '2026-12-17T11:00:00Z',
              kind: 'technical',
              withWhom: 'Sana',
            },
          ],
          prepChecklist: ['test-setup', 'cv-open', 'cv-open'],
        })
        .expect(200);
      expect(res.body.interviews).toEqual([
        {
          scheduledAt: '2026-12-17T11:00:00.000Z',
          kind: 'technical',
          withWhom: 'Sana',
        },
      ]);
      expect(res.body.prepChecklist).toEqual(['test-setup', 'cv-open']);
      const cleared = await api()
        .patch(`/applications/${id}`)
        .send({ interviews: null, prepChecklist: null })
        .expect(200);
      expect(cleared.body.interviews).toBeUndefined();
      expect(cleared.body.prepChecklist).toBeUndefined();
    });

    it('answers 400 for a bad round or an unknown checklist item', async () => {
      const id = await createApp();
      await api()
        .patch(`/applications/${id}`)
        .send({ interviews: [{ scheduledAt: 'Thursday', kind: 'technical' }] })
        .expect(400);
      await api()
        .patch(`/applications/${id}`)
        .send({
          interviews: [{ scheduledAt: '2026-12-17T11:00:00Z', kind: 'party' }],
        })
        .expect(400);
      await api()
        .patch(`/applications/${id}`)
        .send({ prepChecklist: ['bake-cake'] })
        .expect(400);
      await api()
        .patch(`/applications/${id}`)
        .send({ interviewPrep: {} })
        .expect(400);
    });
  });

  describe('POST /applications/:id/interview-prep', () => {
    it('answers 201 with the prep, saves it, uses the next round type and never sends the notes', async () => {
      fakeSdk.models.generateContent.mockResolvedValue(reply(prep));
      const id = await createApp({ interviews: undefined });
      await api()
        .patch(`/applications/${id}`)
        .send({
          interviews: [{ scheduledAt: '2099-01-05T11:00:00Z', kind: 'hr' }],
        })
        .expect(200);
      const res = await api()
        .post(`/applications/${id}/interview-prep`)
        .send({})
        .expect(201);
      expect(res.body).toMatchObject({
        kind: 'hr',
        aiModel: 'test-model',
        askThem: ['A?', 'B?', 'C?'],
      });
      expect(res.body.questions).toHaveLength(8);
      expect(sent()).toContain('Interview type: hr');
      expect(sent()).not.toContain('Private note');
      const stored = await api().get(`/applications/${id}`).expect(200);
      expect(stored.body.interviewPrep.questions).toHaveLength(8);
    });

    it('answers 404 for an unknown id without a model call, and 503 with no key', async () => {
      await api()
        .post('/applications/6b2025d8c3eb52216da2c3ff/interview-prep')
        .send({})
        .expect(404);
      expect(fakeSdk.models.generateContent).not.toHaveBeenCalled();
      const res = await request(unconfigured.getHttpServer())
        .post('/applications')
        .send({ company: 'A', role: 'B' });
      await request(unconfigured.getHttpServer())
        .post(`/applications/${res.body.id as string}/interview-prep`)
        .send({})
        .expect(503);
    });

    it('answers 429 with a plain message when the free-tier limit is reached', async () => {
      const id = await createApp();
      fakeSdk.models.generateContent.mockRejectedValue(
        Object.assign(new Error('quota text'), { status: 429 }),
      );
      const res = await api()
        .post(`/applications/${id}/interview-prep`)
        .send({ kind: 'technical' })
        .expect(429);
      expect(res.body.message).toBe(
        'The free-tier limit for AI interview prep was reached, try again later',
      );
    });
  });

  describe('POST /applications/:id/interview-practice', () => {
    it('answers 200 with feedback, removes contact details, and stores nothing', async () => {
      fakeSdk.models.generateContent.mockResolvedValue(
        reply({
          strengths: ['Clear.'],
          missing: ['No result.'],
          betterAnswer: 'I built [the feature].',
        }),
      );
      const id = await createApp();
      const res = await api()
        .post(`/applications/${id}/interview-practice`)
        .send({
          question: 'Tell me about a hard bug.',
          answer:
            'I fixed a checkout bug. Call me on 0300-1234567 or mail me@example.com.',
        })
        .expect(200);
      expect(res.body).toEqual({
        strengths: ['Clear.'],
        missing: ['No result.'],
        betterAnswer: 'I built [the feature].',
        aiModel: 'test-model',
      });
      expect(sent()).not.toContain('1234567');
      expect(sent()).not.toContain('me@example.com');
      const stored = await applications.findById(id).lean();
      expect(stored?.interviewPrep).toBeUndefined();
    });

    it('answers 400 for a too-short answer', async () => {
      const id = await createApp();
      await api()
        .post(`/applications/${id}/interview-practice`)
        .send({ question: 'Tell me about you.', answer: 'Short.' })
        .expect(400);
      expect(fakeSdk.models.generateContent).not.toHaveBeenCalled();
    });
  });
});
