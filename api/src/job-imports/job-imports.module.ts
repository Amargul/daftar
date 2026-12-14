import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createJobReader } from './gemini-job-reader.js';
import { JobImportsController } from './job-imports.controller.js';
import { JobImportsService } from './job-imports.service.js';
import { JOB_READER, PAGE_FETCHER, type PageFetcher } from './job-reader.js';
import { safeFetchPage } from './safe-fetch.js';

// The real page fetcher: public addresses only, checked at every hop.
const safePageFetcher: PageFetcher = { fetch: (url) => safeFetchPage(url) };

// Reads a job post from a link or pasted text, to fill the add form. Stores nothing, so it needs no
// database model. The service talks to two tokens, so tests swap in a fake fetcher and a fake reader.
@Module({
  controllers: [JobImportsController],
  providers: [
    JobImportsService,
    { provide: PAGE_FETCHER, useValue: safePageFetcher },
    { provide: JOB_READER, inject: [ConfigService], useFactory: createJobReader },
  ],
})
export class JobImportsModule {}
