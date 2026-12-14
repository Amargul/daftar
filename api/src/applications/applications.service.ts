import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Types, type Model, type QueryFilter, type UpdateQuery } from 'mongoose';
import { aiErrorToHttp } from '../ai/ai-http.js';
import { JOB_ANALYZER, type AnalyzerOutput, type JobAnalyzer } from '../analysis/job-analyzer.js';
import { Application, type ApplicationRow } from './application.schema.js';
import { toView, type ApplicationView } from './application.view.js';
import type {
  AnalyzeApplication,
  CreateApplication,
  ListApplicationsQuery,
  UpdateApplication,
} from './applications.dto.js';


/** The analysis as the API returns it. */
export type AnalysisView = {
  summary: string;
  matchScore: number;
  requiredSkills: AnalyzerOutput['requiredSkills'];
  analyzedAt: Date;
  aiModel: string;
};


@Injectable()
export class ApplicationsService {
  // Application ids that have an analysis running right now (per process).
  // It stops a double click from paying for two model calls.
  private readonly analysesInFlight = new Set<string>();

  constructor(
    @InjectModel(Application.name) private readonly applications: Model<Application>,
    @Inject(JOB_ANALYZER) private readonly analyzer: JobAnalyzer,
  ) {}

  async create(input: CreateApplication): Promise<ApplicationView> {
    const created = await this.applications.create(input);
    // timestamps: true adds createdAt/updatedAt, which Mongoose's types don't infer.
    return toView(created.toObject<ApplicationRow>());
  }

  /** Newest first. Pass the returned `nextCursor` to get the next page. */
  async list({ status, limit, cursor }: ListApplicationsQuery) {
    const filter: QueryFilter<Application> = {};
    if (status) filter.status = status;
    if (cursor) filter._id = { $lt: new Types.ObjectId(cursor) };

    // Ask for one extra row: if it comes back, there is a next page.
    const rows = await this.applications
      .find(filter)
      .sort({ _id: -1 })
      .limit(limit + 1)
      .lean<ApplicationRow[]>();
    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    return {
      items: page.map(toView),
      nextCursor: hasMore ? page[page.length - 1]._id.toString() : null,
    };
  }

  async findOne(id: string): Promise<ApplicationView> {
    // One application's page is the only place that needs the job post's text.
    const row = await this.applications.findById(id).select('+jobDescription').lean<ApplicationRow>();
    if (!row) throw new NotFoundException('Application not found');
    return toView(row);
  }

  /** Updates only the fields sent, in one database call (no read-then-save). */
  async update(id: string, changes: UpdateApplication): Promise<ApplicationView> {
    // A field sent as null is cleared ($unset); every other field is set ($set).
    const $set: Record<string, unknown> = {};
    const $unset: Record<string, 1> = {};
    for (const [field, value] of Object.entries(changes)) {
      if (value === null) $unset[field] = 1;
      else $set[field] = value;
    }
    const update: UpdateQuery<Application> = {};
    if (Object.keys($set).length > 0) update.$set = $set;
    if (Object.keys($unset).length > 0) update.$unset = $unset;

    const row = await this.applications
      .findByIdAndUpdate(id, update, { returnDocument: 'after', runValidators: true })
      .select('+jobDescription')
      .lean<ApplicationRow>();
    if (!row) throw new NotFoundException('Application not found');
    return toView(row);
  }

  /**
   * Runs the AI analysis and saves the result on the application.
   * Nothing is saved when the analysis fails.
   */
  async analyze(id: string, input: AnalyzeApplication): Promise<AnalysisView> {
    // The same id can be sent in upper or lower case, so use one lower-case key for both.
    const key = id.toLowerCase();
    // Check and add in one synchronous step (before any await), so two
    // overlapping requests for the same id cannot both get through.
    if (this.analysesInFlight.has(key)) {
      throw new ConflictException('An analysis for this application is already running');
    }
    this.analysesInFlight.add(key);
    try {
      // Check the id first, so an unknown id never spends a model call.
      if (!(await this.applications.exists({ _id: id }))) {
        throw new NotFoundException('Application not found');
      }

      let result: AnalyzerOutput;
      try {
        result = await this.analyzer.analyze(input);
      } catch (error) {
        throw aiErrorToHttp(error, 'analysis');
      }

      const analysis = { ...result, analyzedAt: new Date() };
      // runValidators checks the saved shape against the schema, the same as update does.
      const row = await this.applications
        .findByIdAndUpdate(
          id,
          { $set: { analysis } },
          { returnDocument: 'after', runValidators: true },
        )
        .lean<ApplicationRow>();
      // The application was deleted while the model was thinking.
      if (!row?.analysis) throw new NotFoundException('Application not found');
      return row.analysis;
    } finally {
      this.analysesInFlight.delete(key);
    }
  }

  async remove(id: string): Promise<void> {
    const row = await this.applications.findByIdAndDelete(id).lean<ApplicationRow>();
    if (!row) throw new NotFoundException('Application not found');
  }
}
