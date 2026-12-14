// The shapes the Job Tracker API sends back (see api/README.md).

export const STATUSES = ['saved', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn'] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<Status, string> = {
  saved: 'Saved',
  applied: 'Applied',
  interviewing: 'Interviewing',
  offer: 'Offer',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
};

export type RequiredSkill = {
  name: string;
  importance: 'must' | 'nice';
  // The user's own spelling of the matching skill, or null when it is missing.
  matchedWith: string | null;
};

export type Analysis = {
  summary: string;
  matchScore: number; // 0 to 100, computed by the API
  requiredSkills: RequiredSkill[];
  analyzedAt: string; // ISO date-time
  aiModel: string;
};

export type Application = {
  id: string;
  company: string;
  role: string;
  status: Status;
  jobUrl?: string;
  location?: string;
  appliedAt?: string; // ISO date-time
  followUpAt?: string; // ISO date-time
  notes?: string;
  analysis?: Analysis;
  createdAt: string;
  updatedAt: string;
};

export type ApplicationList = { items: Application[]; nextCursor: string | null };

/** The fields you can send when adding or editing (null clears an optional field). */
export type ApplicationInput = {
  company: string;
  role: string;
  status?: Status;
  jobUrl?: string | null;
  location?: string | null;
  appliedAt?: string | null;
  followUpAt?: string | null;
  notes?: string | null;
};

/** A MongoDB id: 24 hexadecimal characters. Checked before an id goes into a URL. */
export function isApplicationId(value: string): boolean {
  return /^[a-f\d]{24}$/i.test(value);
}

export function isStatus(value: string): value is Status {
  return (STATUSES as readonly string[]).includes(value);
}
