import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { objectIdSchema } from '../applications/applications.dto.js';
import {
  practiceInterviewSchema,
  prepareInterviewSchema,
  type PracticeInterview,
  type PrepareInterview,
} from './interviews.dto.js';
import { InterviewsService } from './interviews.service.js';

@Controller('applications/:id')
export class InterviewsController {
  constructor(private readonly interviews: InterviewsService) {}

  // 201: writes the prep and saves it on the application (replacing any earlier prep).
  @Post('interview-prep')
  prepare(
    @Param('id', { schema: objectIdSchema }) id: string,
    @Body({ schema: prepareInterviewSchema }) body: PrepareInterview,
  ) {
    return this.interviews.prepare(id, body);
  }

  // 200, not 201: feedback is returned but nothing is created or stored.
  @Post('interview-practice')
  @HttpCode(200)
  practice(
    @Param('id', { schema: objectIdSchema }) id: string,
    @Body({ schema: practiceInterviewSchema }) body: PracticeInterview,
  ) {
    return this.interviews.practice(id, body);
  }
}
