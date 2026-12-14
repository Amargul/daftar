import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { importJobSchema, type ImportJob } from './job-imports.dto.js';
import { JobImportsService } from './job-imports.service.js';

@Controller('job-imports')
export class JobImportsController {
  constructor(private readonly imports: JobImportsService) {}

  // 200, not 201: the job post is read and returned to fill the add form, but nothing is created.
  @Post()
  @HttpCode(200)
  importJob(@Body({ schema: importJobSchema }) body: ImportJob) {
    return this.imports.importJob(body);
  }
}
