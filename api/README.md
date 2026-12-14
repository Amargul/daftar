# Daftar API

NestJS 12 (TypeScript, ES modules) REST API for Daftar, the job application tracker. The build plan is in the root README.

## Setup
1. `npm install`
2. Copy `.env.example` to `.env` and put in your MongoDB connection string. `.env` is never committed.
3. `npm run start:dev`, then open http://localhost:3000/health. It should answer `{"status":"ok","database":"up"}`.

## Endpoints
| Method and path | What it does |
|---|---|
| `GET /health` | `{"status":"ok","database":"up"}`, or 503 when the database is down |
| `POST /applications` | Add an application. Required: `company`, `role`. Optional: `status` (`saved`, `applied`, `interviewing`, `offer`, `rejected`, `withdrawn`; default `applied`), `jobUrl`, `location`, `appliedAt`, `followUpAt`, `notes`, `jobDescription` (the job post's text, up to 20000 characters; returned by `GET /applications/:id` only, never in the list). Answers 201 |
| `POST /job-imports` | Body: `url` (http or https) or `text` (the job post, 50 to 20000 characters), never both. Answers 200 with `{ company, role, location, jobUrl, description, method, missing, aiModel }` to fill the add form; nothing is stored. A link is read from the page's own job data (schema.org JobPosting) when it has it, otherwise the AI reads the page text. Pages are fetched from public addresses only (checked at every redirect), within 15 seconds and 3 MB. LinkedIn links are refused on purpose (its rules); paste the text instead. Errors: 400 bad link or private address, 422 page refused, missing, not a web page or not one job post, 429 too many at once, 502 or 504 site problems, plus the AI errors as for the analysis |
| `GET /applications?status=&limit=&cursor=` | Newest first, 20 per page by default (max 100). Answers `{ items, nextCursor }`; pass `nextCursor` as `cursor` for the next page |
| `GET /applications/:id` | One application, or 404. Includes `analysis` when one was saved |
| `PATCH /applications/:id` | Change any of the fields above; at least one is required. Send an optional field as `null` to clear it. Also takes `interviews` (up to 20 rounds of `{ scheduledAt, kind, withWhom? }`; `scheduledAt` is the wall-clock time as ISO, `11:00` sent as `...T11:00:00Z`) and `prepChecklist` (the ticked checklist keys) |
| `DELETE /applications/:id` | Remove it. Answers 204, or 404 |
| `POST /applications/:id/email-drafts` | Body: `kind` (`follow_up`, `thank_you`, `still_open`, `introduce`, `reply`), `message` (required for a reply, 20 to 6000 characters), optional `recipientName` and `points`. Answers 200 with `{ kind, subject, body, aiModel }`. Nothing is stored. Email addresses and phone numbers are removed before the text reaches the AI, and notes are never sent. Errors as for the analysis |
| `POST /applications/:id/contacts` | "I sent it". Body: `kind`, `sentAt`, and `followUpAt` (a date sets the next follow-up, `null` clears it, leaving it out keeps it). Answers 201 with the application; its `contacts` keep the newest 50 entries (kind and date only, never the text) |
| `POST /applications/:id/interview-prep` | Body: optional `kind` (`hr`, `technical`, `final`, `other`; default: the next interview's type, else `technical`). Writes 8 likely questions (with what each one checks and how to answer), up to 5 skills to brush up on (the match check's gaps) and 3 questions to ask. Answers 201 and saves it as `interviewPrep`. Notes are never sent. Errors as for the analysis |
| `POST /applications/:id/interview-practice` | Body: `question` (5 to 300 characters) and `answer` (20 to 4000). Answers 200 with `{ strengths, missing, betterAnswer, aiModel }`. Nothing is stored; email addresses and phone numbers are removed first. Errors as for the analysis |
| `POST /applications/:id/analysis` | Body: `jobDescription` (50 to 20000 characters) and `skills` (1 to 100 names). Answers 201 with the analysis and saves it on the application. Errors: 400 bad body, 404 unknown id, 409 already running, 422 no skills found or blocked text, 429 free-tier limit, 502 provider or bad answer, 503 no key or provider down, 504 timeout. Nothing is saved on error |

Bad input answers 400 with one message per field. Unknown fields are rejected, so a typo is never silently ignored. Dates are text: `2026-12-11` or a full ISO date-time such as `2026-12-11T09:30:00+05:00`.

## AI analysis
- **Score:** each required skill is worth 2 (must) or 1 (nice). Score = round(100 x matched weight / total weight). The API computes it, not the model. `matchedWith` is checked in code against your skill list. No skills found: 422, nothing saved.
- **Setup:** create a free key in Google AI Studio (https://aistudio.google.com/apikey) and put `JOB_TRACKER_GEMINI_API_KEY` in `api/.env`. With Docker, set it in the shell or the repo-root `.env`. Without a key the route answers 503 and everything else works. Free-tier limits change; you may see 429. `GEMINI_MODEL` picks the model (default `gemini-3.5-flash-lite`, set by `DEFAULT_GEMINI_MODEL` in `src/config/env.ts`). The app does not switch models by itself.
- **Why the long key name:** real environment variables win over `api/.env`. Tools such as the Gemini CLI often set `GEMINI_API_KEY` for the whole computer, and that key would quietly replace this project's key. This happened on the development laptop and caused 400 errors. A project-specific name can't clash. If your computer has both `GEMINI_API_KEY` and `GOOGLE_API_KEY` set, the SDK prints "Using GOOGLE_API_KEY" at startup. You can ignore it: the app always passes its own key.
- **Privacy:** the job post and the skill names are sent to Google Gemini. On the free tier Google may use prompts to improve its products and human reviewers may read them; check the current Gemini API terms. Nothing personal is sent (no name, email, CV or application history). The job post is not stored; only the result is saved.
- **Manual check (costs quota, not a test):** `curl -X POST http://127.0.0.1:3000/applications/<id>/analysis -H 'Content-Type: application/json' -d '{"jobDescription":"...at least 50 characters...","skills":["React"]}'`.
- **Limits:** the key is visible to `docker inspect` (local use only). There are no per-user limits (no login). The in-flight guard works per process only. Each analysis uses one model call; there are no automatic retries.
- **Code:** `src/analysis/` holds the port (`job-analyzer.ts`), the scoring (`score-analysis.ts`) and the Gemini adapter (`gemini-job-analyzer.ts`, the only file that imports the SDK).

The API has no login yet, so it listens on this computer only (`HOST=127.0.0.1`). Inside the Docker container it uses `HOST=0.0.0.0`, but docker-compose still publishes the port on `127.0.0.1` only.

## Scripts
- `npm run start:dev`: run with auto-reload on http://localhost:3000
- `npm run build`: compile to `dist/`
- `npm test`: unit tests (Vitest)
- `npm run test:e2e`: end-to-end tests (Vitest + Supertest)
- `npm run lint`: lint with oxlint
- `npm run format`: format with Prettier

## Structure
- `src/main.ts`: starts the server
- `src/app.module.ts`: root module that registers controllers and services
- `src/app.controller.ts` and `src/app.service.ts`: example route (`GET /`)
- `src/config/env.ts`: the environment variables, checked at startup
- `src/health/`: the `/health` endpoint
- `src/applications/`: job applications (database schema, request rules, service, routes)
- `src/ai/`: the shared Gemini call (`generateJson`) and how AI errors become HTTP answers
- `src/analysis/`: the match check
- `src/messages/`: email drafts and the "I sent it" log
- `src/interviews/`: interview prep and answer practice
- `src/job-imports/`: reading a job post from a link or pasted text (safe page fetch, JSON-LD, AI fallback)
- `test/`: end-to-end tests. The applications tests use a throwaway database that is dropped afterwards.
