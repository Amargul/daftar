import { describe, expect, it } from 'vitest';
import { applyImport, importSummary } from './job-import';
import type { JobImport } from './types';

const result = (over: Partial<JobImport> = {}): JobImport => ({
  company: 'Northwind Labs',
  role: 'Senior React Developer',
  location: 'Lahore, Pakistan',
  jobUrl: 'https://careers.example.com/1',
  description: 'The job post.',
  method: 'page',
  missing: [],
  aiModel: null,
  ...over,
});

describe('importSummary', () => {
  it('says where the details came from and what happens next', () => {
    expect(importSummary(result(), 'link')).toBe(
      'Filled in from the job details the page publishes. Check them, then save. The job description is saved with it, ready for the match check.',
    );
    expect(importSummary(result({ method: 'ai', description: null }), 'text')).toBe('Filled in by AI from the text. Check them, then save.');
  });

  it('names what was not found', () => {
    expect(importSummary(result({ method: 'ai', missing: ['location'], description: null }), 'link')).toBe(
      'Filled in by AI from the page. Not found: the location. Type it in below.',
    );
    expect(importSummary(result({ missing: ['company', 'role', 'location'], description: null }), 'link')).toContain(
      'Not found: the company, the role and the location. Type them in below.',
    );
  });
});

describe('applyImport', () => {
  it('replaces typed values with found ones and keeps typed values for what was not found', () => {
    const typed = { company: 'Typed Co', role: '', location: 'Karachi', jobUrl: '', notes: 'kept' };
    expect(applyImport(typed, result({ company: null, location: null, missing: ['company', 'location'] }))).toEqual({
      company: 'Typed Co',
      role: 'Senior React Developer',
      location: 'Karachi',
      jobUrl: 'https://careers.example.com/1',
      notes: 'kept',
    });
  });
});
