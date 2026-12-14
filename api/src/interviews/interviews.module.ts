import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import {
  Application,
  ApplicationSchema,
} from '../applications/application.schema.js';
import { INTERVIEW_COACH } from './interview-coach.js';
import { createInterviewCoach } from './gemini-interview-coach.js';
import { InterviewsController } from './interviews.controller.js';
import { InterviewsService } from './interviews.service.js';

// Interview prep and practice. Interview rounds and the checklist are plain fields, set with PATCH.
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Application.name, schema: ApplicationSchema },
    ]),
  ],
  controllers: [InterviewsController],
  providers: [
    InterviewsService,
    // The service talks to the INTERVIEW_COACH token, not to Gemini, so tests can swap in a fake.
    {
      provide: INTERVIEW_COACH,
      inject: [ConfigService],
      useFactory: createInterviewCoach,
    },
  ],
})
export class InterviewsModule {}
