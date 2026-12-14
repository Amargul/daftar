import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { objectIdSchema } from '../applications/applications.dto.js';
import {
  draftEmailSchema,
  recordContactSchema,
  type DraftEmail,
  type RecordContact,
} from './messages.dto.js';
import { MessagesService } from './messages.service.js';

@Controller('applications/:id')
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  // 200, not 201: a draft is written and returned, but nothing is created or stored.
  @Post('email-drafts')
  @HttpCode(200)
  draftEmail(
    @Param('id', { schema: objectIdSchema }) id: string,
    @Body({ schema: draftEmailSchema }) body: DraftEmail,
  ) {
    return this.messages.draftEmail(id, body);
  }

  // 201: adds an entry to the application's contact history. Answers the updated application.
  @Post('contacts')
  recordContact(
    @Param('id', { schema: objectIdSchema }) id: string,
    @Body({ schema: recordContactSchema }) body: RecordContact,
  ) {
    return this.messages.recordContact(id, body);
  }
}
