import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { aiErrorToHttp } from '../ai/ai-http.js';
import {
  Application,
  type ApplicationRow,
  type InterviewPrep,
} from '../applications/application.schema.js';
import { redactContactDetails } from '../messages/redact.js';
import {
  INTERVIEW_COACH,
  type InterviewCoach,
  type PracticeFeedback,
} from './interview-coach.js';
import { buildPrepContext } from './interview-context.js';
import type { PracticeInterview, PrepareInterview } from './interviews.dto.js';

@Injectable()
export class InterviewsService {
  // Calls running right now (per process), so a double click does not pay for two model calls.
  private readonly inFlight = new Set<string>();

  constructor(
    @InjectModel(Application.name)
    private readonly applications: Model<Application>,
    @Inject(INTERVIEW_COACH) private readonly coach: InterviewCoach,
  ) {}

  private async once<T>(
    key: string,
    busy: string,
    work: () => Promise<T>,
  ): Promise<T> {
    // Check and add in one synchronous step, so two overlapping requests cannot both get through.
    if (this.inFlight.has(key)) throw new ConflictException(busy);
    this.inFlight.add(key);
    try {
      return await work();
    } finally {
      this.inFlight.delete(key);
    }
  }

  private async load(id: string): Promise<ApplicationRow> {
    const row = await this.applications.findById(id).lean<ApplicationRow>();
    if (!row) throw new NotFoundException('Application not found');
    return row;
  }

  /** Writes the likely questions, the brush-up list and the questions to ask, and saves them. */
  async prepare(id: string, input: PrepareInterview): Promise<InterviewPrep> {
    return this.once(
      `prep:${id.toLowerCase()}`,
      'Interview prep for this application is already being written',
      async () => {
        const row = await this.load(id);
        const context = buildPrepContext(row, input.kind, new Date());
        let result;
        try {
          result = await this.coach.prepare(context);
        } catch (error) {
          throw aiErrorToHttp(error, 'prep');
        }
        const { aiModel, ...rest } = result;
        const interviewPrep = {
          kind: context.kind,
          ...rest,
          generatedAt: new Date(),
          aiModel,
        };
        const saved = await this.applications
          .findByIdAndUpdate(
            id,
            { $set: { interviewPrep } },
            { returnDocument: 'after', runValidators: true },
          )
          .lean<ApplicationRow>();
        // The application was deleted while the model was thinking.
        if (!saved?.interviewPrep)
          throw new NotFoundException('Application not found');
        return saved.interviewPrep;
      },
    );
  }

  /** Reviews one practice answer. Nothing is stored. */
  async practice(
    id: string,
    input: PracticeInterview,
  ): Promise<PracticeFeedback> {
    return this.once(
      `practice:${id.toLowerCase()}`,
      'An answer for this application is already being reviewed',
      async () => {
        const row = await this.load(id);
        try {
          return await this.coach.review({
            role: row.role,
            question: redactContactDetails(input.question),
            answer: redactContactDetails(input.answer),
          });
        } catch (error) {
          throw aiErrorToHttp(error, 'practice');
        }
      },
    );
  }
}
