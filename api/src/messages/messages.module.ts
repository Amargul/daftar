import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Application,
  ApplicationSchema,
} from '../applications/application.schema.js';
import { EMAIL_WRITER } from './email-writer.js';
import { createEmailWriter } from './gemini-email-writer.js';
import { MessagesController } from './messages.controller.js';
import { MessagesService } from './messages.service.js';

// Email drafts and the contact history. It reads applications through its own model registration
// instead of importing ApplicationsModule, so the two features never depend on each other's module.
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Application.name, schema: ApplicationSchema },
    ]),
  ],
  controllers: [MessagesController],
  providers: [
    MessagesService,
    // The service talks to the EMAIL_WRITER token, not to Gemini, so tests can swap in a fake.
    {
      provide: EMAIL_WRITER,
      inject: [ConfigService],
      useFactory: createEmailWriter,
    },
  ],
})
export class MessagesModule {}
