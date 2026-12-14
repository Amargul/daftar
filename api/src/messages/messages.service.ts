import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model, UpdateQuery } from 'mongoose';
import { aiErrorToHttp } from '../ai/ai-http.js';
import {
  Application,
  MAX_CONTACTS,
  type ApplicationRow,
} from '../applications/application.schema.js';
import {
  toView,
  type ApplicationView,
} from '../applications/application.view.js';
import { buildEmailContext } from './email-context.js';
import type { EmailKind } from './email-kinds.js';
import {
  EMAIL_WRITER,
  type EmailDraft,
  type EmailWriter,
} from './email-writer.js';
import type { DraftEmail, RecordContact } from './messages.dto.js';

/** A draft as the API returns it. It is never stored. */
export type EmailDraftView = EmailDraft & { kind: EmailKind };

@Injectable()
export class MessagesService {
  // Application ids with a draft being written right now (per process),
  // so a double click does not pay for two model calls.
  private readonly draftsInFlight = new Set<string>();

  constructor(
    @InjectModel(Application.name)
    private readonly applications: Model<Application>,
    @Inject(EMAIL_WRITER) private readonly writer: EmailWriter,
  ) {}

  /** Writes a draft from the application and the request. Nothing is saved. */
  async draftEmail(id: string, input: DraftEmail): Promise<EmailDraftView> {
    const key = id.toLowerCase();
    // Check and add in one synchronous step, so two overlapping requests cannot both get through.
    if (this.draftsInFlight.has(key)) {
      throw new ConflictException(
        'A draft for this application is already being written',
      );
    }
    this.draftsInFlight.add(key);
    try {
      // Read first, so an unknown id never spends a model call.
      const row = await this.applications.findById(id).lean<ApplicationRow>();
      if (!row) throw new NotFoundException('Application not found');

      const context = buildEmailContext(row, input, new Date());
      try {
        const draft = await this.writer.write(context);
        return { kind: input.kind, ...draft };
      } catch (error) {
        throw aiErrorToHttp(error, 'draft');
      }
    } finally {
      this.draftsInFlight.delete(key);
    }
  }

  /**
   * Logs an email the person sent and sets (or clears) the next follow-up in the same write,
   * so the overview's "Chase today" is right straight away. Only the newest entries are kept.
   */
  async recordContact(
    id: string,
    { kind, sentAt, followUpAt }: RecordContact,
  ): Promise<ApplicationView> {
    const update: UpdateQuery<Application> = {
      $push: { contacts: { $each: [{ kind, sentAt }], $slice: -MAX_CONTACTS } },
    };
    if (followUpAt === null) update.$unset = { followUpAt: 1 };
    else if (followUpAt !== undefined) update.$set = { followUpAt };

    const row = await this.applications
      .findByIdAndUpdate(id, update, {
        returnDocument: 'after',
        runValidators: true,
      })
      .lean<ApplicationRow>();
    if (!row) throw new NotFoundException('Application not found');
    return toView(row);
  }
}
